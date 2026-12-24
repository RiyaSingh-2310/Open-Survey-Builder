import type { SurveyResponse } from '@/types/survey';

/**
 * Which stored responses feed which part of the Answers area.
 *
 *  - completed  : Summary charts, NPS analytics, CSV export, "total" counter
 *                 (everything except drafts and terminated / screened-out attempts;
 *                 responses saved before statuses existed have no status and count as completed)
 *  - submissions: rows of the Submissions table (everything except drafts, terminated rows included
 *                 and flagged with a badge)
 */
export const getCompletedResponses = (responses: SurveyResponse[] | undefined): SurveyResponse[] =>
  (responses || []).filter((response) => (
    response.status !== 'draft' && response.status !== 'terminated' && response.status !== 'partial'
  ));

export const getSubmissionRows = (responses: SurveyResponse[] | undefined): SurveyResponse[] =>
  (responses || []).filter((response) => response.status !== 'draft');

export interface ResponseCounters {
  /** Completed responses (submitted + partial + legacy without status). */
  completed: number;
  /** Fully submitted responses only. */
  submitted: number;
  partial: number;
  terminated: number;
  draft: number;
  /** Rows shown in the Submissions table. */
  rows: number;
  /** completed / (completed + terminated), 0 when nothing was received. */
  completionRate: number;
}

export const countResponses = (responses: SurveyResponse[] | undefined): ResponseCounters => {
  const list = responses || [];
  const terminated = list.filter((response) => response.status === 'terminated').length;
  const draft = list.filter((response) => response.status === 'draft').length;
  const partial = list.filter((response) => response.status === 'partial').length;
  const completed = getCompletedResponses(list).length;
  const submitted = completed - partial;
  const attempts = completed + terminated;

  return {
    completed,
    submitted,
    partial,
    terminated,
    draft,
    rows: getSubmissionRows(list).length,
    completionRate: attempts === 0 ? 0 : Math.round((completed / attempts) * 1000) / 10,
  };
};

/** Most recent timestamp in the list, regardless of the list order (the API returns newest first). */
export const getLastReceivedDate = (responses: SurveyResponse[] | undefined): string | null => {
  const times = (responses || [])
    .map((response) => new Date(response.submittedAt).getTime())
    .filter((time) => Number.isFinite(time));

  return times.length > 0 ? new Date(Math.max(...times)).toLocaleString() : null;
};
