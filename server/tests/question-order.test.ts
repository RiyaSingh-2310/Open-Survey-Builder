import { describe, expect, it } from 'vitest';
import {
  buildRespondentQuestionOrder,
  preserveQuestionOrderMetadata,
  validateQuestionRandomization,
} from '../src/lib/question-order';

const questions = ['q1', 'q2', 'q3', 'q4', 'q5'].map((id) => ({ id, type: 'text', text: id }));

describe('server question order', () => {
  it('returns a stable respondent order and a different order for another seed', () => {
    const settings = {
      questionRandomization: {
        mode: 'groups',
        groups: [
          { id: 'g1', name: 'Fixed', order: 'fixed', questionIds: ['q1'] },
          { id: 'g2', name: 'Random', order: 'randomized', questionIds: ['q2', 'q3', 'q4'] },
          { id: 'g3', name: 'Fixed end', order: 'fixed', questionIds: ['q5'] },
        ],
      },
    };
    const first = buildRespondentQuestionOrder(questions, settings, 'response-a');
    expect(buildRespondentQuestionOrder(questions, settings, 'response-a')).toEqual(first);
    expect(first[0]).toBe('q1');
    expect(first[4]).toBe('q5');
    expect(buildRespondentQuestionOrder(questions, settings, 'response-b')).not.toEqual(first);
  });

  it('keeps a stored question order when a later submit sends new metadata', () => {
    const merged = preserveQuestionOrderMetadata(
      { questionOrder: ['q2', 'q1'], randomizationSeed: 'response-a', deviceToken: 'old' },
      { submitTime: 'now', deviceToken: 'new' },
    );
    expect(merged.questionOrder).toEqual(['q2', 'q1']);
    expect(merged.randomizationSeed).toBe('response-a');
    expect(merged.deviceToken).toBe('new');
  });

  it('reports a question assigned to two groups', () => {
    const issues = validateQuestionRandomization(questions, {
      questionRandomization: {
        mode: 'groups',
        groups: [
          { id: 'a', name: 'A', order: 'fixed', questionIds: ['q1'] },
          { id: 'b', name: 'B', order: 'randomized', questionIds: ['q1', 'q2'] },
        ],
      },
    });
    expect(issues).toContain('A question can belong to only one randomization group.');
  });
});
