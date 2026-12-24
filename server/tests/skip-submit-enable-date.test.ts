import { describe, expect, it } from 'vitest';
import { checkFinalSubmission } from '../src/lib/answer-validation.js';
import { walkSurvey } from '../src/lib/survey-flow.js';

const survey = {
  questions: [
    {
      id: 'route',
      type: 'multipleChoice',
      text: 'Route',
      isRequired: true,
      options: [{ id: 'skip', text: 'Skip' }, { id: 'stay', text: 'Stay' }],
      logic: {
        enabled: true,
        match: 'all',
        conditions: [{ id: 'c1', questionId: 'route', operator: 'is', values: ['skip'] }],
        actions: [{ id: 'a1', type: 'jump_to_submit' }],
      },
    },
    { id: 'later', type: 'text', text: 'Later', isRequired: true, options: [] },
  ],
};

describe('server skip to submit and date bounds', () => {
  it('does not require later questions after skip to submit', () => {
    const walk = walkSurvey(survey, [{ questionId: 'route', value: 'skip' }]);
    expect([...walk.activeQuestionIds]).toEqual(['route']);
    const result = checkFinalSubmission(survey, [{ questionId: 'route', value: 'skip' }]);
    expect(result.ok).toBe(true);
  });

  it('still requires later questions when skip to submit does not match', () => {
    const result = checkFinalSubmission(survey, [{ questionId: 'route', value: 'stay' }]);
    expect(result.ok).toBe(false);
  });

  it('rejects a date outside the configured range', () => {
    const dated = {
      questions: [{
        id: 'when',
        type: 'text',
        inputType: 'date',
        text: 'When',
        isRequired: true,
        minDate: '2026-01-01',
        maxDate: '2026-01-31',
        options: [],
      }],
    };
    expect(checkFinalSubmission(dated, [{ questionId: 'when', value: '2025-12-01' }]).ok).toBe(false);
    expect(checkFinalSubmission(dated, [{ questionId: 'when', value: '2026-01-10' }]).ok).toBe(true);
  });
});
