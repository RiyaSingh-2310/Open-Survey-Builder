import { describe, expect, it } from 'vitest';
import { resolveQuestionVisibility } from '../src/features/survey-response/lib/question-visibility';
import type { Question } from '../src/types/survey';

const questions: Question[] = [
  {
    id: 'q1',
    type: 'multipleChoice',
    text: 'Role',
    isRequired: false,
    options: [
      { id: 'eng', text: 'Engineer' },
      { id: 'des', text: 'Designer' },
    ],
  },
  {
    id: 'q2',
    type: 'text',
    text: 'Hidden unless engineer',
    isRequired: false,
    options: [],
    logic: {
      enabled: true,
      match: 'all',
      conditions: [
        {
          id: 'c1',
          questionId: 'q1',
          operator: 'is',
          values: ['eng'],
        },
      ],
      actions: [
        {
          id: 'a1',
          type: 'show_block',
          targetId: 'q2',
        },
      ],
    },
  },
  {
    id: 'q3',
    type: 'text',
    text: 'Legacy dependent',
    isRequired: false,
    options: [],
    conditionalLogic: {
      dependsOn: 'q1',
      operator: 'equals',
      value: 'des',
    },
  },
];

describe('question visibility', () => {
  it('keeps show_block targets hidden until conditions match', () => {
    const hidden = resolveQuestionVisibility(questions, {});
    expect(hidden.get('q2')).toBe(false);

    const shown = resolveQuestionVisibility(questions, { q1: 'eng' });
    expect(shown.get('q2')).toBe(true);
  });

  it('honours OR (match=any) and the legacy conditionOperator field', () => {
    const build = (logicExtra: Record<string, unknown>): Question[] => [
      {
        id: 'a', type: 'multipleChoice', text: 'A', isRequired: false,
        options: [{ id: 'a1', text: 'Yes' }, { id: 'a2', text: 'No' }],
      },
      {
        id: 'b', type: 'multipleChoice', text: 'B', isRequired: false,
        options: [{ id: 'b1', text: 'Yes' }, { id: 'b2', text: 'No' }],
      },
      {
        id: 'c', type: 'multipleChoice', text: 'Carrier', isRequired: false, options: [],
        logic: {
          enabled: true,
          conditions: [
            { id: 'c1', questionId: 'a', operator: 'is', values: ['a1'] },
            { id: 'c2', questionId: 'b', operator: 'is', values: ['b1'] },
          ],
          actions: [{ id: 'x', type: 'show_block', targetId: 'target' }],
          ...logicExtra,
        } as Question['logic'],
      },
      { id: 'target', type: 'text', text: 'Target', isRequired: false, options: [] },
    ];

    [{ match: 'any' }, { conditionOperator: 'any' }].forEach((extra) => {
      const qs = build(extra);
      expect(resolveQuestionVisibility(qs, { a: 'a1' }).get('target')).toBe(true);
      expect(resolveQuestionVisibility(qs, { b: 'b1' }).get('target')).toBe(true);
      expect(resolveQuestionVisibility(qs, { a: 'a2', b: 'b2' }).get('target')).toBe(false);
    });

    const andQs = build({ match: 'all' });
    expect(resolveQuestionVisibility(andQs, { a: 'a1' }).get('target')).toBe(false);
    expect(resolveQuestionVisibility(andQs, { a: 'a1', b: 'b1' }).get('target')).toBe(true);
  });

  it('still evaluates legacy conditionalLogic', () => {
    const visibility = resolveQuestionVisibility(questions, { q1: 'des' });
    expect(visibility.get('q3')).toBe(true);

    const hidden = resolveQuestionVisibility(questions, { q1: 'eng' });
    expect(hidden.get('q3')).toBe(false);
  });
});
