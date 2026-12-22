import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { createRequire } from 'node:module';
import { unzipSync, strFromU8 } from 'fflate';

import { buildResponseDataset } from '@/features/survey-editor/lib/export/response-dataset';
import { buildSav } from '@/features/survey-editor/lib/export/sav-writer';
import { buildXlsx, escapeXml, sanitizeSheetName } from '@/features/survey-editor/lib/export/xlsx-writer';
import {
  buildReportWorkbook,
  buildRespondentCsv,
  buildSpssFile,
  toFileName,
} from '@/features/survey-editor/lib/export/report-exports';
import { processResponses } from '@/features/survey-editor/lib/ResponsesProcessor';
import type { Question, Survey, SurveyResponse } from '@/types/survey';

// sav-reader ships CommonJS with a non-standard `exports` map, so load it through Node's resolver.
const { SavBufferReader } = createRequire(import.meta.url)('sav-reader') as typeof import('sav-reader');

const q = (partial: Partial<Question> & Pick<Question, 'id' | 'type' | 'text'>): Question => ({
  isRequired: false,
  options: [],
  ...partial,
});

const opt = (id: string, text: string) => ({ id, text });

const survey = {
  id: 's1',
  title: 'Customer / Survey: "2026"',
  questions: [
    q({ id: 'name', type: 'text', text: 'Your name' }),
    q({ id: 'age', type: 'text', text: 'Age', inputType: 'number' }),
    q({ id: 'color', type: 'multipleChoice', text: 'Favourite colour', options: [opt('r', 'Red'), opt('g', 'Green'), opt('b', 'Blue')] }),
    q({ id: 'fruits', type: 'checkboxes', text: 'Fruits you like', options: [opt('a', 'Apple'), opt('o', 'Orange'), opt('p', 'Pear')] }),
    q({ id: 'sat', type: 'likert5', text: 'Satisfaction', options: [opt('1', '1'), opt('2', '2'), opt('3', '3'), opt('4', '4'), opt('5', '5')] }),
    q({ id: 'nps', type: 'nps', text: 'Recommend?', options: [], npsFollowUp: { enabled: true } }),
    q({ id: 'rank', type: 'ranking', text: 'Rank these', options: [opt('x', 'X'), opt('y', 'Y'), opt('z', 'Z')] }),
    q({
      id: 'mx', type: 'matrix', text: 'Rate features',
      options: [opt('r1', 'Speed'), opt('r2', 'Looks')],
      matrixColumns: [opt('c1', 'Bad'), opt('c2', 'Good')],
    }),
    q({ id: 'sig', type: 'signature', text: 'Sign here' }),
    q({ id: 'info', type: 'content', text: 'Just some text' }),
  ],
} as unknown as Survey;

const longText = 'abcdefghij'.repeat(300); // 3000 bytes: needs the very-long-string segments

const response = (
  id: string,
  at: string,
  answers: Array<[string, unknown]>,
  extra: Partial<SurveyResponse> = {},
): SurveyResponse => ({
  id,
  surveyId: 's1',
  submittedAt: at,
  status: 'submitted',
  answers: answers.map(([questionId, value]) => ({ questionId, value: value as never })),
  ...extra,
});

const responses: SurveyResponse[] = [
  response('r-2', '2026-12-02T10:00:00.000Z', [
    ['name', '=HYPERLINK("http://evil","x")'],
    ['age', '41.5'],
    ['color', 'g'],
    ['fruits', ['a', 'p', 'Dragon fruit']],
    ['sat', '4'],
    ['nps', '9'],
    ['nps::followup', 'Great <b>product</b> & "service"'],
    ['rank', { kind: 'ranking', orderedOptionIds: ['z', 'x', 'y'] }],
    ['mx', { kind: 'matrix', selections: { r1: 'c2', r2: 'c1' } }],
    ['sig', { kind: 'signature', dataUrl: 'data:image/png;base64,AAAA' }],
    ['gone', 'orphan answer'],
  ], { participantEmail: 'a@example.test' }),
  response('r-1', '2026-12-01T08:30:00.000Z', [
    ['name', longText],
    ['age', '30'],
    ['color', 'Something else'],
    ['fruits', ['o']],
    ['sat', '2'],
    ['nps', '3'],
  ]),
  response('r-3', '2026-12-02T23:59:59.000Z', [['name', 'Zë 😀\u0001ctrl']], { status: 'partial' }),
  response('r-4', '2026-12-03T00:00:00.000Z', [], { status: 'terminated' }),
];

