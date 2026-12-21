import { describe, expect, it } from 'vitest';
import {
  isCompletionDisabledForAnswers,
  resolveQuestionVisibility,
} from '../src/features/survey-response/lib/question-visibility';
import type { Question } from '../src/types/survey';

const demo = (): Question[] => [
  {
    id: 'years',
    type: 'text',
    text: 'Years of experience',
    isRequired: false,
    options: [],
  },
  {
    id: 'consent',
    type: 'multipleChoice',
    text: 'Consent',
    isRequired: true,
    options: [
      { id: 'yes', text: 'Yes' },
      { id: 'no', text: 'No' },
    ],
  },
  {
    id: 'advanced',
    type: 'text',
    text: 'Advanced follow-up',
    isRequired: false,
    options: [],
    isVisible: false,
  },
  {
    id: 'carrier-years',
    type: 'text',
    text: 'Rule carrier (years > 5)',
    isRequired: false,
    options: [],
    logic: {
      enabled: true,
      match: 'all',
      conditions: [{ id: 'c1', questionId: 'years', operator: 'greaterThan', values: ['5'] }],
      actions: [{ id: 'a1', type: 'show_block', targetId: 'advanced' }],
    },
  },
  {
    id: 'carrier-consent',
    type: 'text',
    text: 'Rule carrier (consent = No)',
    isRequired: false,
    options: [],
    logic: {
      enabled: true,
      match: 'all',
      conditions: [{ id: 'c2', questionId: 'consent', operator: 'is', values: ['no'] }],
      actions: [{ id: 'a2', type: 'disable_completion' }],
    },
  },
];

describe('Phase 1 demo survey logic', () => {
  it('shows a hidden follow-up only when a numeric answer is greater than the threshold', () => {
    const qs = demo();
    expect(resolveQuestionVisibility(qs, { years: '3' }).get('advanced')).toBe(false);
    expect(resolveQuestionVisibility(qs, { years: '5' }).get('advanced')).toBe(false);
    expect(resolveQuestionVisibility(qs, { years: '7' }).get('advanced')).toBe(true);
  });

  it('keeps completion enabled until a disable_completion rule matches', () => {
    const qs = demo();
    expect(isCompletionDisabledForAnswers(qs, {})).toBe(false);
    expect(isCompletionDisabledForAnswers(qs, { consent: 'yes' })).toBe(false);
    expect(isCompletionDisabledForAnswers(qs, { consent: 'no' })).toBe(true);
  });

  it('ignores disabled rules when computing completion state', () => {
    const qs = demo();
    qs[4] = { ...qs[4], logic: { ...qs[4].logic!, enabled: false } };
    expect(isCompletionDisabledForAnswers(qs, { consent: 'no' })).toBe(false);
  });
});
