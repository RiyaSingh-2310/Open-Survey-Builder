import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup.js';

/**
 * Phase 3: every server-side consumer of responses must treat a terminated (screened-out) response
 * as "not a completed submission". Prisma is mocked; the controllers, validators and routes are real.
 */

const bearer = `Bearer ${jwt.sign({ userId: 'owner-1' }, process.env.JWT_SECRET as string)}`;

const survey = {
  id: 'survey-p3',
  publicCode: 'p3-code',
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
        actions: [{ id: 'a1', type: 'terminate_survey', title: 'Thanks', message: 'Bye' }],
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

describe('Phase 3 — terminated responses on the server', () => {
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

  describe('notifications / automations', () => {
    it('a terminated response triggers no e-mail notification', async () => {
      const res = await respond({ submissionMode: 'terminated', answers: [{ questionId: 'consent', value: 'no' }] });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('terminated');
      expect(vi.mocked(sendSurveyNotifications)).not.toHaveBeenCalled();
    });

    it('a tampered "final submit" that must terminate is stored as terminated and sends nothing', async () => {
      const res = await respond({ answers: [{ questionId: 'consent', value: 'no' }] });
      expect(res.status).toBe(403);
      expect(res.body.code).toBe('SURVEY_TERMINATED');
      const call = vi.mocked(prisma.surveyResponse.update).mock.calls[0][0] as { data: { status: string } };
      expect(call.data.status).toBe('terminated');
      expect(vi.mocked(sendSurveyNotifications)).not.toHaveBeenCalled();
    });

    it('a normal submission still sends notifications (backward compatible)', async () => {
      const res = await respond({ answers: [{ questionId: 'consent', value: 'yes' }] });
      expect(res.status).toBeLessThan(300);
      expect(res.body.status).toBe('submitted');
      expect(vi.mocked(sendSurveyNotifications)).toHaveBeenCalledTimes(1);
    });
  });

  describe('tampering and duplicates', () => {
    it('cannot claim "terminated" for answers that do not match a rule', async () => {
      const res = await respond({ submissionMode: 'terminated', answers: [{ questionId: 'consent', value: 'yes' }] });
      expect(res.status).toBe(422);
      expect(vi.mocked(prisma.surveyResponse.update)).not.toHaveBeenCalled();
    });

    it('cannot reuse a terminated response to submit again', async () => {
      vi.mocked(prisma.surveyResponse.findUnique).mockResolvedValue({ ...baseResponse, status: 'terminated' } as never);
      const res = await respond({ answers: [{ questionId: 'consent', value: 'yes' }] });
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(vi.mocked(prisma.surveyResponse.update)).not.toHaveBeenCalled();
      expect(vi.mocked(sendSurveyNotifications)).not.toHaveBeenCalled();
    });

    it('answers of a skipped / hidden question cannot make a respondent terminate', async () => {
      const skipSurvey = {
        ...survey,
        questions: [
          {
            id: 'a', type: 'multipleChoice', text: 'A', options: [{ id: 'skip', text: 'skip' }, { id: 'stay', text: 'stay' }],
            logic: { enabled: true, match: 'all', conditions: [{ id: 'c', questionId: 'a', operator: 'is', values: ['skip'] }], actions: [{ id: 'j', type: 'jump_to_page', page: 3 }] },
          },
          { id: 'pb1', type: 'content', blockType: 'pageBreak', text: '', options: [] },
          {
            id: 'b', type: 'multipleChoice', text: 'B', options: [{ id: 'bad', text: 'bad' }],
            logic: { enabled: true, match: 'all', conditions: [{ id: 'c2', questionId: 'b', operator: 'is', values: ['bad'] }], actions: [{ id: 't', type: 'terminate_survey' }] },
          },
          { id: 'pb2', type: 'content', blockType: 'pageBreak', text: '', options: [] },
          { id: 'c', type: 'text', text: 'C', options: [] },
        ],
      };
      vi.mocked(prisma.survey.findUnique).mockResolvedValue(skipSurvey as never);
      const res = await respond({ answers: [{ questionId: 'a', value: 'skip' }, { questionId: 'b', value: 'bad' }] });
      expect(res.body.status).toBe('submitted');
    });

    it('a previously screened-out respondent is not a duplicate of a later attempt', () => {
      const duplicateSurvey = {
        settings: { access: { duplicateProtection: { enabled: true, uniqueFieldRef: 'hidden:lead_id', appliesTo: 'submitted_and_partial' } } },
      };
      const metadata = { hiddenFields: { lead_id: 'lead-9' } };
      const base = { survey: duplicateSurvey, currentResponseId: 'new', answers: [], metadata };
      expect(hasDuplicateSubmission({ ...base, existingResponses: [{ id: 'old', status: 'terminated', answers: [], metadata }] })).toBe(false);
      expect(hasDuplicateSubmission({ ...base, existingResponses: [{ id: 'old', status: 'submitted', answers: [], metadata }] })).toBe(true);
    });
  });

  describe('response lists and counts', () => {
    it('GET /responses returns completed submissions only by default (existing consumers unchanged)', async () => {
      vi.mocked(prisma.surveyResponse.findMany).mockResolvedValue([] as never);
      await request(app).get(`/api/surveys/${survey.id}/responses`).set('Authorization', bearer);
      expect(vi.mocked(prisma.surveyResponse.findMany)).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ status: 'submitted', deletedAt: null }) }),
      );
    });

    it('terminated rows are opt-in via includeTerminated=true', async () => {
      await request(app).get(`/api/surveys/${survey.id}/responses?includeTerminated=true`).set('Authorization', bearer);
      expect(vi.mocked(prisma.surveyResponse.findMany)).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ status: { in: ['submitted', 'terminated'] } }) }),
      );
    });
  });

  describe('deletion (data erasure)', () => {
    it('hard delete removes the participant\'s terminated responses too', async () => {
      vi.mocked(prisma.surveyResponse.deleteMany).mockResolvedValue({ count: 2 } as never);
      const res = await request(app)
        .delete(`/api/surveys/${survey.id}/responses`)
        .set('Authorization', bearer)
        .send({ participantId: 'p-1' });
      expect(res.status).toBe(200);
      expect(vi.mocked(prisma.surveyResponse.deleteMany)).toHaveBeenCalledWith({
        where: { surveyId: survey.id, participantId: 'p-1', status: { in: ['submitted', 'partial', 'terminated'] } },
      });
    });

    it('soft delete covers terminated responses too and never touches drafts', async () => {
      vi.mocked(prisma.surveyResponse.updateMany).mockResolvedValue({ count: 1 } as never);
      await request(app)
        .delete(`/api/surveys/${survey.id}/responses`)
        .set('Authorization', bearer)
        .send({ participantEmail: 'person@example.com', softDelete: true });
      const call = vi.mocked(prisma.surveyResponse.updateMany).mock.calls[0][0] as { where: { status: { in: string[] } } };
      expect(call.where.status.in).toEqual(['submitted', 'partial', 'terminated']);
      expect(call.where.status.in).not.toContain('draft');
    });
  });

  describe('insights (views / starts / submissions / drop-off)', () => {
    const event = (id: string, sessionId: string, eventType: string, createdAt: string, questionId: string | null = null) => ({
      id, sessionId, eventType, questionId, createdAt: new Date(createdAt),
    });

    it('accepts the new form_terminate event and still rejects unknown types', async () => {
      vi.mocked(prisma.surveyInsightEvent.create).mockResolvedValue({ id: 'e' } as never);
      const ok = await request(app)
        .post(`/api/surveys/public/${survey.publicCode}/insights`)
        .send({ sessionId: 's-1', eventType: 'form_terminate', pageIndex: 0 });
      expect(ok.status).toBe(204);
      const bad = await request(app)
        .post(`/api/surveys/public/${survey.publicCode}/insights`)
        .send({ sessionId: 's-1', eventType: 'form_cancelled' });
      expect(bad.status).toBe(400);
    });

    it('a terminated session is neither a submission nor a drop-off and cannot be inferred as completed', async () => {
      vi.mocked(prisma.surveyInsightEvent.findMany).mockResolvedValue([
        // s-1: screened out after reaching q-1
        event('1', 's-1', 'form_view', '2026-04-01T10:00:00Z'),
        event('2', 's-1', 'form_start', '2026-04-01T10:01:00Z'),
        event('3', 's-1', 'question_reached', '2026-04-01T10:02:00Z', 'q-2'),
        event('4', 's-1', 'form_terminate', '2026-04-01T10:03:00Z'),
        // s-2: really abandoned at q-1
        event('5', 's-2', 'form_view', '2026-04-01T10:04:00Z'),
        event('6', 's-2', 'form_start', '2026-04-01T10:05:00Z'),
        event('7', 's-2', 'question_reached', '2026-04-01T10:06:00Z', 'q-1'),
      ] as never);
      // one stored response with status 'submitted' that has no explicit form_submit event
      vi.mocked(prisma.surveyResponse.count).mockResolvedValue(1 as never);

      const res = await request(app).get(`/api/surveys/${survey.id}/insights`).set('Authorization', bearer);

      expect(res.status).toBe(200);
      expect(vi.mocked(prisma.surveyResponse.count)).toHaveBeenCalledWith({
        where: { surveyId: survey.id, deletedAt: null, status: 'submitted' },
      });
      expect(res.body.overview).toMatchObject({ views: 2, starts: 2, submissions: 1, terminated: 1 });
      const dropOff = Object.fromEntries(res.body.questionDropOff.map((row: { questionId: string; dropOffCount: number }) => [row.questionId, row.dropOffCount]));
      // s-1 (terminated) is not a drop-off at q-2; s-2 is inferred as the completed one (only eligible session)
      expect(dropOff['q-2']).toBe(0);
      expect(dropOff['q-1']).toBe(0);
    });

    it('without terminate events behaviour is unchanged', async () => {
      vi.mocked(prisma.surveyInsightEvent.findMany).mockResolvedValue([
        event('1', 's-1', 'form_view', '2026-04-01T10:00:00Z'),
        event('2', 's-1', 'form_start', '2026-04-01T10:01:00Z'),
        event('3', 's-1', 'question_reached', '2026-04-01T10:02:00Z', 'q-1'),
      ] as never);
      vi.mocked(prisma.surveyResponse.count).mockResolvedValue(0 as never);
      const res = await request(app).get(`/api/surveys/${survey.id}/insights`).set('Authorization', bearer);
      expect(res.body.overview.terminated).toBe(0);
      expect(res.body.questionDropOff.find((row: { questionId: string }) => row.questionId === 'q-1').dropOffCount).toBe(1);
    });
  });
});
