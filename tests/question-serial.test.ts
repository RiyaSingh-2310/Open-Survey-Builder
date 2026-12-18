import { describe, expect, it } from 'vitest';

import type { Question } from '@/types/survey';
import {
  buildQuestionSerialMap,
  getQuestionSerialNumber,
  isNumberedSurveyQuestion,
} from '@/lib/question-serial';

const q = (partial: Partial<Question> & Pick<Question, 'id' | 'type'>): Question =>
  ({
    text: partial.text ?? 'Question',
    options: partial.options ?? [],
    isRequired: false,
    ...partial,
  }) as Question;

describe('question serial numbering', () => {
  it('skips content and system blocks', () => {
    expect(isNumberedSurveyQuestion(q({ id: '1', type: 'content', blockType: 'title' }))).toBe(false);
    expect(isNumberedSurveyQuestion(q({ id: '2', type: 'hiddenField' }))).toBe(false);
    expect(isNumberedSurveyQuestion(q({ id: '3', type: 'calculatedField' }))).toBe(false);
    expect(isNumberedSurveyQuestion(q({ id: '4', type: 'multipleChoice' }))).toBe(true);
  });

  it('skips manually hidden questions', () => {
    expect(
      isNumberedSurveyQuestion(q({ id: '1', type: 'text', isVisible: false })),
    ).toBe(false);
  });

  it('assigns consecutive 1-based serials by display order', () => {
    const questions = [
      q({ id: 'intro', type: 'content', blockType: 'textBlock' }),
      q({ id: 'a', type: 'multipleChoice' }),
      q({ id: 'hidden', type: 'text', isVisible: false }),
      q({ id: 'b', type: 'checkboxes' }),
      q({ id: 'sys', type: 'hiddenField' }),
      q({ id: 'c', type: 'text' }),
    ];

    expect(getQuestionSerialNumber(questions, 'a')).toBe(1);
    expect(getQuestionSerialNumber(questions, 'b')).toBe(2);
    expect(getQuestionSerialNumber(questions, 'c')).toBe(3);
    expect(getQuestionSerialNumber(questions, 'intro')).toBeNull();
    expect(getQuestionSerialNumber(questions, 'hidden')).toBeNull();

    const map = buildQuestionSerialMap(questions);
    expect([...map.entries()]).toEqual([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ]);
  });

  it('recalculates after reorder', () => {
    const questions = [
      q({ id: 'b', type: 'checkboxes' }),
      q({ id: 'a', type: 'multipleChoice' }),
    ];
    expect(getQuestionSerialNumber(questions, 'b')).toBe(1);
    expect(getQuestionSerialNumber(questions, 'a')).toBe(2);
  });
});
