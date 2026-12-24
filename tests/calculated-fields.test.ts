import { describe, expect, it } from 'vitest';
import { resolveCalculatedFieldValues } from '../src/features/survey-response/lib/calculated-fields';
import type { Question } from '../src/types/survey';

const calculated = (fieldName: string, fieldInitialValue: number): Question => ({
  id: fieldName,
  type: 'calculatedField',
  text: '',
  isRequired: false,
  options: [],
  fieldName,
  fieldValueType: 'number',
  fieldInitialValue,
});

describe('calculated field runtime', () => {
  it('stores the starting value of a calculated field block', () => {
    expect(resolveCalculatedFieldValues({
      questions: [calculated('score', 7)],
      answers: {},
    })).toEqual({ score: 7 });
  });

  it('applies a matching calculate action', () => {
    const questions: Question[] = [
      calculated('score', 2),
      {
        id: 'gate',
        type: 'multipleChoice',
        text: 'Add points?',
        isRequired: true,
        options: [{ id: 'yes', text: 'Yes' }, { id: 'no', text: 'No' }],
        logic: {
          enabled: true,
          match: 'all',
          conditions: [{ id: 'c1', questionId: 'gate', operator: 'is', values: ['yes'] }],
          actions: [{ id: 'a1', type: 'calculate', fieldName: 'score', operator: 'add', value: 3 }],
        },
      },
    ];

    expect(resolveCalculatedFieldValues({ questions, answers: { gate: 'yes' } })).toEqual({ score: 5 });
    expect(resolveCalculatedFieldValues({ questions, answers: { gate: 'no' } })).toEqual({ score: 2 });
  });

  it('runs automation calculate rules against computed fields', () => {
    expect(resolveCalculatedFieldValues({
      questions: [{ id: 'hours', type: 'text', inputType: 'number', text: 'Hours', isRequired: false, options: [] }],
      answers: { hours: '4' },
      computedFields: [{ id: 'total', name: 'total', valueType: 'number', initialValue: 1 }],
      automationRules: [{
        id: 'rule-1',
        name: 'Add hours',
        when: { operator: 'all', conditions: [{ field: 'question:hours', operator: 'isAnswered' }] },
        actions: [{
          type: 'calculate',
          targetField: 'total',
          operator: 'add',
          operands: [{ kind: 'field', value: 'question:hours' }],
        }],
      }],
    })).toEqual({ total: 5 });
  });
});
