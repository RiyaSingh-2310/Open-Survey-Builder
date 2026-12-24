import { describe, expect, it } from 'vitest';
import {
  buildLikertOptions,
  ensureQuestionOptionsForDisplay,
  normalizeQuestion,
  normalizeQuestionOptions,
  normalizeQuestions,
} from '../src/lib/question-normalization';
import { dbSurveyToSurvey } from '../src/utils/type-mappers';
import type { DbSurvey } from '../src/types/database';

describe('question-normalization', () => {
  it('seeds default likert options when options are empty', () => {
    const question = normalizeQuestion({
      id: 'q-likert',
      type: 'likert5',
      text: 'Rate this',
      options: [],
    });

    expect(question.options).toHaveLength(5);
    expect(question.options[0].text).toBe('Strongly disagree');
    expect(question.options[4].text).toBe('Strongly agree');
  });

  it('keeps answer-option jump destinations when normalizing', () => {
    const options = normalizeQuestionOptions([
      { id: 'python', text: 'Python', jumpToQuestionId: 'py1' },
      { id: 'java', text: 'Java' },
    ], 'option');
    expect(options[0]).toMatchObject({ id: 'python', text: 'Python', jumpToQuestionId: 'py1' });
    expect(options[1].jumpToQuestionId).toBeUndefined();
  });

  it('normalizes string checkbox options into id/text objects', () => {
    const options = normalizeQuestionOptions(['X', 'Y', 'Z'], 'option');
    expect(options).toEqual([
      { id: 'option-1', text: 'X' },
      { id: 'option-2', text: 'Y' },
      { id: 'option-3', text: 'Z' },
    ]);
  });

  it('maps matrix rows/columns aliases used by API payloads', () => {
    const question = normalizeQuestion({
      id: 'q-matrix',
      type: 'matrix',
      text: 'Matrix',
      rows: ['Row A', 'Row B'],
      columns: ['Poor', 'Great'],
    });

    expect(question.options.map((option) => option.text)).toEqual(['Row A', 'Row B']);
    expect(question.matrixColumns?.map((option) => option.text)).toEqual(['Poor', 'Great']);
  });

  it('preserves ranking, fileUpload, and signature fields through dbSurveyToSurvey', () => {
    const dbSurvey = {
      id: 'survey-1',
      name: 'Advanced',
      description: '',
      questions: [
        {
          id: 'q-rank',
          type: 'ranking',
          text: 'Rank these',
          options: ['Alpha', 'Beta'],
          blockType: 'ranking',
        },
        {
          id: 'q-file',
          type: 'fileUpload',
          text: 'Upload',
          placeholder: 'Drop files',
          blockType: 'fileUpload',
        },
        {
          id: 'q-sign',
          type: 'signature',
          text: 'Sign here',
          blockType: 'signature',
        },
        {
          id: 'q-matrix',
          type: 'matrix',
          text: 'Matrix',
          rows: ['R1'],
          columns: ['C1', 'C2'],
          blockType: 'matrix',
        },
      ],
      is_published: true,
      created_at: '2026-01-01T00:00:00.000Z',
    } as unknown as DbSurvey;

    const survey = dbSurveyToSurvey(dbSurvey);
    expect(survey.questions[0].options.map((option) => option.text)).toEqual(['Alpha', 'Beta']);
    expect(survey.questions[1]).toMatchObject({
      type: 'fileUpload',
      placeholder: 'Drop files',
      blockType: 'fileUpload',
    });
    expect(survey.questions[2]).toMatchObject({
      type: 'signature',
      blockType: 'signature',
    });
    expect(survey.questions[3].matrixColumns?.map((column) => column.text)).toEqual(['C1', 'C2']);
  });

  it('ensureQuestionOptionsForDisplay rebuilds empty likert scales', () => {
    const ensured = ensureQuestionOptionsForDisplay({
      id: 'q1',
      type: 'likert7',
      text: 'Scale',
      isRequired: false,
      options: [],
    });

    expect(ensured.options).toHaveLength(7);
    expect(buildLikertOptions('likert10')).toHaveLength(10);
  });

  it('normalizes a mixed question list', () => {
    const questions = normalizeQuestions([
      { type: 'checkboxes', text: 'Pick', options: ['X', 'Y'] },
      { type: 'likert10', text: 'Score', options: [] },
    ]);

    expect(questions[0].options.map((option) => option.text)).toEqual(['X', 'Y']);
    expect(questions[1].options).toHaveLength(10);
  });
});
