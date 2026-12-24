import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup.js';

const survey = {
  id: 'survey-quota',
  publicCode: 'quota-code',
  isPublished: true,
  userId: 'owner-1',
  teamId: null,
  name: 'Quota survey',
  description: '',
  settings: { access: { maxSubmissions: 1 } },
  questions: [
    { id: 'q1', type: 'text', text: 'Feedback', isRequired: true, options: [] },
  ],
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
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
  },
}));

vi.mock('../src/lib/survey-notifications.js', () => ({
  sendSurveyNotifications: vi.fn(async () => undefined),
}));

import { app } from '../src/app.js';
import { prisma } from '../src/prisma.js';

const sessionToken = jwt.sign(
  { responseId: 'resp-quota', surveyId: survey.id, scope: 'response-session' },
  process.env.JWT_SECRET as string,
);

const baseResponse = {
  id: 'resp-quota',
  surveyId: survey.id,
  status: 'draft',
  participantId: null,
  participantEmail: null,
  answers: [],
  metadata: {},
};

describe('Quota submission lock', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.survey.findUnique).mockResolvedValue(survey as never);
    vi.mocked(prisma.surveyResponse.count).mockResolvedValue(0 as never);
    vi.mocked(prisma.surveyResponse.findUnique).mockResolvedValue(baseResponse as never);
    vi.mocked(prisma.surveyResponse.update).mockImplementation((async ({ data }: { data: Record<string, unknown> }) => ({
      ...baseResponse,
      ...data,
    })) as never);
    vi.mocked(prisma.surveyResponse.updateMany).mockImplementation((async ({ data }: { data: Record<string, unknown> }) => {
      const saved = await prisma.surveyResponse.update({ where: { id: baseResponse.id }, data } as never);
      vi.mocked(prisma.surveyResponse.findUnique).mockResolvedValue(saved as never);
      return { count: 1 };
    }) as never);
    vi.mocked(prisma.$transaction).mockImplementation((async (callback: (tx: typeof prisma) => Promise<unknown>) => callback(prisma)) as never);
    vi.mocked(prisma.$queryRaw).mockResolvedValue([{ id: survey.id }] as never);
  });

  it('rejects a final submit when the locked recount shows the quota is already full', async () => {
    vi.mocked(prisma.surveyResponse.count)
      .mockResolvedValueOnce(0 as never)
      .mockResolvedValueOnce(1 as never);

    const res = await request(app)
      .post('/api/surveys/respond')
      .set('x-response-session-token', sessionToken)
      .send({
        surveyId: survey.id,
        responseId: 'resp-quota',
        sessionToken,
        answers: [{ questionId: 'q1', value: 'late' }],
      });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('RESPONSE_LIMIT_REACHED');
    expect(prisma.$transaction).toHaveBeenCalled();
    expect(prisma.$queryRaw).toHaveBeenCalled();
    expect(prisma.surveyResponse.updateMany).not.toHaveBeenCalled();
  });

  it('stores the response when the locked recount still has a free slot', async () => {
    const res = await request(app)
      .post('/api/surveys/respond')
      .set('x-response-session-token', sessionToken)
      .send({
        surveyId: survey.id,
        responseId: 'resp-quota',
        sessionToken,
        answers: [{ questionId: 'q1', value: 'accepted' }],
      });

    expect(res.status).toBe(201);
    expect(prisma.surveyResponse.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: 'submitted' }),
    }));
  });
});
