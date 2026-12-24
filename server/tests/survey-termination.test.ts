import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup.js';

const survey = {
  id: 'survey-term',
  publicCode: 'term-1',
  isPublished: true,
  userId: 'owner-1',
  teamId: null,
  name: 'Termination survey',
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
        actions: [{ id: 'a1', type: 'terminate_survey', title: 'Thanks', message: 'Consent is required.' }],
      },
    },
    { id: 'pb', type: 'content', blockType: 'pageBreak', text: '', options: [] },
    { id: 'age', type: 'text', inputType: 'number', text: 'Age', isRequired: true, options: [] },
  ],
};

const baseResponse = {
  id: 'resp-1',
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

import { app } from '../src/app.js';
import { prisma } from '../src/prisma.js';
import { findServerTermination } from '../src/lib/survey-flow.js';

const token = jwt.sign(
  { responseId: baseResponse.id, surveyId: survey.id, scope: 'response-session' },
  process.env.JWT_SECRET as string,
);

const post = (body: Record<string, unknown>) => request(app)
  .post('/api/surveys/respond')
  .set('x-response-session-token', token)
  .send({ surveyId: survey.id, responseId: baseResponse.id, sessionToken: token, ...body });

describe('survey termination (server)', () => {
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

  it('evaluates termination rules for the submitted answers', () => {
    expect(findServerTermination(survey, [{ questionId: 'consent', value: 'no' }])?.title).toBe('Thanks');
    expect(findServerTermination(survey, [{ questionId: 'consent', value: 'yes' }])).toBeNull();
    expect(findServerTermination(survey, [])).toBeNull();
  });

  it('stores a verified termination as status "terminated" and keeps the answers', async () => {
    const res = await post({
      submissionMode: 'terminated',
      answers: [{ questionId: 'consent', value: 'no' }],
      metadata: { userAgent: 'test' },
    });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('terminated');
    expect(vi.mocked(prisma.surveyResponse.update)).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'terminated',
          answers: [{ questionId: 'consent', value: 'no' }],
          metadata: expect.objectContaining({
            userAgent: 'test',
            termination: expect.objectContaining({ questionId: 'consent', message: 'Consent is required.' }),
          }),
        }),
      }),
    );
  });

  it('rejects a terminated submission that no rule supports', async () => {
    const res = await post({
      submissionMode: 'terminated',
      answers: [{ questionId: 'consent', value: 'yes' }],
    });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('NO_TERMINATION_RULE');
    expect(vi.mocked(prisma.surveyResponse.update)).not.toHaveBeenCalled();
  });

  it('never stores a tampered final submit as completed when a termination rule matches', async () => {
    const res = await post({
      answers: [{ questionId: 'consent', value: 'no' }, { questionId: 'age', value: '30' }],
    });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('SURVEY_TERMINATED');
    const call = vi.mocked(prisma.surveyResponse.update).mock.calls[0][0] as { data: { status: string } };
    expect(call.data.status).toBe('terminated');
  });

  it('refuses any further submission for an already terminated response', async () => {
    vi.mocked(prisma.surveyResponse.findUnique).mockResolvedValue({ ...baseResponse, status: 'terminated' } as never);

    const res = await post({
      answers: [{ questionId: 'consent', value: 'yes' }, { questionId: 'age', value: '30' }],
    });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('SURVEY_TERMINATED');
    expect(vi.mocked(prisma.surveyResponse.update)).not.toHaveBeenCalled();
  });

  it('still accepts a normal final submission when no rule matches', async () => {
    const res = await post({
      answers: [{ questionId: 'consent', value: 'yes' }, { questionId: 'age', value: '30' }],
    });

    expect(res.status).toBe(201);
    const call = vi.mocked(prisma.surveyResponse.update).mock.calls[0][0] as { data: { status: string } };
    expect(call.data.status).toBe('submitted');
  });
});
