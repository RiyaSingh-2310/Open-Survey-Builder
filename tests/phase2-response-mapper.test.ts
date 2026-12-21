import { describe, expect, it } from 'vitest';

import { dbSurveyResponseToSurveyResponse } from '@/utils/type-mappers';
import type { DbSurveyResponse } from '@/types/database';

const row = (status: unknown): DbSurveyResponse =>
  ({
    id: 'r1',
    surveyId: 's1',
    answers: [{ questionId: 'q1', value: 'a' }],
    submittedAt: '2026-01-01T00:00:00.000Z',
    metadata: { termination: { title: 'Ended' } },
    status,
  }) as unknown as DbSurveyResponse;

describe('dbSurveyResponseToSurveyResponse – status', () => {
  it('keeps the terminated status so the UI can badge and exclude it', () => {
    expect(dbSurveyResponseToSurveyResponse(row('terminated')).status).toBe('terminated');
  });

  it('keeps the other known statuses', () => {
    expect(dbSurveyResponseToSurveyResponse(row('submitted')).status).toBe('submitted');
    expect(dbSurveyResponseToSurveyResponse(row('draft')).status).toBe('draft');
    expect(dbSurveyResponseToSurveyResponse(row('partial')).status).toBe('partial');
  });

  it('drops unknown or missing statuses instead of inventing one', () => {
    expect(dbSurveyResponseToSurveyResponse(row('weird')).status).toBeUndefined();
    expect(dbSurveyResponseToSurveyResponse(row(undefined)).status).toBeUndefined();
  });
});
