import { calculatePercentages, type ProcessedResponseGroup } from '../ResponsesProcessor';
import { escapeCsvField } from '../CSVExporter';
import type { Survey, SurveyResponse } from '@/types/survey';
import { buildResponseDataset, type ExportColumn, type ExportDataset } from './response-dataset';
import { buildSav } from './sav-writer';
import {
  buildXlsx,
  toExcelDate,
  type XlsxCell,
  type XlsxChart,
  type XlsxSheet,
} from './xlsx-writer';

export type ExportFormat = 'summary-csv' | 'responses-csv' | 'xlsx' | 'sav';

export interface ExportFileInfo {
  mimeType: string;
  extension: string;
}

export const EXPORT_FILES: Record<ExportFormat, ExportFileInfo> = {
  'summary-csv': { mimeType: 'text/csv;charset=utf-8;', extension: 'csv' },
  'responses-csv': { mimeType: 'text/csv;charset=utf-8;', extension: 'csv' },
  xlsx: { mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', extension: 'xlsx' },
  sav: { mimeType: 'application/x-spss-sav', extension: 'sav' },
};

/** Question types that get a chart (kept in sync with the in-app summary cards). */
export const CHART_QUESTION_TYPES = ['multipleChoice', 'checkboxes', 'likert5', 'likert7', 'likert10', 'nps', 'matrix'];
const MAX_CHART_CATEGORIES = 40;

const labelMapFor = (column: ExportColumn): Map<number, string> | null =>
  column.kind === 'numeric' && column.valueLabels && column.valueLabels.length > 0
    ? new Map(column.valueLabels.map((entry) => [entry.value, entry.label]))
    : null;

const cellFor = (column: ExportColumn, labels: Map<number, string> | null, row: number): XlsxCell => {
  const value = column.values[row];
  if (value === null || value === undefined) return null;
  if (column.kind === 'datetime') {
    return typeof value === 'number' ? { value: toExcelDate(value), style: 'datetime' } : null;
  }
  if (labels && typeof value === 'number') {
    return labels.get(value) ?? value;
  }
  return value;
};

const columnWidth = (column: ExportColumn): number => {
  if (column.name === 'ResponseID') return 38;
  if (column.kind === 'datetime') return 20;
  if (column.kind === 'numeric') return Math.min(40, Math.max(12, Math.ceil(column.label.length * 0.55)));
  return Math.min(50, Math.max(18, Math.ceil(column.label.length * 0.6)));
};

export const describeColumnType = (column: ExportColumn): string => {
  if (column.kind === 'datetime') return 'Date/time';
  if (column.kind === 'string') return 'Text';
  return column.valueLabels && column.valueLabels.length > 0 ? 'Coded (numeric)' : 'Numeric';
};

// ── Respondent-level CSV ───────────────────────────────────────────────────────────────────────

const csvCell = (column: ExportColumn, labels: Map<number, string> | null, row: number): string => {
  const value = column.values[row];
  if (value === null || value === undefined) return '';
  if (column.kind === 'datetime') {
    return typeof value === 'number' ? escapeCsvField(new Date(value).toISOString()) : '';
  }
  if (labels && typeof value === 'number') {
    return escapeCsvField(labels.get(value) ?? value);
  }
  if (typeof value === 'number') return String(value);
  return escapeCsvField(value);
};

/** One row per respondent, one column per question variable. Prefixed with a BOM so Excel reads UTF-8 correctly. */
export const buildRespondentCsvText = (dataset: ExportDataset): string => {
  const labelMaps = dataset.columns.map(labelMapFor);
  const lines: string[] = [dataset.columns.map((column) => escapeCsvField(column.label)).join(',')];
  for (let row = 0; row < dataset.rowCount; row += 1) {
    lines.push(dataset.columns.map((column, index) => csvCell(column, labelMaps[index], row)).join(','));
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
};

// ── Excel workbook ─────────────────────────────────────────────────────────────────────────────

export interface ReportWorkbookInput {
  survey: Survey;
  /** Aggregated answer counts of the completed responses (same data as the in-app summary). */
  groups: ProcessedResponseGroup[];
  /** Completed responses (one row each on the Responses sheet). */
  responses: SurveyResponse[];
  /** Everything except drafts; used for the status breakdown. Defaults to `responses`. */
  allResponses?: SurveyResponse[];
  chartTypes?: Record<string, 'bar' | 'pie'>;
  exportedAt?: Date;
}

const CHART_ROWS = 16;
const CHART_COLUMNS = 9;
const CHART_COLUMN_INDEX = 4;

const dayKey = (iso: string): string | null => {
  const time = new Date(iso);
  if (Number.isNaN(time.getTime())) return null;
  return `${time.getFullYear()}-${String(time.getMonth() + 1).padStart(2, '0')}-${String(time.getDate()).padStart(2, '0')}`;
};

export const buildSummarySheet = (input: ReportWorkbookInput): XlsxSheet => {
  const { survey, groups, responses, chartTypes = {} } = input;
  const exportedAt = input.exportedAt ?? new Date();
  const rows: XlsxCell[][] = [];
  const charts: XlsxChart[] = [];

  rows.push([{ value: survey.title || 'Untitled survey', style: 'title' }]);
  rows.push([{ value: `Exported ${exportedAt.toLocaleString()} · Open Survey Builder`, style: 'muted' }]);
  rows.push([{ value: 'Completed responses', style: 'bold' }, responses.length]);
  rows.push([]);

  /** Adds a table (+ chart) block and returns nothing; rows/charts are appended to the sheet. */
  const addBlock = (
    title: string,
    subtitle: string,
    headers: string[],
    table: Array<[string, number]>,
    chart: { type: XlsxChart['type']; chartTitle: string; seriesName: string } | null,
    extraRows: XlsxCell[][] = [],
  ) => {
    const blockStart = rows.length;
    rows.push([{ value: title, style: 'bold' }]);
    rows.push([{ value: subtitle, style: 'muted' }]);
    rows.push(headers.map((header) => ({ value: header, style: 'header' as const })));
    const firstData = rows.length;
    const total = table.reduce((sum, [, count]) => sum + count, 0);
    table.forEach(([label, count]) => {
      rows.push([label, count, headers.length > 2 ? { value: total > 0 ? count / total : 0, style: 'percent' as const } : undefined]);
    });
    const lastData = rows.length - 1;
    extraRows.forEach((row) => rows.push(row));

    if (chart && table.length > 0 && table.length <= MAX_CHART_CATEGORIES && total > 0) {
      charts.push({
        type: chart.type,
        title: chart.chartTitle.length > 90 ? `${chart.chartTitle.slice(0, 89)}…` : chart.chartTitle,
        seriesName: chart.seriesName,
        categories: table.map(([label]) => label),
        values: table.map(([, count]) => count),
        categoryRange: { column: 0, firstRow: firstData, lastRow: lastData },
        valueRange: { column: 1, firstRow: firstData, lastRow: lastData },
        anchor: { column: CHART_COLUMN_INDEX, row: blockStart, columns: CHART_COLUMNS, rows: CHART_ROWS },
      });
    }

    const height = rows.length - blockStart;
    const needed = chart ? CHART_ROWS + 1 : 0;
    for (let pad = height; pad < needed; pad += 1) rows.push([]);
    rows.push([]);
  };

  // Overview: response status and responses per day.
  const statusSource = input.allResponses ?? responses;
  const statusCounts: Array<[string, number]> = [
    ['Submitted', statusSource.filter((response) => !response.status || response.status === 'submitted').length],
    ['Partial', statusSource.filter((response) => response.status === 'partial').length],
    ['Terminated', statusSource.filter((response) => response.status === 'terminated').length],
  ];
  addBlock(
    'Response status',
    'All non-draft responses',
    ['Status', 'Responses', 'Share'],
    statusCounts,
    { type: 'pie', chartTitle: 'Response status', seriesName: 'Responses' },
  );

  const perDay = new Map<string, number>();
  responses.forEach((response) => {
    const key = dayKey(response.submittedAt);
    if (key) perDay.set(key, (perDay.get(key) ?? 0) + 1);
  });
  const dayRows = Array.from(perDay.entries()).sort(([left], [right]) => left.localeCompare(right));
  if (dayRows.length > 0) {
    addBlock(
      'Responses per day',
      'Completed responses by submission date',
      ['Date', 'Responses', 'Share'],
      dayRows,
      dayRows.length <= MAX_CHART_CATEGORIES
        ? { type: 'column', chartTitle: 'Responses per day', seriesName: 'Responses' }
        : null,
    );
  }

  groups.forEach((group) => {
    const withPercent = calculatePercentages(group.responses);
    const table: Array<[string, number]> = withPercent.map((item) => [item.answer, item.count]);
    const supportsChart = CHART_QUESTION_TYPES.includes(group.questionType) && !group.isOrphaned;
    const wantsPie = chartTypes[group.questionId] === 'pie';
    const longLabels = table.some(([label]) => label.length > 18);
    const chartType: XlsxChart['type'] = wantsPie
      ? 'pie'
      : (table.length > 6 || longLabels || group.questionType === 'matrix' ? 'bar' : 'column');

    const extra: XlsxCell[][] = [];
    if (group.nps && group.nps.total > 0) {
      const { nps } = group;
      extra.push([]);
      extra.push([{ value: 'NPS breakdown', style: 'bold' }]);
      extra.push([
        { value: 'Category', style: 'header' }, { value: 'Responses', style: 'header' }, { value: 'Share', style: 'header' },
      ]);
      extra.push(['Promoters (9-10)', nps.promoters, { value: nps.promoters / nps.total, style: 'percent' }]);
      extra.push(['Passives (7-8)', nps.passives, { value: nps.passives / nps.total, style: 'percent' }]);
      extra.push(['Detractors (0-6)', nps.detractors, { value: nps.detractors / nps.total, style: 'percent' }]);
      extra.push([{ value: 'NPS score', style: 'bold' }, nps.score]);
    }

    addBlock(
      group.question,
      `${group.isOrphaned ? 'Archived question' : group.questionType} · ${table.reduce((sum, [, count]) => sum + count, 0)} answers`,
      ['Answer', 'Count', 'Percentage'],
      table,
      supportsChart ? { type: chartType, chartTitle: group.question, seriesName: 'Responses' } : null,
      extra,
    );
  });

  return {
    name: 'Summary',
    rows,
    columnWidths: [46, 12, 12, 3, ...Array.from({ length: CHART_COLUMNS }, () => 10)],
    charts,
  };
};

export const buildResponsesSheet = (dataset: ExportDataset): XlsxSheet => {
  const labelMaps = dataset.columns.map(labelMapFor);
  const rows = (function* (): Generator<XlsxCell[]> {
    yield dataset.columns.map((column) => ({ value: column.label, style: 'header' as const }));
    for (let row = 0; row < dataset.rowCount; row += 1) {
      yield dataset.columns.map((column, index) => cellFor(column, labelMaps[index], row));
    }
  })();
  return {
    name: 'Responses',
    rows,
    columnWidths: dataset.columns.map(columnWidth),
    freeze: { rows: 1, columns: 1 },
    autoFilter: true,
  };
};

export const buildCodebookSheet = (dataset: ExportDataset): XlsxSheet => {
  const rows: XlsxCell[][] = [
    ['Variable', 'Label', 'Type', 'Value labels', 'Answered'].map((value) => ({ value, style: 'header' as const })),
  ];
  dataset.columns.forEach((column) => {
    const answered = column.values.reduce<number>((count, value) => (value === null || value === undefined ? count : count + 1), 0);
    const labels = column.kind === 'numeric' && column.valueLabels
      ? column.valueLabels.map((entry) => `${entry.value} = ${entry.label}`).join('; ')
      : '';
    rows.push([column.name, { value: column.label, style: 'wrap' }, describeColumnType(column), { value: labels, style: 'wrap' }, answered]);
  });
  return { name: 'Codebook', rows, columnWidths: [16, 60, 18, 70, 10], freeze: { rows: 1 } };
};

export const buildReportWorkbook = (input: ReportWorkbookInput) => {
  const dataset = buildResponseDataset(input.survey, input.responses);
  return {
    dataset,
    ...buildXlsx({
      title: input.survey.title,
      sheets: [buildSummarySheet(input), buildResponsesSheet(dataset), buildCodebookSheet(dataset)],
    }),
  };
};

export const buildSpssFile = (survey: Survey, responses: SurveyResponse[]) => {
  const dataset = buildResponseDataset(survey, responses);
  return { dataset, ...buildSav(dataset, { title: survey.title }) };
};

export const buildRespondentCsv = (survey: Survey, responses: SurveyResponse[]): { content: string; dataset: ExportDataset } => {
  const dataset = buildResponseDataset(survey, responses);
  return { content: buildRespondentCsvText(dataset), dataset };
};

/** Safe base file name for downloads. */
export const toFileName = (title: string, suffix: string, extension: string): string => {
  const base = (title || 'survey')
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'survey';
  return `${base}-${suffix}.${extension}`;
};
