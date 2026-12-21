import { describe, expect, it, vi } from 'vitest';

import {
  createAutosaveController,
  fingerprintSurveyPayload,
} from '@/features/survey-editor/lib/autosave-controller';

describe('createAutosaveController', () => {
  it('debounces rapid text changes into a single save', async () => {
    vi.useFakeTimers();
    const save = vi.fn(async () => undefined);
    const timeouts: Array<{ id: number; fn: () => void; delay: number }> = [];
    let nextId = 1;
    const now = 0;

    const controller = createAutosaveController({
      save,
      textFieldDelay: 2000,
      structuralChangeDelay: 1000,
      now: () => now,
      setTimeoutFn: ((fn: () => void, delay?: number) => {
        const id = nextId++;
        timeouts.push({ id, fn, delay: delay ?? 0 });
        return id as unknown as ReturnType<typeof setTimeout>;
      }) as typeof setTimeout,
      clearTimeoutFn: ((id: ReturnType<typeof setTimeout>) => {
        const index = timeouts.findIndex((entry) => entry.id === (id as unknown as number));
        if (index >= 0) timeouts.splice(index, 1);
      }) as typeof clearTimeout,
    });

    controller.markTextChange();
    controller.markTextChange();
    controller.markTextChange();

    expect(save).not.toHaveBeenCalled();
    expect(timeouts).toHaveLength(1);
    expect(timeouts[0]?.delay).toBe(2000);

    timeouts[0]?.fn();
    await Promise.resolve();

    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ reason: 'auto' });

    controller.dispose();
    vi.useRealTimers();
  });

  it('queues a follow-up save when edits arrive during an in-flight save', async () => {
    let resolveSave: (() => void) | null = null;
    const save = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSave = resolve;
        }),
    );

    const timeouts: Array<{ id: number; fn: () => void; delay: number }> = [];
    let nextId = 1;

    const controller = createAutosaveController({
      save,
      textFieldDelay: 10,
      structuralChangeDelay: 10,
      setTimeoutFn: ((fn: () => void, delay?: number) => {
        const id = nextId++;
        timeouts.push({ id, fn, delay: delay ?? 0 });
        return id as unknown as ReturnType<typeof setTimeout>;
      }) as typeof setTimeout,
      clearTimeoutFn: ((id: ReturnType<typeof setTimeout>) => {
        const index = timeouts.findIndex((entry) => entry.id === (id as unknown as number));
        if (index >= 0) timeouts.splice(index, 1);
      }) as typeof clearTimeout,
    });

    controller.markTextChange();
    expect(timeouts).toHaveLength(1);
    timeouts[0]?.fn();

    await Promise.resolve();
    expect(save).toHaveBeenCalledTimes(1);
    expect(controller.isSaveInFlight()).toBe(true);

    // Edits during in-flight save should queue, not start a parallel request
    controller.markTextChange();
    controller.markStructuralChange();
    expect(save).toHaveBeenCalledTimes(1);

    resolveSave?.();
    await Promise.resolve();
    await Promise.resolve();

    // Follow-up scheduled with delay 0
    const followUp = timeouts.find((entry) => entry.delay === 0);
    expect(followUp).toBeTruthy();
    followUp?.fn();
    await Promise.resolve();

    expect(save).toHaveBeenCalledTimes(2);

    controller.dispose();
  });

  it('manual save during a pending autosave cancels the timer and persists once as manual', async () => {
    const save = vi.fn(async () => undefined);
    const timeouts: Array<{ id: number; fn: () => void; delay: number }> = [];
    let nextId = 1;

    const controller = createAutosaveController({
      save,
      textFieldDelay: 5000,
      setTimeoutFn: ((fn: () => void, delay?: number) => {
        const id = nextId++;
        timeouts.push({ id, fn, delay: delay ?? 0 });
        return id as unknown as ReturnType<typeof setTimeout>;
      }) as typeof setTimeout,
      clearTimeoutFn: ((id: ReturnType<typeof setTimeout>) => {
        const index = timeouts.findIndex((entry) => entry.id === (id as unknown as number));
        if (index >= 0) timeouts.splice(index, 1);
      }) as typeof clearTimeout,
    });

    controller.markTextChange();
    controller.markTextChange();
    expect(timeouts).toHaveLength(1);
    expect(timeouts[0]?.delay).toBe(5000);

    await controller.manualSave();

    expect(timeouts).toHaveLength(0);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ reason: 'manual' });
    // Debounced autosave must not also fire after manual save
    expect(save).not.toHaveBeenCalledWith({ reason: 'auto' });

    controller.dispose();
  });

  it('manual save during an in-flight request waits, then runs without overlapping', async () => {
    let inflight = 0;
    let maxInflight = 0;
    let resolveFirst: (() => void) | null = null;
    const reasons: Array<'auto' | 'manual'> = [];

    const save = vi.fn(async ({ reason }: { reason: 'auto' | 'manual' }) => {
      reasons.push(reason);
      inflight += 1;
      maxInflight = Math.max(maxInflight, inflight);
      await new Promise<void>((resolve) => {
        if (!resolveFirst) {
          resolveFirst = resolve;
        } else {
          resolve();
        }
      });
      inflight -= 1;
    });

    const timeouts: Array<{ id: number; fn: () => void; delay: number }> = [];
    let nextId = 1;

    const controller = createAutosaveController({
      save,
      textFieldDelay: 1,
      setTimeoutFn: ((fn: () => void, delay?: number) => {
        const id = nextId++;
        timeouts.push({ id, fn, delay: delay ?? 0 });
        return id as unknown as ReturnType<typeof setTimeout>;
      }) as typeof setTimeout,
      clearTimeoutFn: ((id: ReturnType<typeof setTimeout>) => {
        const index = timeouts.findIndex((entry) => entry.id === (id as unknown as number));
        if (index >= 0) timeouts.splice(index, 1);
      }) as typeof clearTimeout,
    });

    controller.markTextChange();
    timeouts[0]?.fn();
    await Promise.resolve();
    expect(controller.isSaveInFlight()).toBe(true);
    expect(reasons).toEqual(['auto']);

    const manualPromise = controller.manualSave();
    await Promise.resolve();

    // Still only the original in-flight save
    expect(maxInflight).toBe(1);
    expect(save).toHaveBeenCalledTimes(1);

    resolveFirst?.();
    await manualPromise;
    await Promise.resolve();
    await Promise.resolve();

    expect(maxInflight).toBe(1);
    expect(reasons).toEqual(['auto', 'manual']);
    expect(save).toHaveBeenCalledTimes(2);

    controller.dispose();
  });
});

describe('fingerprintSurveyPayload', () => {
  it('returns stable fingerprints for equivalent payloads', () => {
    const a = fingerprintSurveyPayload({ title: 'Hello', questions: [{ id: '1' }] });
    const b = fingerprintSurveyPayload({ title: 'Hello', questions: [{ id: '1' }] });
    const c = fingerprintSurveyPayload({ title: 'Hello!', questions: [{ id: '1' }] });

    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });
});
