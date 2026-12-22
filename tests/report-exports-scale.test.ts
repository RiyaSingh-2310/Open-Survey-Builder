import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { createRequire } from 'node:module';

import { buildOverviewData } from '@/features/survey-analysis/lib/overview-data';
import { buildResponseDataset } from '@/features/survey-editor/lib/export/response-dataset';
import { buildSav } from '@/features/survey-editor/lib/export/sav-writer';
import { buildXlsx, XLSX_MAX_ROWS } from '@/features/survey-editor/lib/export/xlsx-writer';
import { buildReportWorkbook, buildRespondentCsv } from '@/features/survey-editor/lib/export/report-exports';
import { processResponses } from '@/features/survey-editor/lib/ResponsesProcessor';
import type { Survey, SurveyResponse } from '@/types/survey';

const { SavBufferReader } = createRequire(import.meta.url)('sav-reader') as typeof import('sav-reader');

const survey = {
  id: 's',
  title: 'Scale',
  questions: [
    { id: 'c', type: 'multipleChoice', text: 'Colour', isRequired: false, options: [{ id: 'r', text: 'Red' }, { id: 'g', text: 'Green' }] },
    { id: 't', type: 'text', text: 'Comment', isRequired: false, options: [] },
  ],
} as unknown as Survey;

const makeResponses = (count: number): SurveyResponse[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `r${i}`,
    surveyId: 's',
    submittedAt: new Date(Date.UTC(2026, 0, 1 + (i % 40), 12)).toISOString(),
    status: 'submitted' as const,
    answers: [
      { questionId: 'c', value: i % 3 === 0 ? 'g' : 'r' },
      { questionId: 't', value: `row ${i} é ✓` },
    ],
  }));

describe('exports at scale', () => {
  it('writes 20,000 responses to xlsx, sav and csv with identical counts, quickly', async () => {
    const responses = makeResponses(20_000);
    const started = Date.now();
    const processed = processResponses(survey, responses);
    const workbook = buildReportWorkbook({ survey, groups: processed, responses, allResponses: responses });
    const sav = buildSav(buildResponseDataset(survey, responses), { title: 'Scale' });
    const { content: csv } = buildRespondentCsv(survey, responses);
    expect(Date.now() - started).toBeLessThan(20_000);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(workbook.bytes as unknown as ArrayBuffer);
    expect(wb.getWorksheet('Responses')!.rowCount).toBe(20_001);

    const reader = new SavBufferReader(Buffer.from(sav.bytes));
    await reader.open();
    const rows = await reader.readAllRows();
    expect(rows).toHaveLength(20_000);
    expect(rows.filter((row) => row.Q1 === 2)).toHaveLength(Math.ceil(20_000 / 3)); // green = code 2
    expect(csv.split('\r\n').filter(Boolean)).toHaveLength(20_001);
  }, 60_000);

  it('refuses to write more rows than an Excel sheet can hold', () => {
    const rows = {
      *[Symbol.iterator]() {
        for (let i = 0; i <= XLSX_MAX_ROWS; i += 1) yield [i];
      },
    };
    expect(() => buildXlsx({ sheets: [{ name: 'Big', rows }] })).toThrow(/1,048,576 rows/);
  }, 60_000);
});

describe('buildOverviewData', () => {
  it('counts completed responses per day and the status split', () => {
    const rows = [
      { id: '1', submittedAt: '2026-03-02T10:00:00', status: 'submitted' },
      { id: '2', submittedAt: '2026-03-02T11:00:00', status: 'submitted' },
      { id: '3', submittedAt: '2026-03-01T11:00:00', status: 'partial' },
      { id: '4', submittedAt: '2026-03-03T11:00:00', status: 'terminated' },
      { id: '5', submittedAt: 'nonsense', status: 'submitted' },
    ] as unknown as SurveyResponse[];
    const completed = rows.filter((row) => row.status === 'submitted');
    const { days, status } = buildOverviewData(completed, rows);
    expect(days).toEqual([{ day: '2026-03-02', count: 2 }]);
    expect(status).toEqual([
      { name: 'Submitted', value: 3 },
      { name: 'Partial', value: 1 },
      { name: 'Terminated', value: 1 },
    ]);
  });

  it('keeps only the most recent 30 days, oldest first', () => {
    const rows = Array.from({ length: 45 }, (_, i) => ({ id: String(i), submittedAt: new Date(2026, 0, 1 + i, 12).toISOString(), status: 'submitted' })) as unknown as SurveyResponse[];
    const { days } = buildOverviewData(rows, rows);
    expect(days).toHaveLength(30);
    expect(days[0].day < days[29].day).toBe(true);
  });
});
