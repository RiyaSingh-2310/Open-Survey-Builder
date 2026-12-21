/* eslint-disable @typescript-eslint/no-explicit-any -- loosely-typed Prisma/Express mocks in tests */
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { hashSync } from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup.js';

const ownerId = 'owner-1';
const otherId = 'other-1';
const ownerBearer = `Bearer ${jwt.sign({ userId: ownerId }, process.env.JWT_SECRET as string)}`;
const otherBearer = `Bearer ${jwt.sign({ userId: otherId }, process.env.JWT_SECRET as string)}`;

const publishedSurvey = {
  id: 'survey-uuid-1',
  publicCode: 'pubCode1',
  isPublished: true,
  userId: ownerId,
  teamId: null,
  name: 'Published',
  description: 'desc',
  questions: [{ id: 'q1', text: 'Secret question?', type: 'text' }],
  settings: {
    access: {
      passwordProtection: {
        enabled: true,
        passwordHash: hashSync('GatePass1', 10),
        password: 'should-not-leak',
      },
    },
  },
  folder: null,
  team: null,
};

vi.mock('../src/prisma.js', () => ({
  prisma: {
    survey: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    teamMember: {
      findFirst: vi.fn(),
    },
  },
}));

import { app } from '../src/app.js';
import { prisma } from '../src/prisma.js';

describe('GET /api/surveys/:id authorization and sanitization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.survey.findUnique).mockResolvedValue(publishedSurvey as never);
    vi.mocked(prisma.teamMember.findFirst).mockResolvedValue(null as never);
  });

  it('rejects unauthenticated access to published surveys by UUID', async () => {
    const res = await request(app).get('/api/surveys/survey-uuid-1');

    expect(res.status).toBe(401);
    expect(vi.mocked(prisma.survey.findUnique)).not.toHaveBeenCalled();
  });

  it('rejects authenticated callers without ownership/team access', async () => {
    const res = await request(app)
      .get('/api/surveys/survey-uuid-1')
      .set('Authorization', otherBearer);

    expect(res.status).toBe(403);
    expect(res.body.questions).toBeUndefined();
  });

  it('returns a sanitized survey to owners without password secrets', async () => {
    const res = await request(app)
      .get('/api/surveys/survey-uuid-1')
      .set('Authorization', ownerBearer);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe('survey-uuid-1');
    expect(res.body.questions).toHaveLength(1);
    expect(res.body.settings.access.passwordProtection.passwordHash).toBeUndefined();
    expect(res.body.settings.access.passwordProtection.password).toBeUndefined();
    expect(res.body.settings.access.passwordProtection.hasPassword).toBe(true);
  });

  it('hashes form passwords on create and omits secrets from the response', async () => {
    vi.mocked(prisma.survey.create).mockImplementation(async ({ data }: any) => ({
      id: 'created-1',
      userId: ownerId,
      teamId: null,
      isPublished: false,
      publicCode: null,
      name: data.name,
      description: data.description ?? '',
      questions: data.questions ?? [],
      settings: data.settings,
    }) as never);

    const res = await request(app)
      .post('/api/surveys')
      .set('Authorization', ownerBearer)
      .send({
        name: 'Protected create',
        settings: {
          access: {
            passwordProtection: {
              enabled: true,
              password: 'CreatePass1',
            },
          },
        },
      });

    expect(res.status).toBe(201);
    expect(res.body.settings.access.passwordProtection.password).toBeUndefined();
    expect(res.body.settings.access.passwordProtection.passwordHash).toBeUndefined();
    expect(res.body.settings.access.passwordProtection.hasPassword).toBe(true);

    const stored = vi.mocked(prisma.survey.create).mock.calls[0]?.[0]?.data?.settings as any;
    expect(stored.access.passwordProtection.password).toBeUndefined();
    expect(String(stored.access.passwordProtection.passwordHash)).toMatch(/^\$2/);
  });
});
