import { describe, expect, it } from 'vitest';
import { computeQuestionPath, getSubmittableAnswers, resolveNextQuestion } from '@/features/survey-response/lib/survey-flow';
import { resolveQuestionEnabled } from '@/features/survey-response/lib/question-visibility';
import { validateTextAnswer } from '@/lib/answer-values';
import type { Question } from '@/types/survey';

const base = { options: [], isRequired: false, type: 'text' as const };

const questions = [
  {
    ...base,
    id: 'route',
    type: 'multipleChoice',
    text: 'Route',
    options: [{ id: 'skip', text: 'Skip' }, { id: 'stay', text: 'Stay' }],
    logic: {
      enabled: true,
      match: 'all',
      conditions: [{ id: 'c1', questionId: 'route', operator: 'is', values: ['skip'] }],
      actions: [{ id: 'a1', type: 'jump_to_submit' }],
    },
  },
  { ...base, id: 'later', text: 'Later question', isRequired: true },
] as unknown as Question[];

describe('skip to submit, enable logic, and date ranges', () => {
  it('ends the path at the trigger question when skip to submit matches', () => {
    expect(computeQuestionPath(questions, { route: 'skip' }).path).toEqual(['route']);
    expect(resolveNextQuestion(questions, { route: 'skip' }, 'route')).toEqual({ type: 'end' });
    expect(computeQuestionPath(questions, { route: 'stay' }).path).toEqual(['route', 'later']);
  });

  it('disables a later question until an enable rule matches, and drops its answer', () => {
    const survey = [
      {
        ...base,
        id: 'gate',
        type: 'multipleChoice',
        text: 'Gate',
        options: [{ id: 'yes', text: 'Yes' }, { id: 'no', text: 'No' }],
        logic: {
          enabled: true,
          match: 'all',
          conditions: [{ id: 'c1', questionId: 'gate', operator: 'is', values: ['yes'] }],
          actions: [{ id: 'a1', type: 'enable_block', targetId: 'detail' }],
        },
      },
      { ...base, id: 'detail', text: 'Detail', isRequired: true },
    ] as unknown as Question[];

    expect(resolveQuestionEnabled(survey, { gate: 'no' }).get('detail')).toBe(false);
    expect(resolveQuestionEnabled(survey, { gate: 'yes' }).get('detail')).toBe(true);

    const navigation = computeQuestionPath(survey, { gate: 'no', detail: 'secret' });
    expect(getSubmittableAnswers(survey, { gate: 'no', detail: 'secret' }, {
      pages: navigation.pages,
      path: navigation.pages.map((page) => page.index),
      visibility: navigation.visibility,
      questionPath: navigation.path,
      enabled: navigation.enabled,
    })).toEqual({ gate: 'no' });
  });

  it('rejects dates and ranges outside the configured bounds', () => {
    const dateQuestion = { ...base, id: 'when', text: 'When', inputType: 'date', minDate: '2026-01-01', maxDate: '2026-01-31' } as Question;
    const rangeQuestion = { ...base, id: 'span', text: 'Span', inputType: 'dateRange', minDate: '2026-01-01', maxDate: '2026-01-31' } as Question;
    expect(validateTextAnswer(dateQuestion, '2025-12-31')).toMatch(/on or after/);
    expect(validateTextAnswer(dateQuestion, '2026-01-15')).toBeNull();
    expect(validateTextAnswer(rangeQuestion, '2026-01-02/2026-02-01')).toMatch(/on or before/);
    expect(validateTextAnswer(rangeQuestion, '2026-01-02/2026-01-10')).toBeNull();
  });
});
