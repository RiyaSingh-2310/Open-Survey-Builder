import { describe, expect, it } from 'vitest';
import { buildOverviewCsv } from '@/features/dashboard/lib/overview-csv';
import type { DashboardAnalytics } from '@/features/dashboard/hooks/useDashboardAnalytics';

const analytics = {
  totals: {
    surveys: 2, published: 1, drafts: 1, responses: 5, partial: 1, terminated: 0,
    responsesLast7Days: 3, responsesPrevious7Days: 1, responsesLast30Days: 5,
    completionRate: 83.3, views: 10, starts: 6,
  },
  responsesPerDay: [{ day: '2026-12-21', count: 2 }, { day: '2026-12-22', count: 3 }],
  responseCounts: { a: 1, b: 4 },
} as unknown as DashboardAnalytics;

describe('buildOverviewCsv', () => {
  it('emits BOM, CRLF, summary, daily series and per-survey rows sorted by count', () => {
    const csv = buildOverviewCsv(analytics, new Map([['a', 'Alpha'], ['b', '=Beta']]));
    expect(csv.startsWith('\uFEFF')).toBe(true);
    const lines = csv.slice(1).split('\r\n');
    expect(lines[0]).toBe('"Section","Metric","Value"');
    expect(csv).toContain('"Summary","Completed responses","5"');
    expect(csv).toContain('"Responses per day","2026-12-22","3"');
    const surveyLines = lines.filter((l) => l.startsWith('"Survey",') && !l.includes('Survey name'));
    expect(surveyLines).toHaveLength(2);
    expect(surveyLines[0]).toContain("'=Beta"); // formula injection neutralised, highest count first
    expect(surveyLines[1]).toContain('Alpha');
  });
});
