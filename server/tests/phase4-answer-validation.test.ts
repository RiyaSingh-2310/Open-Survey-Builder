import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup.js';

const survey = {
  id: 'survey-p4',
  publicCode: 'p4-code',
  isPublished: true,
  userId: 'owner-1',
  teamId: 'team-1',
  name: 'Phase 4 survey',
  description: '',
  settings: {},
  notifications: { recipients: ['owner@example.invalid'] },
  automationRules: [{ id: 'r1', webhookUrl: 'https://hooks.example.invalid/x' }],
  retention: { days: 30 },
  questions: [
    {
      id: 'route', type: 'multipleChoice', text: 'Route', isRequired: true,
      options: [{ id: 'skip', text: 'Skip' }, { id: 'stay', text: 'Stay' }],
      logic: {
        enabled: true, match: 'all',
        conditions: [{ id: 'c1', questionId: 'route', operator: 'is', values: ['skip'] }],
        actions: [{ id: 'a1', type: 'jump_to_page', page: 3 }],
      },
    },
    { id: 'pb1', type: 'content', blockType: 'pageBreak', text: '', options: [] },
    { id: 'age', type: 'text', inputType: 'number', text: 'Age', isRequired: true, minValue: 18, maxValue: 99, options: [] },
    { id: 'mail', type: 'text', inputType: 'email', text: 'Mail', isRequired: false, options: [] },
    { id: 'pb2', type: 'content', blockType: 'pageBreak', text: '', options: [] },
    { id: 'end', type: 'text', text: 'End', isRequired: true, options: [] },
  ],
};

const baseResponse = {
  id: 'resp-p4', surveyId: survey.id, status: 'draft',
  participantId: null, participantEmail: null, answers: [], metadata: {},
};

vi.mock('../src/prisma.js', () => ({
  prisma: {
    survey: { findUnique: vi.fn() },
    surveyResponse: {
      create: vi.fn(), findUnique: vi.fn(), findMany: vi.fn(), count: vi.fn(), update: vi.fn(), updateMany: vi.fn(),
    },
    teamMember: { findFirst: vi.fn() },
  },
}));

import { app } from '../src/app.js';
import { prisma } from '../src/prisma.js';
import {
  checkFinalSubmission,
  getAnswerValidationMode,
  isWellFormedAnswerValue,
} from '../src/lib/answer-validation.js';

const A = (questionId: string, value: unknown) => ({ questionId, value });
const token = jwt.sign(
  { responseId: baseResponse.id, surveyId: survey.id, scope: 'response-session' },
  process.env.JWT_SECRET as string,
);

