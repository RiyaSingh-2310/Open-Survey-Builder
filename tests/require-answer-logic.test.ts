import { describe, expect, it } from 'vitest';
import { applyLogicRequirements, getLogicRequiredQuestionIds } from '@/features/survey-response/lib/question-visibility';
import { getFirstValidationError } from '@/lib/answer-values';
import type { Question } from '@/types/survey';

const base = { options: [], isRequired: false } as const;
const questions = [
  { ...base, id: 'route', type: 'multipleChoice', text: 'Route', options: [{ id: 'skip', text: 'Skip' }, { id: 'normal', text: 'Normal' }] },
  { ...base, id: 'mid', type: 'text', text: 'Middle' },
  {
    ...base, id: 'target', type: 'text', text: 'Target',
    logic: {
      enabled: true, match: 'all',
      conditions: [{ id: 'c1', questionId: 'route', operator: 'is', values: ['normal'] }],
      actions: [{ id: 'a1', type: 'require_answer', targetId: 'mid' }],
    },
  },
] as unknown as Question[];

describe('require_answer logic action (client)', () => {
  it('requires the target only while the rule matches', () => {
    expect([...getLogicRequiredQuestionIds(questions, { route: 'normal' })]).toEqual(['mid']);
    expect(getLogicRequiredQuestionIds(questions, { route: 'skip' }).size).toBe(0);
    expect(getLogicRequiredQuestionIds(questions, {}).size).toBe(0);
  });

  it('blocks navigation on an empty logic-required question and clears once answered', () => {
    const page = [questions[1]];
    const empty = getFirstValidationError(applyLogicRequirements(page, questions, { route: 'normal' }), { route: 'normal' });
    expect(empty?.questionId).toBe('mid');
    const answers = { route: 'normal', mid: 'hi' };
    expect(getFirstValidationError(applyLogicRequirements(page, questions, answers), answers)).toBeNull();
    expect(getFirstValidationError(applyLogicRequirements(page, questions, { route: 'skip' }), { route: 'skip' })).toBeNull();
  });
});
