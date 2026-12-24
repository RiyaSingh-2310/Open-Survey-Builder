import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup.js';

const survey = {
  id: 'survey-once',
  publicCode: 'once-code',
  isPublished: true,
  userId: 'owner-1',
  teamId: null,
  name: 'Once survey',
  description: '',
  settings: {},
  questions: [
    { id: 'q1', type: 'text', text: 'Feedback', isRequired: true, options: [] },
  ],
};

const baseResponse = {
  id: 'resp-once',
  surveyId: survey.id,
  status: 'draft',
  participantId: null,
  participantEmail: null,
  answers: [],
  metadata: {},
};

vi.mock('../src/prisma.js', () => ({
  prisma: {
    survey: { findUnique: vi.fn() },
    surveyResponse: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    teamMember: { findFirst: vi.fn() },
  },
}));

vi.mock('../src/lib/survey-notifications.js', () => ({
  sendSurveyNotifications: vi.fn(async () => undefined),
}));

import { app } from '../src/app.js';
import { prisma } from '../src/prisma.js';
import { sendSurveyNotifications } from '../src/lib/survey-notifications.js';

const sessionToken = jwt.sign(
  { responseId: baseResponse.id, surveyId: survey.id, scope: 'response-session' },
  process.env.JWT_SECRET as string,
);

describe('final submit is accepted once', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.survey.findUnique).mockResolvedValue(survey as never);
    vi.mocked(prisma.surveyResponse.count).mockResolvedValue(0 as never);
    vi.mocked(prisma.surveyResponse.findMany).mockResolvedValue([] as never);
    vi.mocked(prisma.surveyResponse.findUnique).mockResolvedValue(baseResponse as never);
  });

  it('rejects a second final write when the open response was already claimed', async () => {
    vi.mocked(prisma.surveyResponse.updateMany).mockResolvedValue({ count: 0 } as never);
    vi.mocked(prisma.surveyResponse.findUnique)
      .mockResolvedValueOnce(baseResponse as never)
      .mockResolvedValueOnce({ ...baseResponse, status: 'submitted' } as never);

    const res = await request(app)
      .post('/api/surveys/respond')
      .set('x-response-session-token', sessionToken)
      .send({
        surveyId: survey.id,
        responseId: baseResponse.id,
        sessionToken,
        answers: [{ questionId: 'q1', value: 'again' }],
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Response has already been submitted');
    expect(prisma.surveyResponse.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        id: baseResponse.id,
        status: { notIn: ['submitted', 'terminated'] },
      }),
    }));
    expect(sendSurveyNotifications).not.toHaveBeenCalled();
  });
});
