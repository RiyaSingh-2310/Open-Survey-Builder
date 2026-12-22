import request from 'supertest';
import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup.js';

vi.mock('../src/prisma.js', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
      update: vi.fn(),
    },
    survey: { findMany: vi.fn(), count: vi.fn() },
    surveyResponse: { groupBy: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    $queryRaw: vi.fn(),
  },
}));

import { app } from '../src/app.js';
import { prisma } from '../src/prisma.js';

const token = (userId: string) => `Bearer ${jwt.sign({ userId }, process.env.JWT_SECRET as string)}`;

describe('admin user directory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects anonymous callers and non-admin users', async () => {
    expect((await request(app).get('/api/auth/admin/users')).status).toBe(401);

    vi.mocked(prisma.user.findUnique).mockResolvedValue({ role: 'user', status: 'approved' } as never);
    const res = await request(app).get('/api/auth/admin/users').set('Authorization', token('u1'));
    expect(res.status).toBe(403);
    expect(vi.mocked(prisma.user.findMany)).not.toHaveBeenCalled();
  });

  it('lists every user with emails but never password hashes or 2FA secrets', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ role: 'admin', status: 'approved' } as never);
    vi.mocked(prisma.user.findMany).mockResolvedValue([
      {
        id: 'a', email: 'a@example.com', name: 'A', role: 'admin', status: 'approved', twoFactorEnabled: false,
        createdAt: new Date('2026-01-01'), updatedAt: new Date('2026-01-02'), _count: { surveys: 3 },
      },
    ] as never);
    vi.mocked(prisma.user.count).mockResolvedValue(1 as never);
    vi.mocked(prisma.survey.count).mockResolvedValueOnce(5 as never).mockResolvedValueOnce(2 as never);
    vi.mocked(prisma.surveyResponse.count).mockResolvedValue(40 as never);
    vi.mocked(prisma.user.groupBy)
      .mockResolvedValueOnce([{ status: 'approved', _count: { _all: 1 } }] as never)
      .mockResolvedValueOnce([{ role: 'admin', _count: { _all: 1 } }] as never);

    const res = await request(app).get('/api/auth/admin/users?search=a@&status=approved&pageSize=500').set('Authorization', token('a'));
    expect(res.status).toBe(200);
    expect(res.body.users[0]).toMatchObject({ email: 'a@example.com', surveyCount: 3 });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|twoFactorSecret|twoFactorBackup|twoFactorTemp/);
    expect(res.body.counts).toMatchObject({ total: 1, approved: 1, admins: 1, pending: 0 });
    expect(res.body.system).toEqual({ surveys: 5, publishedSurveys: 2, responses: 40 });

    const args = vi.mocked(prisma.user.findMany).mock.calls[0][0] as { take: number; select: Record<string, unknown>; where: Record<string, unknown> };
    expect(args.take).toBe(100); // page size is capped
    expect(args.select).not.toHaveProperty('passwordHash');
    expect(args.where).toMatchObject({ status: 'approved' });
  });

  it('does not let an admin revoke their own access and reports unknown users', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ role: 'admin', status: 'approved' } as never);
    const self = await request(app).put('/api/auth/admin/profiles/a').set('Authorization', token('a')).send({ status: 'rejected' });
    expect(self.status).toBe(400);
    expect(vi.mocked(prisma.user.update)).not.toHaveBeenCalled();

    vi.mocked(prisma.user.findUnique)
      .mockResolvedValueOnce({ role: 'admin', status: 'approved' } as never)
      .mockResolvedValueOnce(null as never);
    const missing = await request(app).put('/api/auth/admin/profiles/ghost').set('Authorization', token('a')).send({ status: 'approved' });
    expect(missing.status).toBe(404);
  });
});

describe('dashboard analytics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('requires authentication', async () => {
    expect((await request(app).get('/api/surveys/analytics/overview')).status).toBe(401);
  });

  it('returns zeroed, zero-filled data for a user without surveys', async () => {
    vi.mocked(prisma.survey.findMany).mockResolvedValue([] as never);
    const res = await request(app).get('/api/surveys/analytics/overview').set('Authorization', token('u1'));
    expect(res.status).toBe(200);
    expect(res.body.totals).toMatchObject({ surveys: 0, responses: 0 });
    expect(res.body.responsesPerDay).toHaveLength(30);
  });

  it('aggregates counts, daily series and top surveys from the database rows', async () => {
    const now = new Date();
    vi.mocked(prisma.survey.findMany).mockResolvedValue([
      { id: 's1', name: 'One', isPublished: true, createdAt: now, updatedAt: now },
      { id: 's2', name: 'Two', isPublished: false, createdAt: now, updatedAt: now },
    ] as never);
    vi.mocked(prisma.surveyResponse.groupBy).mockResolvedValue([
      { surveyId: 's1', status: 'submitted', _count: { _all: 6 }, _max: { submittedAt: now } },
      { surveyId: 's1', status: 'terminated', _count: { _all: 2 }, _max: { submittedAt: now } },
      { surveyId: 's2', status: 'submitted', _count: { _all: 2 }, _max: { submittedAt: now } },
    ] as never);
    vi.mocked(prisma.surveyResponse.findMany)
      .mockResolvedValueOnce([
        { surveyId: 's1', submittedAt: now },
        { surveyId: 's1', submittedAt: now },
        { surveyId: 's2', submittedAt: new Date(now.getTime() - 20 * 86_400_000) },
      ] as never)
      .mockResolvedValueOnce([{ id: 'r1', surveyId: 's1', status: 'submitted', submittedAt: now, participantEmail: null }] as never);
    vi.mocked(prisma.$queryRaw).mockResolvedValue([
      { eventType: 'form_view', sessions: BigInt(20) },
      { eventType: 'form_start', sessions: BigInt(10) },
    ] as never);

    const res = await request(app).get('/api/surveys/analytics/overview?tzOffset=0').set('Authorization', token('u1'));
    expect(res.status).toBe(200);
    expect(res.body.totals).toMatchObject({
      surveys: 2, published: 1, drafts: 1, responses: 8, terminated: 2,
      responsesLast7Days: 2, responsesLast30Days: 3, views: 20, starts: 10, completionRate: 80,
    });
    expect(res.body.topSurveys[0]).toMatchObject({ id: 's1', responses: 6, responsesLast7Days: 2 });
    expect(res.body.responsesPerDay.at(-1).count).toBe(2);
    expect(res.body.recentResponses[0].surveyName).toBe('One');
  });
});
