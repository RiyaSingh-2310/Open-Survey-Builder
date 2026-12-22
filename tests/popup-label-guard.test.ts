import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { shouldSuppressLabelActivation, installPopupLabelGuard } from '@/lib/popup-label-guard';

// The suite runs in a plain node environment, so a minimal Element stand-in is enough to exercise the logic.
class FakeElement {
  constructor(private readonly attrs: Record<string, string> = {}, public control: FakeElement | null = null, private readonly tag = 'div', private parent: FakeElement | null = null) {}
  matches(selector: string) {
    const popup = this.attrs['aria-haspopup'];
    return (popup !== undefined && popup !== 'false' && selector.includes('aria-haspopup')) || this.attrs.role === 'combobox';
  }
  closest(selector: string): FakeElement | null {
    if (selector === 'label') return this.tag === 'label' ? this : this.parent?.closest(selector) ?? null;
    return null;
  }
  contains(other: FakeElement): boolean { return other === this; }
  focus = vi.fn();
}

describe('popup label guard', () => {
  beforeAll(() => { vi.stubGlobal('Element', FakeElement); });
  afterEach(() => vi.clearAllMocks());

  it('suppresses a click on a label that points at a dropdown trigger', () => {
    const trigger = new FakeElement({ 'aria-haspopup': 'listbox' });
    const label = new FakeElement({}, trigger, 'label');
    expect(shouldSuppressLabelActivation({ target: label as unknown as EventTarget })).toBe(true);
  });

  it('does not suppress a click on the trigger itself, a combobox-less input label, or a non-popup control', () => {
    const trigger = new FakeElement({ 'aria-haspopup': 'listbox' });
    const labelOfTrigger = new FakeElement({}, trigger, 'label');
    const child = new FakeElement({}, null, 'span', labelOfTrigger);
    // clicking the trigger directly is not inside a label
    expect(shouldSuppressLabelActivation({ target: trigger as unknown as EventTarget })).toBe(false);
    const input = new FakeElement({});
    expect(shouldSuppressLabelActivation({ target: new FakeElement({}, input, 'label') as unknown as EventTarget })).toBe(false);
    // text nested inside the label still counts as the label
    expect(shouldSuppressLabelActivation({ target: child as unknown as EventTarget })).toBe(true);
    expect(shouldSuppressLabelActivation({ target: null })).toBe(false);
  });

  it('install registers a capture listener and returns a disposer', () => {
    const add = vi.fn(); const remove = vi.fn();
    const dispose = installPopupLabelGuard({ addEventListener: add, removeEventListener: remove } as unknown as Document);
    expect(add).toHaveBeenCalledWith('click', expect.any(Function), true);
    dispose();
    expect(remove).toHaveBeenCalledWith('click', add.mock.calls[0][1], true);
  });
});