describe('checkFinalSubmission (unit)', () => {
  it('accepts a complete path and keeps its answers in order', () => {
    const check = checkFinalSubmission(survey, [A('route', 'stay'), A('age', '30'), A('end', 'done')]);
    expect(check.ok).toBe(true);
    expect(check.answers.map((entry) => entry.questionId)).toEqual(['route', 'age', 'end']);
  });

  it('rejects a missing required answer with 422 and the offending question', () => {
    const check = checkFinalSubmission(survey, [A('route', 'stay'), A('end', 'done')]);
    expect(check).toMatchObject({ ok: false, status: 422, code: 'VALIDATION_FAILED' });
    expect(check.issues).toEqual([{ questionId: 'age', message: 'This field is required.' }]);
  });

  it('treats whitespace as unanswered', () => {
    expect(checkFinalSubmission(survey, [A('route', 'stay'), A('age', '  '), A('end', 'x')]).ok).toBe(false);
  });

  it('does not require questions on pages skipped by branching, and drops their stale answers', () => {
    const check = checkFinalSubmission(survey, [A('route', 'skip'), A('age', '7'), A('end', 'done')]);
    expect(check.ok).toBe(true);
    expect(check.answers.map((entry) => entry.questionId)).toEqual(['route', 'end']);
    expect(check.dropped.inactive).toBe(1);
  });

  it('requires the target page when branching skips to it', () => {
    expect(checkFinalSubmission(survey, [A('route', 'skip')]).ok).toBe(false);
  });

  it('drops answers for unknown ids and for page-break blocks', () => {
    const check = checkFinalSubmission(survey, [
      A('route', 'stay'), A('age', '30'), A('end', 'x'), A('nope', 'x'), A('pb1', 'x'),
    ]);
    expect(check.ok).toBe(true);
    expect(check.answers.map((entry) => entry.questionId)).toEqual(['route', 'age', 'end']);
    expect(check.dropped.unknown).toBe(1);
    expect(check.dropped.inactive).toBe(1);
  });

  it('collapses duplicate entries, the last one wins', () => {
    const check = checkFinalSubmission(survey, [A('route', 'stay'), A('age', '5'), A('age', '30'), A('end', 'x')]);
    expect(check.ok).toBe(true);
    expect(check.answers.find((entry) => entry.questionId === 'age')?.value).toBe('30');
    expect(check.dropped.duplicate).toBe(1);
  });

  it('validates number range and email format', () => {
    expect(checkFinalSubmission(survey, [A('route', 'stay'), A('age', '17'), A('end', 'x')]).issues[0].message)
      .toBe('Enter a number between 18 and 99.');
    expect(checkFinalSubmission(survey, [A('route', 'stay'), A('age', 'abc'), A('end', 'x')]).ok).toBe(false);
    expect(checkFinalSubmission(survey, [A('route', 'stay'), A('age', 30), A('mail', 'bad'), A('end', 'x')]).ok).toBe(false);
    expect(checkFinalSubmission(survey, [A('route', 'stay'), A('age', 30), A('mail', 'a@b.co'), A('end', 'x')]).ok).toBe(true);
  });

  it.each([
    ['a string', 'text'],
    ['an object', { a: 1 }],
    ['a number', 5],
  ])('rejects answers that are %s instead of a list', (_label, value) => {
    expect(checkFinalSubmission(survey, value)).toMatchObject({ ok: false, status: 400, code: 'INVALID_ANSWERS' });
  });

  it('rejects entries without a question id and values of unknown shape', () => {
    expect(checkFinalSubmission(survey, [{ value: 'x' }]).status).toBe(400);
    expect(checkFinalSubmission(survey, [A('', 'x')]).status).toBe(400);
    expect(checkFinalSubmission(survey, [null]).status).toBe(400);
    expect(checkFinalSubmission(survey, [A('route', { evil: true })]).status).toBe(400);
    expect(checkFinalSubmission(survey, [A('route', [1, 2])]).status).toBe(400);
  });

  it('rejects oversized submissions', () => {
    expect(checkFinalSubmission(survey, Array.from({ length: 5001 }, (_, i) => A(`q${i}`, 'x'))).status).toBe(400);
    expect(checkFinalSubmission(survey, [A('end', 'x'.repeat(200_001))]).status).toBe(400);
  });

  it('accepts structured answer values the respondent app produces', () => {
    expect(isWellFormedAnswerValue({ kind: 'ranking', orderedOptionIds: ['a'] })).toBe(true);
    expect(isWellFormedAnswerValue({ kind: 'matrix', selections: { r1: 'c1' } })).toBe(true);
    expect(isWellFormedAnswerValue({ kind: 'signature', dataUrl: 'data:image/png;base64,AA==' })).toBe(true);
    expect(isWellFormedAnswerValue({ kind: 'matrix', selections: { r1: 5 } })).toBe(false);
    expect(isWellFormedAnswerValue({ kind: 'weird' })).toBe(false);
  });

  it('never throws on survey objects without questions', () => {
    expect(checkFinalSubmission({}, []).ok).toBe(true);
    expect(checkFinalSubmission({ questions: 'not-an-array' }, [A('x', 'y')]).ok).toBe(true);
  });

  it('reads the rollout flag', () => {
    expect(getAnswerValidationMode({} as NodeJS.ProcessEnv)).toBe('enforce');
    expect(getAnswerValidationMode({ SERVER_ANSWER_VALIDATION: 'monitor' } as unknown as NodeJS.ProcessEnv)).toBe('monitor');
    expect(getAnswerValidationMode({ SERVER_ANSWER_VALIDATION: 'OFF' } as unknown as NodeJS.ProcessEnv)).toBe('off');
    expect(getAnswerValidationMode({ SERVER_ANSWER_VALIDATION: 'whatever' } as unknown as NodeJS.ProcessEnv)).toBe('enforce');
  });
});

