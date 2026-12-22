import type { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../prisma.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const WINDOW_DAYS = 30;
const MAX_WINDOW_ROWS = 200_000;
const TOP_SURVEYS = 5;
const RECENT_RESPONSES = 8;
const RECENT_SURVEYS = 5;

const logAnalyticsError = (error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown error';
  console.error(`[dashboard.analytics] ${message}`);
};

/** `Date#getTimezoneOffset()` of the browser (minutes, UTC minus local), clamped to real-world values. */
const parseTimezoneOffset = (raw: unknown): number => {
  const value = Number.parseInt(String(raw ?? '0'), 10);
  if (!Number.isFinite(value)) return 0;
  return Math.max(-840, Math.min(840, value));
};

const percentChange = (current: number, previous: number): number | null => {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
};

/**
 * Dashboard KPIs for the signed-in user: everything is computed from the surveys they own or reach through a
 * team, straight from the database (responses, insight events), never from cached or sample numbers.
 */
export const getDashboardAnalytics = async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const tzOffset = parseTimezoneOffset(req.query.tzOffset);
  const shiftMs = -tzOffset * 60_000;
  const dayKey = (date: Date) => new Date(date.getTime() + shiftMs).toISOString().slice(0, 10);

  try {
    const surveys = await prisma.survey.findMany({
      where: {
        OR: [{ userId }, { team: { members: { some: { userId } } } }],
      },
      select: { id: true, name: true, isPublished: true, createdAt: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    });

    const now = new Date();
    const todayKey = dayKey(now);
    const keys: string[] = [];
    for (let offset = WINDOW_DAYS - 1; offset >= 0; offset -= 1) {
      keys.push(dayKey(new Date(now.getTime() - offset * DAY_MS)));
    }
    const perDay = new Map<string, number>(keys.map((key) => [key, 0]));

    const emptyPayload = {
      generatedAt: now.toISOString(),
      totals: {
        surveys: surveys.length,
        published: surveys.filter((survey) => survey.isPublished).length,
        drafts: surveys.filter((survey) => !survey.isPublished).length,
        responses: 0,
        partial: 0,
        terminated: 0,
        responsesLast7Days: 0,
        responsesPrevious7Days: 0,
        responsesLast30Days: 0,
        responsesChangePercent: null as number | null,
        averagePerPublishedSurvey: 0,
        views: 0,
        starts: 0,
        completionRate: null as number | null,
      },
      responsesPerDay: keys.map((day) => ({ day, count: 0 })),
      statusBreakdown: [] as Array<{ status: string; count: number }>,
      responseCounts: {} as Record<string, number>,
      topSurveys: [] as unknown[],
      recentResponses: [] as unknown[],
      recentSurveys: surveys.slice(0, RECENT_SURVEYS).map((survey) => ({
        id: survey.id,
        name: survey.name,
        isPublished: survey.isPublished,
        updatedAt: survey.updatedAt,
      })),
    };

    if (surveys.length === 0) {
      return res.json(emptyPayload);
    }

    const surveyIds = surveys.map((survey) => survey.id);
    const nameById = new Map(surveys.map((survey) => [survey.id, survey.name]));

    // Start of the oldest day in the window, expressed as a real instant.
    const windowStart = new Date(Date.parse(`${keys[0]}T00:00:00Z`) - shiftMs);
    const sevenDaysAgoKey = keys[keys.length - 7];
    const fourteenDaysAgoKey = keys[keys.length - 14];

    const [grouped, windowRows, recentRows, insightRows] = await Promise.all([
      prisma.surveyResponse.groupBy({
        by: ['surveyId', 'status'],
        where: { surveyId: { in: surveyIds }, deletedAt: null, status: { in: ['submitted', 'partial', 'terminated'] } },
        _count: { _all: true },
        _max: { submittedAt: true },
      }),
      prisma.surveyResponse.findMany({
        where: {
          surveyId: { in: surveyIds },
          deletedAt: null,
          status: 'submitted',
          submittedAt: { gte: windowStart },
        },
        select: { surveyId: true, submittedAt: true },
        take: MAX_WINDOW_ROWS,
      }),
      prisma.surveyResponse.findMany({
        where: { surveyId: { in: surveyIds }, deletedAt: null, status: { in: ['submitted', 'terminated'] } },
        select: { id: true, surveyId: true, status: true, submittedAt: true, participantEmail: true },
        orderBy: { submittedAt: 'desc' },
        take: RECENT_RESPONSES,
      }),
      prisma.$queryRaw<Array<{ eventType: string; sessions: bigint | number }>>(Prisma.sql`
        SELECT eventType, COUNT(DISTINCT sessionId) AS sessions
        FROM SurveyInsightEvent
        WHERE surveyId IN (${Prisma.join(surveyIds)}) AND eventType IN ('form_view', 'form_start')
        GROUP BY eventType
      `),
    ]);

    const statusTotals = new Map<string, number>();
    const perSurvey = new Map<string, { responses: number; lastResponseAt: Date | null }>();
    for (const row of grouped) {
      statusTotals.set(row.status, (statusTotals.get(row.status) ?? 0) + row._count._all);
      if (row.status === 'submitted') {
        perSurvey.set(row.surveyId, { responses: row._count._all, lastResponseAt: row._max.submittedAt });
      }
    }

    const last7BySurvey = new Map<string, number>();
    let last7 = 0;
    let previous7 = 0;
    for (const row of windowRows) {
      const key = dayKey(row.submittedAt);
      if (perDay.has(key)) {
        perDay.set(key, (perDay.get(key) ?? 0) + 1);
      }
      if (key >= sevenDaysAgoKey && key <= todayKey) {
        last7 += 1;
        last7BySurvey.set(row.surveyId, (last7BySurvey.get(row.surveyId) ?? 0) + 1);
      } else if (key >= fourteenDaysAgoKey && key < sevenDaysAgoKey) {
        previous7 += 1;
      }
    }

    const toNumber = (value: bigint | number) => Number(value);
    const views = toNumber(insightRows.find((row) => row.eventType === 'form_view')?.sessions ?? 0);
    const starts = toNumber(insightRows.find((row) => row.eventType === 'form_start')?.sessions ?? 0);
    const submitted = statusTotals.get('submitted') ?? 0;
    const terminated = statusTotals.get('terminated') ?? 0;
    const partial = statusTotals.get('partial') ?? 0;
    const attempts = submitted + partial + terminated;
    const published = surveys.filter((survey) => survey.isPublished).length;
    const last30 = Array.from(perDay.values()).reduce((sum, count) => sum + count, 0);

    const topSurveys = surveys
      .map((survey) => ({
        id: survey.id,
        name: survey.name,
        isPublished: survey.isPublished,
        responses: perSurvey.get(survey.id)?.responses ?? 0,
        responsesLast7Days: last7BySurvey.get(survey.id) ?? 0,
        lastResponseAt: perSurvey.get(survey.id)?.lastResponseAt ?? null,
      }))
      .filter((survey) => survey.responses > 0)
      .sort((left, right) => right.responses - left.responses)
      .slice(0, TOP_SURVEYS);

    res.json({
      generatedAt: now.toISOString(),
      totals: {
        ...emptyPayload.totals,
        responses: submitted,
        partial,
        terminated,
        responsesLast7Days: last7,
        responsesPrevious7Days: previous7,
        responsesLast30Days: last30,
        responsesChangePercent: percentChange(last7, previous7),
        averagePerPublishedSurvey: published > 0 ? Math.round((submitted / published) * 10) / 10 : 0,
        views,
        starts,
        // Of every response attempt recorded (completed, partially saved or screened out), the share that finished.
        completionRate: attempts > 0 ? Math.round((submitted / attempts) * 1000) / 10 : null,
      },
      responsesPerDay: Array.from(perDay.entries()).map(([day, count]) => ({ day, count })),
      statusBreakdown: [
        { status: 'submitted', count: submitted },
        { status: 'partial', count: partial },
        { status: 'terminated', count: terminated },
      ].filter((entry) => entry.count > 0),
      responseCounts: Object.fromEntries(surveys.map((survey) => [survey.id, perSurvey.get(survey.id)?.responses ?? 0])),
      topSurveys,
      recentResponses: recentRows.map((row) => ({
        id: row.id,
        surveyId: row.surveyId,
        surveyName: nameById.get(row.surveyId) ?? 'Survey',
        status: row.status,
        submittedAt: row.submittedAt,
        respondent: row.participantEmail || null,
      })),
      recentSurveys: emptyPayload.recentSurveys,
    });
  } catch (error) {
    logAnalyticsError(error);
    res.status(500).json({ message: 'Error loading dashboard analytics' });
  }
};
