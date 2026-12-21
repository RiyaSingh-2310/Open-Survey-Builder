import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Survey, SurveyResponse } from '../src/types/survey';
import { SummaryCard } from '../src/features/survey-editor/components/SummaryCard';
import { NoResponsesView } from '../src/features/survey-editor/components/NoResponsesView';
import { SubmissionsTableView } from '../src/features/survey-editor/components/SubmissionsTableView';
import { processResponses } from '../src/features/survey-editor/lib/ResponsesProcessor';
import { buildResponsesCsv, escapeCsvField } from '../src/features/survey-editor/lib/CSVExporter';
import {
  countResponses,
  getLastReceivedDate,
  getCompletedResponses,
  getSubmissionRows,
} from '../src/features/survey-editor/lib/response-populations';
import { buildNpsOptions } from '../src/lib/nps';

const npsQuestion = {
  id: 'nps-1',
  type: 'nps',
  blockType: 'nps',
  text: 'How likely are you to recommend us?',
  isRequired: true,
  options: buildNpsOptions(),
} as never;

const survey: Survey = {
  id: 'survey-p3',
  title: 'Phase 3 population test',
  isPublished: true,
  questions: [
    npsQuestion,
    {
      id: 'q-choice',
      type: 'multipleChoice',
      blockType: 'multipleChoice',
      text: 'Pick one',
      isRequired: false,
      options: [{ id: 'a', text: 'Alpha' }, { id: 'b', text: 'Beta' }],
    },
  ],
};

let counter = 0;
const response = (status: string | undefined, score: number | null, submittedAt: string, extra: Partial<SurveyResponse> = {}): SurveyResponse => {
  counter += 1;
  return {
    id: `r-${counter}`,
    surveyId: survey.id,
    submittedAt,
    status,
    answers: score === null ? [{ questionId: 'q-choice', value: 'a' }] : [{ questionId: 'nps-1', value: String(score) }],
    metadata: {},
    ...extra,
  } as SurveyResponse;
};

// 2 promoters (9, 10), 1 passive (7), 3 detractors (0, 5, 6) => NPS = 33% - 50% ... computed below
const submitted = [
  response('submitted', 10, '2026-03-01T10:00:00Z'),
  response('submitted', 9, '2026-03-03T10:00:00Z'),
  response('submitted', 7, '2026-03-02T10:00:00Z'),
  response('submitted', 0, '2026-03-04T10:00:00Z'),
  response('submitted', 5, '2026-03-05T10:00:00Z'),
  response('submitted', 6, '2026-03-06T10:00:00Z'),
];
// Terminated respondents answered NPS = 10 before being screened out; they must not move the NPS.
const terminated = [
  response('terminated', 10, '2026-03-10T10:00:00Z', { metadata: { termination: { title: 'Thanks' } } }),
  response('terminated', 10, '2026-03-11T10:00:00Z'),
];
const drafts = [response('draft', 8, '2026-03-12T10:00:00Z')];
const mixed = [...terminated, ...submitted, ...drafts];

describe('Phase 3 — response populations (which rows feed which view)', () => {
  it('completed excludes terminated and draft; submission rows exclude only draft', () => {
    expect(getCompletedResponses(mixed)).toHaveLength(6);
    expect(getCompletedResponses(mixed).some((item) => item.status === 'terminated')).toBe(false);
    expect(getSubmissionRows(mixed)).toHaveLength(8);
    expect(getSubmissionRows(mixed).filter((item) => item.status === 'terminated')).toHaveLength(2);
  });

  it('legacy rows without a status count as completed', () => {
    const legacy = [response(undefined, 9, '2025-01-01T00:00:00Z')];
    expect(getCompletedResponses(legacy)).toHaveLength(1);
    expect(countResponses(legacy).completed).toBe(1);
  });

  it('counters use the right population and the completion rate is not inflated by terminated rows', () => {
    const counters = countResponses(mixed);
    expect(counters).toMatchObject({ completed: 6, submitted: 6, terminated: 2, draft: 1, rows: 8 });
    // 6 completed out of 8 attempts (6 + 2 terminated); drafts are neither.
    expect(counters.completionRate).toBe(75);
    expect(countResponses([]).completionRate).toBe(0);
    expect(countResponses(terminated)).toMatchObject({ completed: 0, terminated: 2, completionRate: 0 });
  });
});

describe('Phase 3 — NPS excludes terminated responses', () => {
  it('NPS = %promoters - %detractors over completed responses only', () => {
    const groups = processResponses(survey, getCompletedResponses(mixed));
    const nps = groups.find((group) => group.questionId === 'nps-1')?.nps;
    // 2 promoters, 1 passive, 3 detractors of 6 => 33.3% - 50% = -16.7 -> -17
    expect(nps).toMatchObject({ total: 6, promoters: 2, passives: 1, detractors: 3, score: -17 });
  });

  it('feeding terminated rows by mistake would change the score (proves the filter matters)', () => {
    const wrong = processResponses(survey, [...submitted, ...terminated]).find((group) => group.questionId === 'nps-1')?.nps;
    expect(wrong?.total).toBe(8);
    expect(wrong?.score).not.toBe(-17);
  });

  it.each([
    [[0], -100],
    [[6], -100],
    [[7], 0],
    [[8], 0],
    [[9], 100],
    [[10], 100],
    // 2 promoters (9, 10) - 1 detractor (0) over 5 answers = 20
    [[0, 7, 8, 9, 10], 20],
    [[9, 10, 10, 0], 50],
  ])('scores %j => NPS %i', (scores, expected) => {
    const rows = scores.map((score, index) => response('submitted', score, `2026-04-0${index + 1}T10:00:00Z`));
    expect(processResponses(survey, rows).find((group) => group.questionId === 'nps-1')?.nps?.score).toBe(expected);
  });
});

