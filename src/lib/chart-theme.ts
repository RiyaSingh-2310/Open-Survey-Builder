import { createElement, type CSSProperties } from 'react';

/**
 * One place that maps every chart (dashboard, analytics, per-question results) onto the app's design tokens, so
 * charts follow the same colours, borders and typography as the rest of the UI and switch with light/dark mode.
 * The tokens live in `src/index.css` (`--chart-1..5`, `--chart-success|warning|negative`).
 */
const token = (name: string, alpha?: number) =>
  alpha === undefined ? `hsl(var(--${name}))` : `hsl(var(--${name}) / ${alpha})`;

export const chartColor = {
  primary: token('chart-1'),
  /** Mid-dark grey for line / area series, softer than the near-black primary. */
  series: token('chart-2'),
  success: token('chart-success'),
  warning: token('chart-warning'),
  negative: token('chart-negative'),
  grid: token('border'),
  axis: token('muted-foreground'),
  text: token('foreground'),
  surface: token('card'),
} as const;

/** Categorical series: the monochrome ramp. Slices are separated by a surface-coloured stroke. */
export const CHART_SERIES: readonly string[] = [1, 2, 3, 4, 5].map((index) => token(`chart-${index}`));

export const seriesColor = (index: number): string => CHART_SERIES[index % CHART_SERIES.length];

/** Colours for a response's status; keys are matched case-insensitively. */
const STATUS_COLOR: Record<string, string> = {
  submitted: chartColor.success,
  completed: chartColor.success,
  partial: chartColor.warning,
  terminated: chartColor.negative,
  'screened out': chartColor.negative,
};

export const statusColor = (status: string): string => STATUS_COLOR[status.toLowerCase()] ?? chartColor.axis;

export const CHART_FONT_FAMILY = 'inherit';

export const axisProps = {
  tick: { fontSize: 11, fill: chartColor.axis, fontFamily: CHART_FONT_FAMILY },
  tickLine: false,
  axisLine: { stroke: chartColor.grid },
} as const;

export const gridProps = {
  strokeDasharray: '3 3',
  vertical: false,
  stroke: chartColor.grid,
} as const;

export const tooltipProps = {
  contentStyle: {
    backgroundColor: token('popover'),
    color: token('popover-foreground'),
    border: `1px solid ${token('border')}`,
    borderRadius: 12,
    boxShadow: '0 8px 30px rgba(15, 15, 15, 0.08)',
    fontSize: 12,
    padding: '8px 12px',
  } satisfies CSSProperties,
  labelStyle: { color: chartColor.axis, fontSize: 11, marginBottom: 2 } satisfies CSSProperties,
  itemStyle: { color: token('popover-foreground'), padding: 0 } satisfies CSSProperties,
  cursor: { fill: token('muted', 0.6), stroke: 'none' },
  wrapperStyle: { outline: 'none', zIndex: 20 } satisfies CSSProperties,
} as const;

export const legendProps = {
  iconType: 'circle' as const,
  iconSize: 8,
  // Keep the label in the muted text colour; the swatch carries the series colour (light greys are unreadable as text).
  formatter: (value: string) => createElement('span', { style: { color: chartColor.axis } }, value),
  wrapperStyle: { fontSize: 12, color: chartColor.axis } satisfies CSSProperties,
};

/** Line / area cursor (a hairline instead of the filled block used for bars). */
export const lineCursor = { stroke: chartColor.grid, strokeWidth: 1 } as const;
