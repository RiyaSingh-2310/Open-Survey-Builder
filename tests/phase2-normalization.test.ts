import { describe, expect, it } from 'vitest';
import { normalizeQuestion } from '../src/lib/question-normalization';
import { validateRequiredAnswer, getFirstValidationError } from '../src/lib/answer-values';
import type { Question } from '../src/types/survey';

describe('Phase 2 – normalization keeps new fields', () => {
  it('keeps randomization settings and the option "keep position" flag', () => {
    const question = normalizeQuestion({
      id: 'q',
      type: 'multipleChoice',
      text: 'Pick',
      options: [
        { id: 'a', text: 'A' },
        { id: 'other', text: 'Other', fixed: true },
      ],
      randomizeOptions: true,
      randomizationGroup: ' A ',
    });
    expect(question.randomizeOptions).toBe(true);
    expect(question.randomizationGroup).toBe('A');
    expect(question.options[1].fixed).toBe(true);
    expect(question.options[0].fixed).toBeUndefined();
  });

  it('seeds 0–10 options for NPS and keeps follow-up configuration', () => {
    const question = normalizeQuestion({
      id: 'n',
      type: 'nps',
      text: 'Recommend?',
      options: [],
      npsFollowUp: { enabled: true, required: true, detractorPrompt: 'Why so low?' },
    });
    expect(question.type).toBe('nps');
    expect(question.options.map((option) => option.id)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
    expect(question.npsFollowUp?.detractorPrompt).toBe('Why so low?');
  });

  it('keeps logic groups and new actions untouched', () => {
    const logic = {
      enabled: true,
      match: 'any' as const,
      conditions: [],
      groups: [{ id: 'g', match: 'all' as const, conditions: [] }],
      actions: [{ id: 'a', type: 'terminate_survey' as const, title: 'T', message: 'M' }],
    };
    const question = normalizeQuestion({ id: 'x', type: 'text', text: 'x', options: [], logic });
    expect(question.logic).toEqual(logic);
  });
});

describe('Phase 2 – NPS validation', () => {
  const nps = (extra: Partial<Question> = {}): Question => ({
    id: 'n',
    type: 'nps',
    text: 'NPS',
    isRequired: true,
    options: [],
    ...extra,
  });

  it('requires a score only when required, and rejects invalid scores', () => {
    expect(validateRequiredAnswer(nps(), undefined)).toMatch(/0 to 10/);
    expect(validateRequiredAnswer(nps({ isRequired: false }), undefined)).toBeNull();
    expect(validateRequiredAnswer(nps(), '7')).toBeNull();
    expect(validateRequiredAnswer(nps(), '0')).toBeNull();
    expect(validateRequiredAnswer(nps(), '11')).toMatch(/0 to 10/);
  });

  it('requires the follow-up text only when enabled + required and a score is chosen', () => {
    const question = nps({ npsFollowUp: { enabled: true, required: true } });
    expect(getFirstValidationError([question], { n: '3' })?.message).toMatch(/why you chose/);
    expect(getFirstValidationError([question], { n: '3', 'n::followup': 'slow' })).toBeNull();
    const optional = nps({ npsFollowUp: { enabled: true, required: false } });
    expect(getFirstValidationError([optional], { n: '3' })).toBeNull();
  });
});