describe('Phase 3 — CSV export', () => {
  const csvOf = (rows: SurveyResponse[]) => buildResponsesCsv(processResponses(survey, getCompletedResponses(rows)));

  it('never contains data of terminated responses', () => {
    const withTerminated = csvOf(mixed);
    const withoutTerminated = csvOf(submitted);
    expect(withTerminated).toBe(withoutTerminated);
  });

  it('has the original four-column header and appends an NPS summary block', () => {
    const csv = csvOf(mixed);
    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe('Question,Answer,Count,Percentage');
    expect(csv).toContain('"Promoters (9-10)",2,33%');
    expect(csv).toContain('"Passives (7-8)",1,17%');
    expect(csv).toContain('"Detractors (0-6)",3,50%');
    expect(csv).toContain('"NPS score (%promoters - %detractors)",6,-17');
  });

  it('an NPS question with zero answers adds no summary rows', () => {
    const csv = buildResponsesCsv([{ questionId: 'x', question: 'Q', responses: [{ answer: 'a', count: 1 }], likert: false, questionType: 'text' }]);
    expect(csv).not.toContain('NPS');
  });

  it('escapes quotes, commas and newlines', () => {
    expect(escapeCsvField('He said "hi", then\nleft')).toBe('"He said ""hi"", then\nleft"');
  });

  it.each(['=SUM(A1:A9)', '+1+1', '-2+3', '@cmd', '\tTAB', '\rCR'])('neutralises spreadsheet formula %j', (value) => {
    expect(escapeCsvField(value).startsWith('"\'')).toBe(true);
  });

  it('keeps ordinary text, numbers and empty values untouched', () => {
    expect(escapeCsvField('Alpha')).toBe('"Alpha"');
    expect(escapeCsvField(42)).toBe('"42"');
    expect(escapeCsvField(null)).toBe('""');
    expect(escapeCsvField('')).toBe('""');
  });

  it('an injected answer cannot start a formula or break the row', () => {
    const rows = [response('submitted', null, '2026-05-01T10:00:00Z', {
      answers: [{ questionId: 'q-choice', value: '=HYPERLINK("http://x","y")' }] as never,
    })];
    const csv = csvOf(rows);
    expect(csv).toContain(`"'=HYPERLINK(""http://x"",""y"")"`);
    expect(csv.trim().split('\n')).toHaveLength(2);
  });
});

describe('Phase 3 — Answers summary card', () => {
  it('last received is the newest response regardless of list order', () => {
    const ascending = [...submitted].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
    const descending = [...ascending].reverse();
    expect(getLastReceivedDate(ascending)).toBe(getLastReceivedDate(descending));
    expect(getLastReceivedDate(ascending)).toBe(new Date('2026-03-06T10:00:00Z').toLocaleString());
    expect(getLastReceivedDate([])).toBeNull();
    expect(getLastReceivedDate(undefined)).toBeNull();
  });

  it('shows the completed total and, separately, the screened-out count', () => {
    const html = renderToStaticMarkup(<SummaryCard responses={submitted} terminatedCount={2} onExportCSV={() => undefined} />);
    expect(html).toContain('>6</span> total');
    expect(html).toContain('data-testid="summary-terminated-count"');
    expect(html).toContain('>2</span> screened out');
  });

  it('hides the terminated line when nobody was screened out', () => {
    const html = renderToStaticMarkup(<SummaryCard responses={submitted} onExportCSV={() => undefined} />);
    expect(html).not.toContain('screened out');
  });

  it('terminated-only survey: 0 total, export disabled, explanatory empty state', () => {
    const card = renderToStaticMarkup(<SummaryCard responses={[]} terminatedCount={2} onExportCSV={() => undefined} />);
    expect(card).toContain('>0</span> total');
    expect(card).toContain('disabled=""');
    const empty = renderToStaticMarkup(<NoResponsesView totalResponses={0} hasFilteredResponses={false} terminatedCount={2} />);
    expect(empty).toContain('2 respondents were screened out');
    expect(renderToStaticMarkup(<NoResponsesView totalResponses={0} hasFilteredResponses={false} />))
      .toContain('No responses have been collected');
  });
});

describe('Phase 3 — Submissions table lists terminated rows with a clear status', () => {
  it('renders the Terminated status and keeps completed rows labelled Submitted', () => {
    const html = renderToStaticMarkup(<SubmissionsTableView survey={survey} responses={getSubmissionRows(mixed)} />);
    expect(html).toContain('Terminated');
    expect(html).toContain('Submitted');
  });

  it('works with terminated rows only', () => {
    const html = renderToStaticMarkup(<SubmissionsTableView survey={survey} responses={terminated} />);
    expect(html).toContain('Terminated');
  });
});
