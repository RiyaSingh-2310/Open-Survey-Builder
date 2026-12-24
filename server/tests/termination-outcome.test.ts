import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup.js';

/**
 * Termination outcomes (screen-out / over quota / quality) and the closed/quota access reason. Prisma is mocked; the controllers, validators and routes are real.
 */

const bearer = `Bearer ${jwt.sign({ userId: 'owner-1' }, process.env.JWT_SECRET as string)}`;

const survey = {
  id: 'survey-out',
  publicCode: 'out-code',
  isPublished: true,
  userId: 'owner-1',
  teamId: null,
  name: 'Phase 3',
  description: '',
  settings: {},
  questions: [
    {
      id: 'consent',
      type: 'multipleChoice',
      text: 'Consent?',
      isRequired: true,
      options: [{ id: 'yes', text: 'Yes' }, { id: 'no', text: 'No' }],
      logic: {
        enabled: true,
        match: 'all',
        conditions: [{ id: 'c1', questionId: 'consent', operator: 'is', values: ['no'] }],
        actions: [{ id: 'a1', type: 'terminate_survey', title: 'Thanks', message: 'Bye', outcome: 'quality' }],
      },
    },
    { id: 'q-1', text: 'First question', type: 'text', options: [] },
    { id: 'q-2', text: 'Second question', type: 'text', options: [] },
  ],
};

vi.mock('../src/prisma.js', () => ({
  prisma: {
    survey: { findUnique: vi.fn() },
    surveyInsightEvent: { create: vi.fn(), findMany: vi.fn() },
    surveyResponse: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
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
import { hasDuplicateSubmission } from '../src/lib/duplicate-protection.js';

const sessionToken = jwt.sign(
  { responseId: 'resp-1', surveyId: survey.id, scope: 'response-session' },
  process.env.JWT_SECRET as string,
);

const baseResponse = {
  id: 'resp-1',
  surveyId: survey.id,
  status: 'draft',
  participantId: null,
  participantEmail: null,
  answers: [],
  metadata: {},
};

const respond = (body: Record<string, unknown>) => request(app)
  .post('/api/surveys/respond')
  .set('x-response-session-token', sessionToken)
  .send({ surveyId: survey.id, responseId: 'resp-1', sessionToken, ...body });


describe('Termination outcome', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.survey.findUnique).mockResolvedValue(survey as never);
    vi.mocked(prisma.surveyResponse.count).mockResolvedValue(0 as never);
    vi.mocked(prisma.surveyResponse.findMany).mockResolvedValue([] as never);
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
  });

  it('stores the rule outcome with the terminated response', async () => {
    const res = await respond({ submissionMode: 'terminated', answers: [{ questionId: 'consent', value: 'no' }] });
    expect(res.status).toBe(200);
    const call = vi.mocked(prisma.surveyResponse.update).mock.calls[0][0] as {
      data: { metadata: { termination: { outcome: string } } };
    };
    expect(call.data.metadata.termination.outcome).toBe('quality');
  });

  it('returns the outcome when a final submit is refused because it must terminate', async () => {
    const res = await respond({ answers: [{ questionId: 'consent', value: 'no' }] });
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ code: 'SURVEY_TERMINATED', outcome: 'quality' });
  });

  it('exposes why a public form is closed (manual close vs response quota)', async () => {
    const closed = { ...survey, settings: { access: { isClosed: true } } };
    vi.mocked(prisma.survey.findUnique).mockResolvedValue(closed as never);
    const closedRes = await request(app).get('/api/surveys/public/out-code');
    expect(closedRes.status).toBe(200);
    expect(closedRes.body.publicAccessState).toMatchObject({ isClosed: true, closedReason: 'closed' });

    const limited = { ...survey, settings: { access: { maxSubmissions: 1 } } };
    vi.mocked(prisma.survey.findUnique).mockResolvedValue(limited as never);
    vi.mocked(prisma.surveyResponse.count).mockResolvedValue(1 as never);
    const quotaRes = await request(app).get('/api/surveys/public/out-code');
    expect(quotaRes.body.publicAccessState).toMatchObject({ isClosed: true, closedReason: 'quota' });
  });
});
