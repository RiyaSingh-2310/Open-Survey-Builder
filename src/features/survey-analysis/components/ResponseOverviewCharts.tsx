import React, { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { axisProps, chartColor, gridProps, legendProps, statusColor, tooltipProps } from '@/lib/chart-theme';
import type { SurveyResponse } from '@/types/survey';

import { buildOverviewData } from '../lib/overview-data';

interface ResponseOverviewChartsProps {
  /** Completed responses (drives "responses per day"). */
  completed: SurveyResponse[];
  /** Everything except drafts (drives the status split). */
  allRows: SurveyResponse[];
}

/** Two compact charts above the per-question cards: responses over time and the status mix. */
export const ResponseOverviewCharts: React.FC<ResponseOverviewChartsProps> = ({ completed, allRows }) => {
  const { days, status } = useMemo(() => buildOverviewData(completed, allRows), [completed, allRows]);

  if (days.length === 0 && status.length === 0) return null;

  const statusSummary = status.map((entry) => `${entry.value} ${entry.name.toLowerCase()}`).join(', ');
  const daySummary = days.length > 0
    ? `${days.length} day${days.length === 1 ? '' : 's'} with responses, busiest day ${[...days].sort((a, b) => b.count - a.count)[0].day}.`
    : 'No completed responses yet.';

  return (
    <section
      className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
      data-testid="response-overview-charts"
      aria-label="Response overview charts"
    >
      <div className="rounded-[28px] border border-border/70 bg-background px-5 py-5 shadow-[0_8px_30px_rgba(15,15,15,0.04)]">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Responses per day</p>
        <p className="sr-only">{daySummary}</p>
        <div className="mt-3 h-56" role="img" aria-label={`Responses per day. ${daySummary}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={days} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="day" {...axisProps} tickFormatter={(value: string) => value.slice(5)} interval="preserveStartEnd" />
              <YAxis allowDecimals={false} {...axisProps} axisLine={false} />
              <Tooltip {...tooltipProps} formatter={(value: number) => [`${value} response${value === 1 ? '' : 's'}`, 'Completed']} />
              <Bar dataKey="count" fill={chartColor.primary} radius={[6, 6, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-[28px] border border-border/70 bg-background px-5 py-5 shadow-[0_8px_30px_rgba(15,15,15,0.04)]">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Response status</p>
        <p className="sr-only">{statusSummary}</p>
        <div className="mt-3 h-56" role="img" aria-label={`Response status: ${statusSummary}`}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={status} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={2} stroke={chartColor.surface} strokeWidth={2} isAnimationActive={false}>
                {status.map((entry) => (
                  <Cell key={entry.name} fill={statusColor(entry.name)} />
                ))}
              </Pie>
              <Tooltip {...tooltipProps} formatter={(value: number, name: string) => [`${value}`, name]} />
              <Legend {...legendProps} verticalAlign="bottom" height={28} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
};