describe('POST /api/surveys/respond (server-side validation)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.survey.findUnique).mockResolvedValue(survey as never);
    vi.mocked(prisma.surveyResponse.count).mockResolvedValue(0 as never);
    vi.mocked(prisma.surveyResponse.findMany).mockResolvedValue([] as never);
    vi.mocked(prisma.surveyResponse.findUnique).mockResolvedValue(baseResponse as never);
    vi.mocked(prisma.surveyResponse.update).mockImplementation((async ({ data }: { data: Record<string, unknown> }) => ({
      ...baseResponse, ...data,
    })) as never);
    vi.mocked(prisma.surveyResponse.updateMany).mockImplementation((async ({ data }: { data: Record<string, unknown> }) => {
      const saved = await prisma.surveyResponse.update({ where: { id: baseResponse.id }, data } as never);
      vi.mocked(prisma.surveyResponse.findUnique).mockResolvedValue(saved as never);
      return { count: 1 };
    }) as never);
    vi.mocked(prisma.surveyResponse.create).mockImplementation((async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'created', ...data,
    })) as never);
  });

  afterEach(() => {
    delete process.env.SERVER_ANSWER_VALIDATION;
  });

  const post = (body: Record<string, unknown>) => request(app)
    .post('/api/surveys/respond')
    .set('x-response-session-token', token)
    .send({ surveyId: survey.id, responseId: baseResponse.id, sessionToken: token, ...body });

  it('stores a valid submission with cleaned answers', async () => {
    const res = await post({ answers: [A('route', 'skip'), A('age', '3'), A('end', 'ok'), A('ghost', 'x')] });
    expect(res.status).toBe(201);
    const data = vi.mocked(prisma.surveyResponse.update).mock.calls[0][0].data as { answers: unknown; status: string };
    expect(data.status).toBe('submitted');
    expect(data.answers).toEqual([A('route', 'skip'), A('end', 'ok')]);
  });

  it('rejects a missing required answer with 422 and never writes', async () => {
    const res = await post({ answers: [A('route', 'stay'), A('end', 'ok')] });
    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({ code: 'VALIDATION_FAILED', issues: [{ questionId: 'age' }] });
    expect(prisma.surveyResponse.update).not.toHaveBeenCalled();
    expect(prisma.surveyResponse.create).not.toHaveBeenCalled();
  });

  it('rejects malformed answers with 400', async () => {
    const res = await post({ answers: 'garbage' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_ANSWERS');
    expect(prisma.surveyResponse.update).not.toHaveBeenCalled();
  });

  it('validates new (session-less) submissions too', async () => {
    const res = await request(app).post('/api/surveys/respond').send({
      surveyId: survey.id, answers: [A('route', 'stay')],
    });
    expect(res.status).toBe(422);
    expect(prisma.surveyResponse.create).not.toHaveBeenCalled();
  });

  it('does not validate partial saves', async () => {
    vi.mocked(prisma.survey.findUnique).mockResolvedValue({
      ...survey, settings: { behavior: { capturePartialSubmissions: true } },
    } as never);
    const res = await post({ submissionMode: 'partial', answers: [A('route', 'stay')] });
    expect(res.status).toBe(200);
    const data = vi.mocked(prisma.surveyResponse.update).mock.calls[0][0].data as { status: string };
    expect(data.status).toBe('partial');
  });

  it.each([
    ['numeric surveyId', { surveyId: 42 }],
    ['object surveyId', { surveyId: { id: 'x' } }],
    ['object responseId', { responseId: { id: 'x' } }],
    ['array responseId', { responseId: ['x'] }],
  ])('answers 400 (not 500) for a %s', async (_label, override) => {
    const res = await post({ answers: [], ...override });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_REQUEST');
  });

  it('still reports 404 for an unknown survey and keeps already-submitted protection', async () => {
    vi.mocked(prisma.survey.findUnique).mockResolvedValueOnce(null as never);
    expect((await post({ answers: [] })).status).toBe(404);

    vi.mocked(prisma.surveyResponse.findUnique).mockResolvedValueOnce({ ...baseResponse, status: 'submitted' } as never);
    const again = await post({ answers: [A('route', 'stay'), A('age', '30'), A('end', 'ok')] });
    expect(again.status).toBe(400);
    expect(again.body.message).toMatch(/already been submitted/);
  });

  it('keeps blocking a terminated respondent from a normal submission', async () => {
    const terminating = {
      ...survey,
      questions: [{
        id: 'consent', type: 'multipleChoice', text: 'c', isRequired: true,
        options: [{ id: 'no', text: 'No' }],
        logic: {
          enabled: true, match: 'all',
          conditions: [{ id: 'c1', questionId: 'consent', operator: 'is', values: ['no'] }],
          actions: [{ id: 'a1', type: 'terminate_survey' }],
        },
      }],
    };
    vi.mocked(prisma.survey.findUnique).mockResolvedValue(terminating as never);
    const res = await post({ answers: [A('consent', 'no')] });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('SURVEY_TERMINATED');
  });

  it('can be switched to monitor mode (stores as sent, nothing rejected)', async () => {
    process.env.SERVER_ANSWER_VALIDATION = 'monitor';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const res = await post({ answers: [A('route', 'stay'), A('end', 'ok'), A('ghost', 'x')] });
    expect(res.status).toBe(201);
    const data = vi.mocked(prisma.surveyResponse.update).mock.calls[0][0].data as { answers: unknown };
    expect(data.answers).toEqual([A('route', 'stay'), A('end', 'ok'), A('ghost', 'x')]);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('can be switched off (previous behaviour)', async () => {
    process.env.SERVER_ANSWER_VALIDATION = 'off';
    const res = await post({ answers: [A('route', 'stay')] });
    expect(res.status).toBe(201);
  });
});

describe('public survey payload and token handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.survey.findUnique).mockResolvedValue(survey as never);
    vi.mocked(prisma.surveyResponse.count).mockResolvedValue(0 as never);
  });

  it('does not expose owner-only configuration to respondents', async () => {
    const res = await request(app).get(`/api/surveys/public/${survey.publicCode}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(survey.id);
    expect(res.body.questions).toHaveLength(survey.questions.length);
    ['userId', 'teamId', 'notifications', 'automationRules', 'retention'].forEach((field) => {
      expect(res.body).not.toHaveProperty(field);
    });
    expect(JSON.stringify(res.body)).not.toContain('owner@example.invalid');
    expect(JSON.stringify(res.body)).not.toContain('hooks.example.invalid');
  });

  it('rejects a non-user JWT (response-session token) as a bearer token with 401', async () => {
    const res = await request(app).get('/api/auth/profile').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('rejects a JWT without a userId on owner endpoints', async () => {
    const res = await request(app).get('/api/surveys').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('does not treat a response-session token as a signed-in user on optional-auth routes', async () => {
    const res = await request(app)
      .get(`/api/surveys/response-session/${baseResponse.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).not.toBe(500);
  });
});

