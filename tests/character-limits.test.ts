import { describe, expect, it } from 'vitest';

import { parseCharacterLimit } from '../src/features/survey-editor/lib/character-limits';

describe('parseCharacterLimit', () => {
  it('empty means no limit', () => {
    expect(parseCharacterLimit('', 'min', undefined)).toEqual({ value: undefined });
    expect(parseCharacterLimit('  ', 'max', 5)).toEqual({ value: undefined });
  });

  it('accepts whole numbers; min may be 0, max must be at least 1', () => {
    expect(parseCharacterLimit('0', 'min', undefined)).toEqual({ value: 0 });
    expect(parseCharacterLimit('12', 'max', undefined)).toEqual({ value: 12 });
    expect(parseCharacterLimit('0', 'max', undefined).error).toMatch(/at least 1/);
  });

  it('rejects negatives, decimals, exponents and text', () => {
    for (const bad of ['-1', '1.5', '1e3', 'abc', '5 0']) {
      expect(parseCharacterLimit(bad, 'max', undefined).error).toMatch(/whole number/);
    }
    expect(parseCharacterLimit('999999', 'max', undefined).error).toMatch(/up to/);
  });

  it('keeps minimum <= maximum from both sides', () => {
    expect(parseCharacterLimit('10', 'min', 5).error).toMatch(/Minimum cannot/);
    expect(parseCharacterLimit('5', 'min', 5)).toEqual({ value: 5 });
    expect(parseCharacterLimit('3', 'max', 5).error).toMatch(/Maximum cannot/);
    expect(parseCharacterLimit('5', 'max', 5)).toEqual({ value: 5 });
  });
});
