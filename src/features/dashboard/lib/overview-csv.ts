import { escapeCsvField } from '@/features/survey-editor/lib/CSVExporter';
import type { DashboardAnalytics } from '../hooks/useDashboardAnalytics';

const row = (...cells: Array<string | number | null | undefined>) => cells.map(escapeCsvField).join(',');

/** Flat CSV of the dashboard KPIs, the daily series and the per-survey totals, in one UTF-8 file with a BOM. */
export const buildOverviewCsv = (analytics: DashboardAnalytics, surveyNames: Map<string, string>): string => {
  const { totals } = analytics;
  const lines: string[] = [
    row('Section', 'Metric', 'Value'),
    row('Summary', 'Surveys', totals.surveys),
    row('Summary', 'Published surveys', totals.published),
    row('Summary', 'Draft surveys', totals.drafts),
    row('Summary', 'Completed responses', totals.responses),
    row('Summary', 'Partial responses', totals.partial),
    row('Summary', 'Terminated responses', totals.terminated),
    row('Summary', 'Responses last 7 days', totals.responsesLast7Days),
    row('Summary', 'Responses previous 7 days', totals.responsesPrevious7Days),
    row('Summary', 'Responses last 30 days', totals.responsesLast30Days),
    row('Summary', 'Completion rate (%)', totals.completionRate),
    row('Summary', 'Form views', totals.views),
    row('Summary', 'Form starts', totals.starts),
    '',
    row('Responses per day', 'Date', 'Completed responses'),
    ...analytics.responsesPerDay.map((entry) => row('Responses per day', entry.day, entry.count)),
    '',
    row('Survey', 'Survey name', 'Completed responses'),
    ...Object.entries(analytics.responseCounts)
      .sort(([, left], [, right]) => right - left)
      .map(([id, count]) => row('Survey', surveyNames.get(id) ?? id, count)),
  ];
  return `\uFEFF${lines.join('\r\n')}\r\n`;
};
