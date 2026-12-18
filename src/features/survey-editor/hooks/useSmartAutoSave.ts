import { useCallback, useEffect, useRef, useState } from 'react';

import { debugLog } from '@/lib/logger';
import {
  createAutosaveController,
  type AutosaveController,
  type AutosaveReason,
  type AutosaveSaveFn,
} from '@/features/survey-editor/lib/autosave-controller';

interface UseSmartAutoSaveProps {
  onSave: AutosaveSaveFn;
  initialLastSaved?: Date | null;
  textFieldDelay?: number;
  structuralChangeDelay?: number;
  /** Defaults to false — surveys persist only on explicit Save. */
  autoSaveEnabled?: boolean;
}

export function useSmartAutoSave({
  onSave,
  initialLastSaved = null,
  textFieldDelay = 2000,
  structuralChangeDelay = 1000,
  autoSaveEnabled = false,
}: UseSmartAutoSaveProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(initialLastSaved ?? null);
  const [isTyping, setIsTyping] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const initializedRef = useRef(false);
  const onSaveRef = useRef(onSave);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controllerRef = useRef<AutosaveController | null>(null);
  const maxRetries = 3;

  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  useEffect(() => {
    if (!initializedRef.current && initialLastSaved) {
      setLastSaved(initialLastSaved);
      initializedRef.current = true;
    }
  }, [initialLastSaved]);

  const markAsTyping = useCallback(() => {
    setIsTyping(true);
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
    }, 1000);
  }, []);

  useEffect(() => {
    const controller = createAutosaveController({
      textFieldDelay,
      structuralChangeDelay,
      autoSaveEnabled,
      save: async ({ reason }) => {
        let attempt = 0;

        while (attempt <= maxRetries) {
          try {
            debugLog(`Attempting ${reason} save (attempt ${attempt + 1}/${maxRetries + 1})`);
            setIsSaving(true);
            setRetryCount(attempt);
            await onSaveRef.current({ reason });
            setLastSaved(new Date());
            setRetryCount(0);
            setSaveError(null);
            setHasUnsavedChanges(false);
            debugLog(`${reason} save completed successfully`);
            return;
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            console.error(`Save failed (attempt ${attempt + 1}):`, error);
            setSaveError(errorMessage);

            const isTemporaryError =
              errorMessage.includes('rate limit') ||
              errorMessage.includes('network') ||
              errorMessage.includes('timeout') ||
              errorMessage.includes('429') ||
              errorMessage.includes('conflict');

            if (isTemporaryError && attempt < maxRetries) {
              attempt += 1;
              const retryDelay = Math.min(1000 * Math.pow(2, attempt - 1), 8000);
              debugLog(`Retrying save in ${retryDelay}ms...`);
              await new Promise((resolve) => setTimeout(resolve, retryDelay));
              continue;
            }

            setRetryCount(0);
            throw error;
          } finally {
            setIsSaving(false);
          }
        }
      },
    });

    controllerRef.current = controller;

    return () => {
      // Never auto-flush on unmount when manual save mode is on.
      if (autoSaveEnabled) {
        void controller.flush().finally(() => {
          controller.dispose();
        });
      } else {
        controller.dispose();
      }
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
    };
  }, [textFieldDelay, structuralChangeDelay, maxRetries, autoSaveEnabled]);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!controllerRef.current?.hasPendingChanges() && !hasUnsavedChanges) {
        return;
      }

      if (autoSaveEnabled) {
        void controllerRef.current?.flush();
        return;
      }

      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [autoSaveEnabled, hasUnsavedChanges]);

  const markTextChange = useCallback(() => {
    markAsTyping();
    setHasUnsavedChanges(true);
    debugLog(autoSaveEnabled ? 'Text change detected, scheduling save' : 'Text change detected (manual save mode)');
    controllerRef.current?.markTextChange();
  }, [markAsTyping, autoSaveEnabled]);

  const markStructuralChange = useCallback(() => {
    setHasUnsavedChanges(true);
    debugLog(autoSaveEnabled ? 'Structural change detected, scheduling save' : 'Structural change detected (manual save mode)');
    controllerRef.current?.markStructuralChange();
  }, [autoSaveEnabled]);

  const manualSave = useCallback(async () => {
    debugLog('Starting manual save...');
    await controllerRef.current?.manualSave();
  }, []);

  const hasPendingChanges = useCallback(() => {
    return hasUnsavedChanges || (controllerRef.current?.hasPendingChanges() ?? false);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  return {
    isSaving,
    lastSaved,
    retryCount,
    isTyping,
    saveError,
    hasUnsavedChanges,
    manualSave,
    markTextChange,
    markStructuralChange,
    hasPendingChanges,
  };
}

// Re-export reason type for callers that type onSave explicitly
export type { AutosaveReason };
