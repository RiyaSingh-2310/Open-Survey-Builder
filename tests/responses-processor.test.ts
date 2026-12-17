import { describe, expect, it } from 'vitest';
import { processResponses, filterResponseGroups } from '../src/features/survey-editor/lib/ResponsesProcessor';
import type { Survey, SurveyResponse } from '../src/types/survey';

const survey: Survey = {
  id: 'survey-1',
  title: 'Audit survey',
  description: '',
  isPublished: true,
  questions: [
    {
      id: 'q-new',
      type: 'multipleChoice',
      text: 'New question',
      isRequired: false,
      options: [
        { id: 'a', text: 'A' },
        { id: 'b', text: 'B' },
      ],
    },
  ],
};

describe('ResponsesProcessor', () => {
  it('surfaces orphaned answers after survey structure changes', () => {
    const responses: SurveyResponse[] = [
      {
        id: 'resp-1',
        surveyId: 'survey-1',
        submittedAt: '2026-01-01T00:00:00.000Z',
        answers: [
          { questionId: 'q-old', value: 'legacy-option' },
        ],
      },
    ];

    const groups = processResponses(survey, responses);
    expect(groups).toHaveLength(1);
    expect(groups[0].isOrphaned).toBe(true);
    expect(groups[0].responses[0].answer).toBe('legacy-option');
  });

  it('maps complex matrix answers into readable summary labels', () => {
    const matrixSurvey: Survey = {
      ...survey,
      questions: [
        {
          id: 'q-matrix',
          type: 'matrix',
          text: 'Matrix',
          isRequired: false,
          options: [{ id: 'row-1', text: 'Quality' }],
          matrixColumns: [
            { id: 'col-1', text: 'Poor' },
            { id: 'col-2', text: 'Great' },
          ],
        },
      ],
    };

    const responses: SurveyResponse[] = [
      {
        id: 'resp-2',
        surveyId: 'survey-1',
        submittedAt: '2026-01-01T00:00:00.000Z',
        answers: [
          {
            questionId: 'q-matrix',
            value: {
              kind: 'matrix',
              selections: { 'row-1': 'col-2' },
            },
          },
        ],
      },
    ];

    const groups = processResponses(matrixSurvey, responses);
    expect(groups).toHaveLength(1);
    expect(groups[0].responses[0].answer).toBe('Quality: Great');
  });

  it('does not treat empty filter text as a no-match filter state', () => {
    const responses: SurveyResponse[] = [
      {
        id: 'resp-3',
        surveyId: 'survey-1',
        submittedAt: '2026-01-01T00:00:00.000Z',
        answers: [{ questionId: 'q-new', value: 'a' }],
      },
    ];

    const groups = processResponses(survey, responses);
    expect(filterResponseGroups(groups, '')).toHaveLength(1);
    expect(filterResponseGroups(groups, 'missing')).toHaveLength(0);
  });

  it('creates a fallback group when submissions exist without answer payloads', () => {
    const responses: SurveyResponse[] = [
      {
        id: 'resp-empty',
        surveyId: 'survey-1',
        submittedAt: '2026-01-01T00:00:00.000Z',
        answers: [],
      },
    ];

    const groups = processResponses(survey, responses);
    expect(groups).toHaveLength(1);
    expect(groups[0].questionId).toBe('__unmapped__');
    expect(groups[0].responses[0].count).toBe(1);
  });
});
