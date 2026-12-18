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
}

export function useSmartAutoSave({
  onSave,
  initialLastSaved = null,
  textFieldDelay = 2000,
  structuralChangeDelay = 1000,
}: UseSmartAutoSaveProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(initialLastSaved ?? null);
  const [isTyping, setIsTyping] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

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
      void controller.flush().finally(() => {
        controller.dispose();
      });
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
    };
  }, [textFieldDelay, structuralChangeDelay, maxRetries]);

  useEffect(() => {
    const onBeforeUnload = () => {
      if (controllerRef.current?.hasPendingChanges()) {
        void controllerRef.current.flush();
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  const markTextChange = useCallback(() => {
    markAsTyping();
    debugLog('Text change detected, scheduling save');
    controllerRef.current?.markTextChange();
  }, [markAsTyping]);

  const markStructuralChange = useCallback(() => {
    debugLog('Structural change detected, scheduling save');
    controllerRef.current?.markStructuralChange();
  }, []);

  const manualSave = useCallback(async () => {
    debugLog('Starting manual save...');
    await controllerRef.current?.manualSave();
  }, []);

  const hasPendingChanges = useCallback(() => {
    return controllerRef.current?.hasPendingChanges() ?? false;
  }, []);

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
    manualSave,
    markTextChange,
    markStructuralChange,
    hasPendingChanges,
  };
}

// Re-export reason type for callers that type onSave explicitly
export type { AutosaveReason };
