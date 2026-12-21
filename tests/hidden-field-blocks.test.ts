import { describe, expect, it } from 'vitest';
import {
  isSystemFieldBlock,
  resolveHiddenFieldBlockValues,
} from '../src/features/survey-response/lib/hidden-fields';
import type { Question } from '../src/types/survey';

const hidden = (fieldKey: string, fieldDefaultValue = ''): Question => ({
  id: fieldKey,
  type: 'hiddenField',
  text: '',
  isRequired: false,
  options: [],
  fieldKey,
  fieldDefaultValue,
});

describe('hidden field blocks', () => {
  it('uses the URL parameter when present and the default otherwise', () => {
    const questions = [hidden('source', 'demo'), hidden('campaign', 'spring'), hidden('empty')];
    const values = resolveHiddenFieldBlockValues(questions, new URLSearchParams('source=email'));
    expect(values).toEqual({ source: 'email', campaign: 'spring' });
  });

  it('ignores non-hidden questions', () => {
    const text: Question = { id: 't', type: 'text', text: 'T', isRequired: false, options: [] };
    expect(resolveHiddenFieldBlockValues([text], new URLSearchParams())).toEqual({});
  });

  it('flags hidden and calculated blocks as system blocks', () => {
    expect(isSystemFieldBlock({ type: 'hiddenField' })).toBe(true);
    expect(isSystemFieldBlock({ type: 'calculatedField' })).toBe(true);
    expect(isSystemFieldBlock({ type: 'text' })).toBe(false);
  });
});
