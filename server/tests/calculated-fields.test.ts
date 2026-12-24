import { describe, expect, it } from 'vitest';
import {
  resolveCalculatedFieldValues,
  sanitizeAutomationRulesForRespondents,
  withComputedFieldMetadata,
} from '../src/lib/calculated-fields.js';
import { checkFinalSubmission } from '../src/lib/answer-validation.js';

describe('server calculated fields', () => {
  it('stores calculated block values and matching calculate actions', () => {
    const survey = {
      questions: [
        { id: 'score', type: 'calculatedField', fieldName: 'score', fieldInitialValue: 7 },
        {
          id: 'gate',
          type: 'multipleChoice',
          options: [{ id: 'yes', text: 'Yes' }],
          logic: {
            enabled: true,
            conditions: [{ id: 'c1', questionId: 'gate', operator: 'is', values: ['yes'] }],
            actions: [{ id: 'a1', type: 'calculate', fieldName: 'score', operator: 'add', value: 3 }],
          },
        },
      ],
    };

    expect(resolveCalculatedFieldValues(survey, [{ questionId: 'gate', value: 'yes' }])).toEqual({ score: 10 });
    expect(withComputedFieldMetadata(survey, [{ questionId: 'gate', value: 'yes' }], { respondentName: 'Ada' })).toMatchObject({
      respondentName: 'Ada',
      computedFields: { score: 10 },
    });
  });

  it('removes notify and webhook actions before respondents receive automation rules', () => {
    expect(sanitizeAutomationRulesForRespondents([
      {
        id: 'rule-1',
        name: 'Score',
        when: { operator: 'all', conditions: [] },
        actions: [
          { type: 'calculate', targetField: 'score', operator: 'assign', operands: [{ kind: 'literal', value: 4 }] },
          { type: 'webhook', url: 'https://example.com/hook' },
        ],
      },
    ])).toEqual([
      {
        id: 'rule-1',
        name: 'Score',
        when: { operator: 'all', conditions: [] },
        actions: [{ type: 'calculate', targetField: 'score', operator: 'assign', operands: [{ kind: 'literal', value: 4 }] }],
      },
    ]);
  });

  it('blocks completion when an automation rule disables it', () => {
    const survey = {
      questions: [{ id: 'consent', type: 'multipleChoice', text: 'Consent', isRequired: true, options: [{ id: 'no', text: 'No' }] }],
      automationRules: [{
        id: 'rule-1',
        name: 'Block',
        when: { operator: 'all', conditions: [{ field: 'question:consent', operator: 'equals', value: 'no' }] },
        actions: [{ type: 'disable_completion', disabled: true }],
      }],
    };

    const check = checkFinalSubmission(survey, [{ questionId: 'consent', value: 'no' }]);
    expect(check.ok).toBe(false);
    expect(check.code).toBe('COMPLETION_DISABLED');
  });
});
