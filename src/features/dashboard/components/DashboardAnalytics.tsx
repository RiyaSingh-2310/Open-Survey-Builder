import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Inbox,
  Minus,
  Send,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { downloadFile } from '@/features/survey-editor/lib/export/download';
import { toFileName } from '@/features/survey-editor/lib/export/report-exports';
import { axisProps, chartColor, gridProps, legendProps, lineCursor, statusColor, tooltipProps } from '@/lib/chart-theme';
import { cn } from '@/lib/utils';
import type { DashboardAnalytics as DashboardAnalyticsData } from '../hooks/useDashboardAnalytics';
import { buildOverviewCsv } from '../lib/overview-csv';

const STATUS_META: Record<string, { label: string }> = {
  submitted: { label: 'Completed' },
  partial: { label: 'Partial' },
  terminated: { label: 'Screened out' },
};

const cardClass = 'min-w-0 rounded-xl border border-border/70 bg-card';

const formatNumber = (value: number) => value.toLocaleString();

const formatRelative = (iso: string | null): string => {
  if (!iso) return 'No responses yet';
  const diff = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diff)) return '';
  const minutes = Math.round(diff / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d ago`;
  return new Date(iso).toLocaleDateString();
};

interface KpiProps {
  label: string;
  value: string;
  hint?: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  testId: string;
}

const Kpi: React.FC<KpiProps> = ({ label, value, hint, icon: Icon, testId }) => (
  <div className={cn(cardClass, 'px-5 py-4')} data-testid={testId}>
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
    </div>
    <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
    {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
  </div>
);

const Trend: React.FC<{ percent: number | null; current: number }> = ({ percent, current }) => {
  if (percent === null) {
    return <span>{current > 0 ? 'No earlier week to compare' : 'No responses this week'}</span>;
  }
  const up = percent > 0;
  const flat = percent === 0;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex items-center gap-1">
      <Icon className={cn('h-3.5 w-3.5', flat ? '' : up ? 'text-success' : 'text-negative')} aria-hidden />
      <span className={cn('font-medium', flat ? '' : up ? 'text-success' : 'text-negative')}>
        {up ? '+' : ''}{percent}%
      </span>
      <span>vs previous 7 days</span>
    </span>
  );
};

export const DashboardAnalyticsSkeleton: React.FC = () => (
  <div className="mb-8 space-y-4" data-testid="dashboard-analytics-loading" aria-busy="true">
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
      {[0, 1, 2, 3, 4, 5].map((index) => <Skeleton key={index} className="h-24 rounded-xl" />)}
    </div>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Skeleton className="h-72 rounded-xl" />
      <Skeleton className="h-72 rounded-xl" />
    </div>
  </div>
);

interface DashboardAnalyticsProps {
  analytics: DashboardAnalyticsData;
  surveyNames: Map<string, string>;
}

/** KPI cards, 30-day trend, status mix, top surveys and recent activity for the signed-in user. */
export const DashboardAnalytics: React.FC<DashboardAnalyticsProps> = ({ analytics, surveyNames }) => {
  const { totals, responsesPerDay, statusBreakdown, topSurveys, recentResponses, recentSurveys } = analytics;

  const maxTop = useMemo(() => Math.max(1, ...topSurveys.map((survey) => survey.responses)), [topSurveys]);
  const hasTrend = responsesPerDay.some((entry) => entry.count > 0);
  const statusData = statusBreakdown.map((entry) => ({
    name: STATUS_META[entry.status]?.label ?? entry.status,
    value: entry.count,
    color: statusColor(entry.status),
  }));
  const statusSummary = statusData.map((entry) => `${entry.value} ${entry.name.toLowerCase()}`).join(', ');

  const handleExport = () => {
    downloadFile(buildOverviewCsv(analytics, surveyNames), toFileName('dashboard', 'overview', 'csv'), 'text/csv;charset=utf-8');
  };

  return (
    <div className="mb-8 space-y-4" data-testid="dashboard-analytics">
      <div className="grid min-w-0 grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <Kpi
          testId="kpi-surveys"
          label="Surveys"
          value={formatNumber(totals.surveys)}
          hint={`${totals.published} published · ${totals.drafts} draft${totals.drafts === 1 ? '' : 's'}`}
          icon={FileText}
        />
        <Kpi
          testId="kpi-responses"
          label="Total responses"
          value={formatNumber(totals.responses)}
          hint={totals.averagePerPublishedSurvey > 0 ? `${totals.averagePerPublishedSurvey} avg per published survey` : 'Completed submissions'}
          icon={Inbox}
        />
        <Kpi
          testId="kpi-last7"
          label="Last 7 days"
          value={formatNumber(totals.responsesLast7Days)}
          hint={<Trend percent={totals.responsesChangePercent} current={totals.responsesLast7Days} />}
          icon={Activity}
        />
        <Kpi
          testId="kpi-30d"
          label="Last 30 days"
          value={formatNumber(totals.responsesLast30Days)}
          hint="Completed responses"
          icon={CheckCircle2}
        />
        <Kpi
          testId="kpi-completion"
          label="Completion rate"
          value={totals.completionRate === null ? '–' : `${totals.completionRate}%`}
          hint={totals.completionRate === null ? 'No responses yet' : `${formatNumber(totals.partial)} partial · ${formatNumber(totals.terminated)} screened out`}
          icon={Send}
        />
        <Kpi
          testId="kpi-views"
          label="Form views"
          value={formatNumber(totals.views)}
          hint={`${formatNumber(totals.starts)} started`}
          icon={Eye}
        />
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className={cn(cardClass, 'min-w-0 px-5 py-5')} aria-label="Responses over the last 30 days" data-testid="chart-trend">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Responses over time</h2>
              <p className="text-xs text-muted-foreground">Completed responses per day, last 30 days</p>
            </div>
            <Button variant="outline" size="sm" className="gap-2" onClick={handleExport} data-testid="dashboard-export-csv">
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </div>
          <div className="mt-4 h-64" role="img" aria-label={`Responses per day. ${totals.responsesLast30Days} in the last 30 days.`}>
            {hasTrend ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={responsesPerDay} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashTrend" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" style={{ stopColor: chartColor.series, stopOpacity: 0.35 }} />
                      <stop offset="100%" style={{ stopColor: chartColor.series, stopOpacity: 0.04 }} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="day" {...axisProps} tickFormatter={(value: string) => value.slice(5)} interval="preserveStartEnd" minTickGap={24} />
                  <YAxis allowDecimals={false} {...axisProps} axisLine={false} />
                  <Tooltip {...tooltipProps} cursor={lineCursor} formatter={(value: number) => [`${value} response${value === 1 ? '' : 's'}`, 'Completed']} labelFormatter={(label: string) => label} />
                  <Area type="monotone" dataKey="count" stroke={chartColor.series} strokeWidth={2} fill="url(#dashTrend)" activeDot={{ r: 4, strokeWidth: 2, stroke: chartColor.surface, fill: chartColor.series }} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No completed responses in the last 30 days.
              </div>
            )}
          </div>
        </section>

        <section className={cn(cardClass, 'min-w-0 px-5 py-5')} aria-label="Response status" data-testid="chart-status">
          <h2 className="text-sm font-semibold">Response status</h2>
          <p className="text-xs text-muted-foreground">All recorded response attempts</p>
          <div className="mt-4 h-64" role="img" aria-label={`Response status: ${statusSummary || 'no responses'}`}>
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2} stroke={chartColor.surface} strokeWidth={2} isAnimationActive={false}>
                    {statusData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                  </Pie>
                  <Tooltip {...tooltipProps} formatter={(value: number, name: string) => [formatNumber(value), name]} />
                  <Legend {...legendProps} verticalAlign="bottom" height={28} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No responses yet.</div>
            )}
          </div>
        </section>
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <section className={cn(cardClass, 'min-w-0 px-5 py-5')} aria-label="Top surveys" data-testid="top-surveys">
          <h2 className="text-sm font-semibold">Top surveys</h2>
          <p className="text-xs text-muted-foreground">By completed responses</p>
          {topSurveys.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">Responses will rank your surveys here.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {topSurveys.map((survey) => (
                <li key={survey.id}>
                  <Link to={`/survey/${survey.id}?tab=answers`} className="group block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <div className="flex min-w-0 items-baseline justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate font-medium group-hover:underline">{survey.name}</span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        {formatNumber(survey.responses)}
                        {survey.responsesLast7Days > 0 ? <span className="ml-2 text-xs text-success">+{formatNumber(survey.responsesLast7Days)} this week</span> : null}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(2, (survey.responses / maxTop) * 100)}%` }} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={cn(cardClass, 'min-w-0 px-5 py-5')} aria-label="Recent activity" data-testid="recent-activity">
          <h2 className="text-sm font-semibold">Recent activity</h2>
          <p className="text-xs text-muted-foreground">Latest responses and edited surveys</p>
          {recentResponses.length === 0 && recentSurveys.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">Activity appears once you create a survey.</p>
          ) : (
            <ul className="mt-4 divide-y divide-border/60">
              {recentResponses.slice(0, 5).map((response) => (
                <li key={response.id} className="flex min-w-0 items-center justify-between gap-3 py-2 text-sm">
                  <Link to={`/survey/${response.surveyId}?tab=answers`} className="min-w-0 hover:underline">
                    <span className="block truncate font-medium">{response.surveyName}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {response.status === 'terminated' ? 'Screened out' : 'New response'}
                      {response.respondent ? ` · ${response.respondent}` : ''}
                    </span>
                  </Link>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatRelative(response.submittedAt)}</span>
                </li>
              ))}
              {recentSurveys.slice(0, 3).map((survey) => (
                <li key={`survey-${survey.id}`} className="flex min-w-0 items-center justify-between gap-3 py-2 text-sm">
                  <Link to={`/survey/${survey.id}`} className="min-w-0 hover:underline">
                    <span className="block truncate font-medium">{survey.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      Survey edited · {survey.isPublished ? 'published' : 'draft'}
                    </span>
                  </Link>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatRelative(survey.updatedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
