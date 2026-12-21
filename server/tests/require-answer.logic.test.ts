import { describe, expect, it } from 'vitest';
import { checkFinalSubmission } from '../src/lib/answer-validation.js';

const survey = {
  questions: [
    {
      id: 'route', type: 'multipleChoice', text: 'Route', isRequired: true,
      options: [{ id: 'skip', text: 'Skip' }, { id: 'normal', text: 'Normal' }],
    },
    { id: 'mid', type: 'text', text: 'Middle', isRequired: false, options: [] },
    {
      id: 'target', type: 'text', text: 'Target', isRequired: false, options: [],
      logic: {
        enabled: true, match: 'all',
        conditions: [{ id: 'c1', questionId: 'route', operator: 'is', values: ['normal'] }],
        actions: [{ id: 'a1', type: 'require_answer', targetId: 'mid' }],
      },
    },
  ],
};
const A = (questionId: string, value: unknown) => ({ questionId, value });

describe('require_answer logic action (server mirror)', () => {
  it('rejects a final submission that leaves the logic-required question empty', () => {
    const check = checkFinalSubmission(survey, [A('route', 'normal')]);
    expect(check.ok).toBe(false);
    expect(check.issues.map((issue) => issue.questionId)).toContain('mid');
  });

  it('accepts it once the required question is answered', () => {
    expect(checkFinalSubmission(survey, [A('route', 'normal'), A('mid', 'hello')]).ok).toBe(true);
  });

  it('does not require the question when the rule does not match', () => {
    expect(checkFinalSubmission(survey, [A('route', 'skip')]).ok).toBe(true);
  });
});