describe('legacy and sparse surveys keep working (compatibility)', () => {
  it('accepts anything well formed for a survey without logic or required questions', () => {
    const legacy = { questions: [{ id: 'a', type: 'text', text: 'A' }, { id: 'b', type: 'multipleChoice', text: 'B', options: [{ id: 'x', text: 'X' }] }] };
    expect(checkFinalSubmission(legacy, []).ok).toBe(true);
    expect(checkFinalSubmission(legacy, [A('a', 'hi'), A('b', 'x')]).answers).toHaveLength(2);
  });

  it('honours the legacy conditionalLogic visibility of old surveys', () => {
    const legacy = {
      questions: [
        { id: 'gate', type: 'multipleChoice', text: 'Gate', isRequired: true, options: [{ id: 'yes', text: 'Yes' }, { id: 'no', text: 'No' }] },
        { id: 'detail', type: 'text', text: 'Detail', isRequired: true, conditionalLogic: { dependsOn: 'gate', operator: 'equals', value: 'yes' } },
      ],
    };
    expect(checkFinalSubmission(legacy, [A('gate', 'no')]).ok).toBe(true);
    expect(checkFinalSubmission(legacy, [A('gate', 'no'), A('detail', 'stale')]).answers).toEqual([A('gate', 'no')]);
    expect(checkFinalSubmission(legacy, [A('gate', 'yes')]).ok).toBe(false);
    expect(checkFinalSubmission(legacy, [A('gate', 'yes'), A('detail', 'because')]).ok).toBe(true);
  });

  it('keeps hidden / calculated system field answers and tolerates unknown question types', () => {
    const legacy = {
      questions: [
        { id: 'utm', type: 'hiddenField', text: 'utm' },
        { id: 'calc', type: 'calculatedField', text: 'calc' },
        { id: 'weird', type: 'someFutureType', text: 'W', isRequired: false },
      ],
    };
    const check = checkFinalSubmission(legacy, [A('utm', 'newsletter'), A('calc', 12), A('weird', 'x')]);
    expect(check.ok).toBe(true);
    expect(check.answers.map((entry) => entry.questionId)).toEqual(['utm', 'calc', 'weird']);
  });

  it('validates matrix rows, ranking completeness and the NPS follow-up', () => {
    const rich = {
      questions: [
        { id: 'm', type: 'matrix', text: 'M', isRequired: true, options: [{ id: 'r1', text: 'R1' }, { id: 'r2', text: 'R2' }], matrixColumns: [{ id: 'c1', text: 'C1' }] },
        { id: 'r', type: 'ranking', text: 'R', isRequired: true, options: [{ id: 'o1', text: 'O1' }, { id: 'o2', text: 'O2' }] },
        { id: 'n', type: 'nps', text: 'N', isRequired: true, options: [], npsFollowUp: { enabled: true, required: true } },
      ],
    };
    const ok = [
      A('m', { kind: 'matrix', selections: { r1: 'c1', r2: 'c1' } }),
      A('r', { kind: 'ranking', orderedOptionIds: ['o1', 'o2'] }),
      A('n', '9'), A('n::followup', 'because'),
    ];
    expect(checkFinalSubmission(rich, ok).ok).toBe(true);
    expect(checkFinalSubmission(rich, [A('m', { kind: 'matrix', selections: { r1: 'c1' } }), ...ok.slice(1)]).issues[0].message).toBe('Please answer each row.');
    expect(checkFinalSubmission(rich, [ok[0], A('r', { kind: 'ranking', orderedOptionIds: ['o1'] }), ...ok.slice(2)]).issues[0].message).toBe('Please complete the ranking.');
    expect(checkFinalSubmission(rich, ok.slice(0, 3)).issues[0].message).toBe('Please tell us why you chose this score.');
    expect(checkFinalSubmission(rich, [...ok.slice(0, 2), A('n', '11')]).issues[0].message).toBe('Please choose a score from 0 to 10.');
  });
});
