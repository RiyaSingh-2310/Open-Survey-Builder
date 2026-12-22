import request from 'supertest';
import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup.js';

vi.mock('../src/prisma.js', () => ({
  prisma: {
    survey: {
      findUnique: vi.fn(),
    },
    surveyResponse: {
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    teamMember: {
      findFirst: vi.fn(),
    },
  },
}));

import { app } from '../src/app.js';
import { prisma } from '../src/prisma.js';

const bearer = `Bearer ${jwt.sign({ userId: 'owner-1' }, process.env.JWT_SECRET as string)}`;

describe('response deletion validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects response deletion without a participant filter', async () => {
    const res = await request(app)
      .delete('/api/surveys/survey-1/responses')
      .set('Authorization', bearer)
      .send({});

    expect(res.status).toBe(400);
    expect(vi.mocked(prisma.survey.findUnique)).not.toHaveBeenCalled();
    expect(vi.mocked(prisma.surveyResponse.deleteMany)).not.toHaveBeenCalled();
    expect(vi.mocked(prisma.surveyResponse.updateMany)).not.toHaveBeenCalled();
  });

  it('rejects response deletion with an invalid participant email', async () => {
    const res = await request(app)
      .delete('/api/surveys/survey-1/responses')
      .set('Authorization', bearer)
      .send({
        participantEmail: 'not-an-email',
      });

    expect(res.status).toBe(400);
    expect(vi.mocked(prisma.survey.findUnique)).not.toHaveBeenCalled();
    expect(vi.mocked(prisma.surveyResponse.deleteMany)).not.toHaveBeenCalled();
    expect(vi.mocked(prisma.surveyResponse.updateMany)).not.toHaveBeenCalled();
  });

  it('rejects bulk deletion with an empty list or more than 1000 ids', async () => {
    const empty = await request(app)
      .delete('/api/surveys/survey-1/responses')
      .set('Authorization', bearer)
      .send({ responseIds: [] });
    expect(empty.status).toBe(400);

    const tooMany = await request(app)
      .delete('/api/surveys/survey-1/responses')
      .set('Authorization', bearer)
      .send({ responseIds: Array.from({ length: 1001 }, (_unused, index) => `r-${index}`) });
    expect(tooMany.status).toBe(400);
    expect(vi.mocked(prisma.surveyResponse.deleteMany)).not.toHaveBeenCalled();
  });

  it('bulk-deletes by id, scoped to the survey in the URL, de-duplicating ids and including partial responses', async () => {
    vi.mocked(prisma.survey.findUnique).mockResolvedValue({ id: 'survey-1', userId: 'owner-1', teamId: null } as never);
    vi.mocked(prisma.surveyResponse.deleteMany).mockResolvedValue({ count: 2 } as never);

    const res = await request(app)
      .delete('/api/surveys/survey-1/responses')
      .set('Authorization', bearer)
      .send({ responseIds: ['a', 'b', 'a'] });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 2 });
    expect(vi.mocked(prisma.surveyResponse.deleteMany)).toHaveBeenCalledWith({
      where: {
        surveyId: 'survey-1',
        status: { in: ['submitted', 'partial', 'terminated'] },
        id: { in: ['a', 'b'] },
      },
    });
  });

  it('soft-deletes (hides) selected responses when asked to', async () => {
    vi.mocked(prisma.survey.findUnique).mockResolvedValue({ id: 'survey-1', userId: 'owner-1', teamId: null } as never);
    vi.mocked(prisma.surveyResponse.updateMany).mockResolvedValue({ count: 1 } as never);

    const res = await request(app)
      .delete('/api/surveys/survey-1/responses')
      .set('Authorization', bearer)
      .send({ responseIds: ['a'], softDelete: true });

    expect(res.status).toBe(200);
    expect(vi.mocked(prisma.surveyResponse.updateMany)).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ surveyId: 'survey-1', id: { in: ['a'] } }),
      data: { deletedAt: expect.any(Date) },
    }));
    expect(vi.mocked(prisma.surveyResponse.deleteMany)).not.toHaveBeenCalled();
  });

  it("refuses bulk deletion on someone else's survey", async () => {
    vi.mocked(prisma.survey.findUnique).mockResolvedValue({ id: 'survey-1', userId: 'someone-else', teamId: null } as never);

    const res = await request(app)
      .delete('/api/surveys/survey-1/responses')
      .set('Authorization', bearer)
      .send({ responseIds: ['a'] });

    expect(res.status).toBe(403);
    expect(vi.mocked(prisma.surveyResponse.deleteMany)).not.toHaveBeenCalled();
  });
});
