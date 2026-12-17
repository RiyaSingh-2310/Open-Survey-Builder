import { describe, expect, it } from 'vitest';
import { normalizeSurveyQuestion, normalizeSurveyQuestions } from '../src/lib/question-normalization.js';

describe('server question-normalization', () => {
  it('seeds likert options when creating with empty options', () => {
    const question = normalizeSurveyQuestion({
      id: 'q1',
      type: 'likert5',
      text: 'Agree?',
      options: [],
    });

    expect(question.options).toHaveLength(5);
    expect((question.options as Array<{ text: string }>)[0].text).toBe('Strongly disagree');
  });

  it('normalizes string checkbox options', () => {
    const question = normalizeSurveyQuestion({
      type: 'checkboxes',
      text: 'Pick',
      options: ['X', 'Y', 'Z'],
    });

    expect(question.options).toEqual([
      { id: 'option-1', text: 'X' },
      { id: 'option-2', text: 'Y' },
      { id: 'option-3', text: 'Z' },
    ]);
  });

  it('maps matrix rows/columns aliases', () => {
    const question = normalizeSurveyQuestion({
      type: 'matrix',
      text: 'Matrix',
      rows: ['R1'],
      columns: ['C1', 'C2'],
    });

    expect(question.options).toEqual([{ id: 'row-1', text: 'R1' }]);
    expect(question.matrixColumns).toEqual([
      { id: 'column-1', text: 'C1' },
      { id: 'column-2', text: 'C2' },
    ]);
  });

  it('normalizes survey question arrays', () => {
    const questions = normalizeSurveyQuestions([
      { type: 'likert10', options: [] },
      { type: 'ranking', options: ['One', 'Two'] },
    ]);

    expect(questions[0].options).toHaveLength(10);
    expect(questions[1].options).toEqual([
      { id: 'option-1', text: 'One' },
      { id: 'option-2', text: 'Two' },
    ]);
  });
});
