export type AutosaveReason = 'auto' | 'manual';

export type AutosaveSaveFn = (meta: { reason: AutosaveReason }) => Promise<void>;

export interface AutosaveControllerOptions {
  save: AutosaveSaveFn;
  textFieldDelay?: number;
  structuralChangeDelay?: number;
  /** When false, edits only mark dirty — persistence requires manualSave. */
  autoSaveEnabled?: boolean;
  now?: () => number;
  setTimeoutFn?: typeof setTimeout;
  clearTimeoutFn?: typeof clearTimeout;
}

export interface AutosaveController {
  markTextChange: () => void;
  markStructuralChange: () => void;
  manualSave: () => Promise<void>;
  flush: () => Promise<void>;
  hasPendingChanges: () => boolean;
  isSaveInFlight: () => boolean;
  dispose: () => void;
}

/**
 * Debounced, serialized autosave scheduler.
 * - Coalesces rapid edits into one save after the debounce window
 * - Never starts overlapping saves; queues a follow-up if edits arrive mid-flight
 * - Manual save cancels the debounce timer and runs as soon as any in-flight save finishes
 */
export function createAutosaveController({
  save,
  textFieldDelay = 2000,
  structuralChangeDelay = 1000,
  autoSaveEnabled = true,
  setTimeoutFn = setTimeout,
  clearTimeoutFn = clearTimeout,
}: AutosaveControllerOptions): AutosaveController {
  let saveTimeout: ReturnType<typeof setTimeout> | null = null;
  let inFlight = false;
  let queuedAfterFlight = false;
  let disposed = false;
  let hasTextChanges = false;
  let hasStructuralChanges = false;
  let idleWaiters: Array<() => void> = [];

  const clearTimer = () => {
    if (saveTimeout !== null) {
      clearTimeoutFn(saveTimeout);
      saveTimeout = null;
    }
  };

  const markDirty = (kind: 'text' | 'structural') => {
    if (kind === 'text') {
      hasTextChanges = true;
    } else {
      hasStructuralChanges = true;
    }
  };

  const clearDirty = () => {
    hasTextChanges = false;
    hasStructuralChanges = false;
  };

  const notifyIdle = () => {
    const waiters = idleWaiters;
    idleWaiters = [];
    for (const resolve of waiters) {
      resolve();
    }
  };

  const waitForIdle = () => {
    if (!inFlight) {
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      idleWaiters.push(resolve);
    });
  };

  const hasPendingChanges = () =>
    hasTextChanges || hasStructuralChanges || saveTimeout !== null || queuedAfterFlight || inFlight;

  const runSave = async (reason: AutosaveReason): Promise<void> => {
    if (disposed) {
      return;
    }

    if (inFlight) {
      queuedAfterFlight = true;
      return;
    }

    inFlight = true;
    clearTimer();

    try {
      await save({ reason });
      if (!queuedAfterFlight) {
        clearDirty();
      }
    } finally {
      inFlight = false;
      notifyIdle();

      if (!disposed && queuedAfterFlight) {
        queuedAfterFlight = false;
        saveTimeout = setTimeoutFn(() => {
          saveTimeout = null;
          void runSave('auto');
        }, 0) as unknown as ReturnType<typeof setTimeout>;
      }
    }
  };

  const scheduleSave = (delay: number) => {
    if (disposed || !autoSaveEnabled) {
      return;
    }

    if (inFlight) {
      queuedAfterFlight = true;
      return;
    }

    clearTimer();
    saveTimeout = setTimeoutFn(() => {
      saveTimeout = null;
      if (disposed) {
        return;
      }
      void runSave('auto');
    }, delay) as unknown as ReturnType<typeof setTimeout>;
  };

  return {
    markTextChange: () => {
      markDirty('text');
      scheduleSave(textFieldDelay);
    },
    markStructuralChange: () => {
      markDirty('structural');
      scheduleSave(structuralChangeDelay);
    },
    manualSave: async () => {
      markDirty('structural');
      clearTimer();
      // Ensure we do not drop a manual save behind an in-flight autosave.
      if (inFlight) {
        queuedAfterFlight = false;
        await waitForIdle();
      }
      if (disposed) {
        return;
      }
      await runSave('manual');
    },
    flush: async () => {
      if (disposed || !autoSaveEnabled) {
        return;
      }
      clearTimer();
      if (inFlight) {
        queuedAfterFlight = true;
        await waitForIdle();
        // The completion handler may have scheduled a follow-up; run/wait it out.
        if (saveTimeout !== null) {
          clearTimer();
        }
      }
      if (hasTextChanges || hasStructuralChanges || queuedAfterFlight) {
        queuedAfterFlight = false;
        await runSave('auto');
      }
    },
    hasPendingChanges,
    isSaveInFlight: () => inFlight,
    dispose: () => {
      disposed = true;
      clearTimer();
      queuedAfterFlight = false;
      notifyIdle();
    },
  };
}

/** Stable fingerprint of the persistable survey payload for dirty checks. */
export function fingerprintSurveyPayload(payload: unknown): string {
  return JSON.stringify(payload);
}
