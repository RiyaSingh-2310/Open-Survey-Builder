import { describe, expect, it } from 'vitest';
import type { Question } from '../src/types/survey';
import {
  applyQuestionOrder,
  buildRespondentQuestionOrder,
  validateQuestionRandomization,
} from '../src/features/survey-response/lib/question-order';
import { applyRandomization } from '../src/features/survey-response/lib/randomization';

const text = (id: string): Question => ({
  id,
  type: 'text',
  text: id,
  isRequired: false,
  options: [],
});

const questions = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8'].map(text);

describe('survey question order', () => {
  it('keeps the original order', () => {
    expect(buildRespondentQuestionOrder(questions, { questionRandomization: { mode: 'original' } }, 'seed'))
      .toEqual(questions.map((question) => question.id));
  });

  it('shuffles all eligible questions and stays stable for the same seed', () => {
    const settings = { questionRandomization: { mode: 'all' as const } };
    const first = buildRespondentQuestionOrder(questions, settings, 'resp-1');
    const again = buildRespondentQuestionOrder(questions, settings, 'resp-1');
    const other = buildRespondentQuestionOrder(questions, settings, 'resp-2');
    expect(first).toEqual(again);
    expect([...first].sort()).toEqual(questions.map((question) => question.id));
    expect(first).not.toEqual(other);
  });

  it('keeps any selected questions fixed, including questions that are not identity fields', () => {
    const settings = {
      questionRandomization: {
        mode: 'all' as const,
        excludedQuestionIds: ['q2', 'q6'],
      },
    };
    for (let seed = 0; seed < 20; seed += 1) {
      const order = buildRespondentQuestionOrder(questions, settings, `seed-${seed}`);
      expect(order[1]).toBe('q2');
      expect(order[5]).toBe('q6');
    }
  });

  it('keeps fixed groups in place and shuffles only randomized groups', () => {
    const settings = {
      questionRandomization: {
        mode: 'groups' as const,
        groups: [
          { id: 'g1', name: 'Start', order: 'fixed' as const, questionIds: ['q1', 'q2', 'q3'] },
          { id: 'g2', name: 'Middle', order: 'randomized' as const, questionIds: ['q4', 'q5', 'q6'] },
          { id: 'g3', name: 'End', order: 'fixed' as const, questionIds: ['q7', 'q8'] },
        ],
      },
    };
    const orders = new Set<string>();
    for (let seed = 0; seed < 30; seed += 1) {
      const order = buildRespondentQuestionOrder(questions, settings, `group-${seed}`);
      expect(order.slice(0, 3)).toEqual(['q1', 'q2', 'q3']);
      expect(order.slice(6)).toEqual(['q7', 'q8']);
      expect([...order.slice(3, 6)].sort()).toEqual(['q4', 'q5', 'q6']);
      orders.add(order.join(','));
    }
    expect(orders.size).toBeGreaterThan(1);
  });

  it('does not rewrite the saved question objects when applying a respondent order', () => {
    const ordered = applyQuestionOrder(questions, ['q3', 'q1', 'q2', 'q4', 'q5', 'q6', 'q7', 'q8']);
    expect(ordered.map((question) => question.id)).toEqual(['q3', 'q1', 'q2', 'q4', 'q5', 'q6', 'q7', 'q8']);
    expect(questions.map((question) => question.id)).toEqual(['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8']);
  });

  it('keeps a jump destination after its source', () => {
    const branched: Question[] = [
      {
        ...text('source'),
        type: 'multipleChoice',
        options: [
          { id: 'a', text: 'A', jumpToQuestionId: 'later' },
          { id: 'b', text: 'B' },
        ],
      },
      text('mid'),
      text('later'),
    ];
    for (let seed = 0; seed < 20; seed += 1) {
      const order = buildRespondentQuestionOrder(branched, { questionRandomization: { mode: 'all' } }, `jump-${seed}`);
      expect(order.indexOf('source')).toBeLessThan(order.indexOf('later'));
    }
  });

  it('randomizes questions without forcing option randomization', () => {
    const choice: Question = {
      id: 'choice',
      type: 'multipleChoice',
      text: 'Choice',
      isRequired: false,
      randomizeOptions: false,
      options: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
        { id: 'c', text: 'C' },
      ],
    };
    const shown = applyRandomization(
      [text('intro'), choice, text('end')],
      'resp-9',
      { questionRandomization: { mode: 'all', excludedQuestionIds: ['intro', 'end'] } },
    );
    expect(shown.find((question) => question.id === 'choice')?.options.map((option) => option.id)).toEqual(['a', 'b', 'c']);
  });

  it('rejects a group that mixes jump-logic branches', () => {
    const branched: Question[] = [
      {
        ...text('lang'),
        type: 'multipleChoice',
        options: [
          { id: 'py', text: 'Python', jumpToQuestionId: 'py1' },
          { id: 'js', text: 'React', jumpToQuestionId: 'js1' },
        ],
      },
      text('py1'),
      text('js1'),
    ];
    const issues = validateQuestionRandomization(branched, {
      questionRandomization: {
        mode: 'groups',
        groups: [{ id: 'mix', name: 'Mixed', order: 'randomized', questionIds: ['py1', 'js1'] }],
      },
    });
    expect(issues.some((issue) => issue.includes('different jump-logic branches'))).toBe(true);
  });
});