describe('response dataset', () => {
  const dataset = buildResponseDataset(survey, responses);
  const byName = (name: string) => dataset.columns.find((column) => column.name === name)!;

  it('has one row per response, oldest first, and skips non-answer blocks', () => {
    expect(dataset.rowCount).toBe(4);
    expect(byName('ResponseID').values).toEqual(['r-1', 'r-2', 'r-3', 'r-4']);
    expect(dataset.columns.map((column) => column.label)).not.toContain('Just some text');
  });

  it('codes choices, keeps unknown answers as extra codes and leaves unanswered cells missing', () => {
    const color = byName('Q3');
    expect(color.values).toEqual([4, 2, null, null]);
    expect(color.valueLabels).toEqual([
      { value: 1, label: 'Red' }, { value: 2, label: 'Green' }, { value: 3, label: 'Blue' }, { value: 4, label: 'Something else' },
    ]);
  });

  it('writes one 0/1 variable per checkbox option and an extra text variable for other answers', () => {
    expect(byName('Q4_1').values).toEqual([0, 1, null, null]);
    expect(byName('Q4_2').values).toEqual([1, 0, null, null]);
    expect(byName('Q4_3').values).toEqual([0, 1, null, null]);
    expect(byName('Q4_other').values).toEqual([null, 'Dragon fruit', null, null]);
  });

  it('keeps numbers numeric with their decimals, NPS 0-10 and ranking positions', () => {
    expect(byName('Q2').values).toEqual([30, 41.5, null, null]);
    expect(byName('Q2').decimals).toBe(1);
    expect(byName('Q6').values).toEqual([3, 9, null, null]);
    expect(byName('Q6_followup').values).toEqual([null, 'Great <b>product</b> & "service"', null, null]);
    expect([byName('Q7_1').values[1], byName('Q7_2').values[1], byName('Q7_3').values[1]]).toEqual([2, 3, 1]);
  });

  it('codes matrix rows and uses numeric likert labels as codes', () => {
    expect(byName('Q8_1').values).toEqual([null, 2, null, null]);
    expect(byName('Q8_2').values).toEqual([null, 1, null, null]);
    expect(byName('Q5').values).toEqual([2, 4, null, null]);
  });

  it('strips control characters and keeps archived answers', () => {
    expect(byName('Q1').values[2]).toBe('Zë 😀ctrl');
    expect(byName('Q9').values[1]).toBe('Signed');
    expect(dataset.columns.find((column) => column.label.startsWith('[Archived'))?.values[1]).toBe('orphan answer');
  });

  it('gives every variable a unique SPSS-safe name', () => {
    const names = dataset.columns.map((column) => column.name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
    names.forEach((name) => expect(name).toMatch(/^[a-z][a-z0-9_]*$/));
  });
});

describe('SPSS .sav writer (read back with an independent reader)', () => {
  it('round-trips variables, labels, value labels and data, including very long strings', async () => {
    const { bytes, dataset } = buildSpssFile(survey, responses);
    const reader = new SavBufferReader(Buffer.from(bytes));
    await reader.open();

    expect(reader.meta.header.n_cases).toBe(4);
    expect(reader.meta.header.n_vars).toBe(dataset.columns.length);
    expect(reader.meta.header.encoding).toBe('UTF-8');
    expect(reader.meta.sysvars.map((variable) => variable.name)).toEqual(dataset.columns.map((column) => column.name));

    const color = reader.meta.sysvars.find((variable) => variable.name === 'Q3')!;
    expect(color.label).toBe('Favourite colour');
    expect(reader.meta.getValueLabels('Q3')).toEqual(expect.arrayContaining([
      { val: 2, label: 'Green' }, { val: 4, label: 'Something else' },
    ]));
    expect(reader.meta.sysvars.find((variable) => variable.name === 'Q1')?.type).toBe(1); // string

    const rows = await reader.readAllRows();
    expect(rows).toHaveLength(4);
    expect(rows[0].ResponseID).toBe('r-1');
    // SPSS stores 252 data bytes in every 255-byte segment of a very long string; this reader keeps the 3 padding
    // blanks of each segment, everything else must match exactly.
    expect(rows[0].Q1).toBe(longText.replace(/(.{252})(?=.)/g, '$1   '));
    expect((rows[0].Q1 as string).replace(/ {3}/g, '')).toBe(longText);
    expect(rows[1].Q1).toBe('=HYPERLINK("http://evil","x")');
    expect(rows[0].Q2).toBe(30);
    expect(rows[1].Q2).toBe(41.5);
    expect(rows[1].Q3).toBe(2);
    expect(rows[0].Q3).toBe(4);
    expect(rows[2].Q3 ?? null).toBeNull();
    expect(rows[1].Q4_other).toBe('Dragon fruit');
    expect(rows[1].Q6_followup).toBe('Great <b>product</b> & "service"');
    expect(rows[2].Q1).toBe('Zë 😀ctrl');
    expect(rows[1].Status).toBe(1);
    expect(rows[2].Status).toBe(2);
    expect(rows[3].Status).toBe(3);
    expect(rows[1].Respondent).toBe('a@example.test');
    const submitted = rows[1].SubmittedAt as number;
    expect(new Date(Date.UTC(1582, 9, 14) + submitted * 1000).toISOString()).toBe('2026-12-02T10:00:00.000Z');
  });

  it('reports cells that exceed the SPSS string limit instead of dropping them silently', () => {
    const huge = response('big', '2026-12-04T00:00:00.000Z', [['name', 'x'.repeat(40_000)]]);
    const dataset = buildResponseDataset(survey, [huge]);
    const result = buildSav(dataset);
    expect(result.truncatedCells).toBe(1);
  });

  it('handles an empty response list', async () => {
    const { bytes } = buildSpssFile(survey, []);
    const reader = new SavBufferReader(Buffer.from(bytes));
    await reader.open();
    expect(reader.meta.header.n_cases).toBe(0);
    expect(await reader.readAllRows()).toEqual([]);
  });
});

describe('Excel .xlsx writer (read back with ExcelJS)', () => {
  const completed = responses.filter((item) => item.status !== 'terminated');
  const groups = processResponses(survey, completed.filter((item) => item.status !== 'partial'));

  it('creates a valid workbook with summary, responses and codebook sheets', async () => {
    const { bytes } = buildReportWorkbook({
      survey,
      groups,
      responses: completed,
      allResponses: responses,
      chartTypes: { color: 'pie' },
      exportedAt: new Date('2026-12-22T00:00:00Z'),
    });
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(Buffer.from(bytes) as unknown as ArrayBuffer);

    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(['Summary', 'Responses', 'Codebook']);

    const responsesSheet = workbook.getWorksheet('Responses')!;
    expect(responsesSheet.rowCount).toBe(4); // header + 3 completed/partial responses
    expect(responsesSheet.getRow(1).getCell(1).value).toBe('Response ID');
    const header = (responsesSheet.getRow(1).values as unknown[]).slice(1);
    expect(header).toContain('Favourite colour');

    const colorColumn = (header as string[]).indexOf('Favourite colour') + 1;
    expect(responsesSheet.getRow(2).getCell(colorColumn).value).toBe('Something else');
    expect(responsesSheet.getRow(3).getCell(colorColumn).value).toBe('Green');
    // injection-style content stays a plain string, never a formula
    const nameCell = responsesSheet.getRow(3).getCell((header as string[]).indexOf('Your name') + 1);
    expect(nameCell.value).toBe('=HYPERLINK("http://evil","x")');
    expect(nameCell.type).toBe(ExcelJS.ValueType.String);
    // dates are real Excel dates
    const dateCell = responsesSheet.getRow(3).getCell(2);
    expect(dateCell.value instanceof Date ? dateCell.value.toISOString() : null).toBe('2026-12-02T10:00:00.000Z');
    expect(responsesSheet.getRow(3).getCell((header as string[]).indexOf('Age') + 1).value).toBe(41.5);
    expect(responsesSheet.autoFilter).toBeTruthy();
    expect(responsesSheet.views[0]).toMatchObject({ state: 'frozen', ySplit: 1, xSplit: 1 });

    const summary = workbook.getWorksheet('Summary')!;
    const texts: string[] = [];
    summary.eachRow((row) => row.eachCell((cell) => { if (typeof cell.value === 'string') texts.push(cell.value); }));
    expect(texts).toEqual(expect.arrayContaining(['Customer / Survey: "2026"', 'Favourite colour', 'Response status', 'NPS score']));

    const codebook = workbook.getWorksheet('Codebook')!;
    expect(codebook.getRow(1).getCell(1).value).toBe('Variable');
    expect(codebook.rowCount).toBe(buildResponseDataset(survey, completed).columns.length + 1);
  });

  it('embeds native pie / bar / column charts that reference the summary cells', () => {
    const { bytes } = buildReportWorkbook({ survey, groups, responses: completed, allResponses: responses, chartTypes: { color: 'pie' } });
    const files = unzipSync(bytes);
    const chartNames = Object.keys(files).filter((name) => /^xl\/charts\/chart\d+\.xml$/.test(name));
    expect(chartNames.length).toBeGreaterThanOrEqual(4);
    const xml = chartNames.map((name) => strFromU8(files[name]));
    expect(xml.some((text) => text.includes('<c:pieChart>') && text.includes('Favourite colour'))).toBe(true);
    expect(xml.some((text) => text.includes('<c:barChart>'))).toBe(true);
    expect(xml.every((text) => text.includes('<c:f>'))).toBe(true);
    expect(files['xl/drawings/drawing1.xml']).toBeTruthy();
    expect(strFromU8(files['[Content_Types].xml'])).toContain('drawingml.chart+xml');
    // every part is well-formed enough to be parsed back by an XML parser
    Object.entries(files).filter(([name]) => name.endsWith('.xml') || name.endsWith('.rels')).forEach(([name, data]) => {
      const text = strFromU8(data);
      expect(text.startsWith('<?xml'), name).toBe(true);
      expect(text.match(/<\w[\w:]*/g)?.length, name).toBeGreaterThan(0);
    });
  });

  it('escapes XML, truncates oversized cells, and sanitizes sheet names', () => {
    expect(escapeXml('a<b>&"c"\u0000\uD800')).toBe('a&lt;b&gt;&amp;&quot;c&quot;');
    const used = new Set<string>();
    expect(sanitizeSheetName('A/B:C*?[x]', used)).toBe('A B C   x');
    expect(sanitizeSheetName('A/B:C*?[x]', used)).toBe('A B C   x (2)');
    expect(sanitizeSheetName('x'.repeat(50), new Set()).length).toBe(31);

    const { stats } = buildXlsx({ sheets: [{ name: 'T', rows: [['x'.repeat(40_000)]] }] });
    expect(stats.truncatedCells).toBe(1);
  });
});

describe('respondent-level CSV', () => {
  it('has a BOM, one line per respondent, labels instead of codes and neutralised formulas', () => {
    const { content } = buildRespondentCsv(survey, responses.filter((item) => item.status !== 'terminated'));
    expect(content.startsWith('\uFEFF')).toBe(true);
    const lines = content.trim().split('\r\n');
    expect(lines).toHaveLength(4);
    expect(lines[0]).toContain('"Favourite colour"');
    expect(content).toContain('"Green"');
    expect(content).toContain(`"'=HYPERLINK(""http://evil"",""x"")"`);
  });

  it('builds safe download names', () => {
    expect(toFileName('Customer / Survey: "2026"', 'responses', 'xlsx')).toBe('Customer-Survey-2026-responses.xlsx');
    expect(toFileName('', 'x', 'sav')).toBe('survey-x.sav');
  });
});
