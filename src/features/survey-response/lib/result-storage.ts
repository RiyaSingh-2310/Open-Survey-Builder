import type { ResultOutcome } from './result-copy';

/**
 * The outcome a respondent reached (completed, screened out, over quota, …) is remembered for the tab's
 * lifetime so a manual refresh shows the same result page instead of restarting the survey.
 * `title` / `message` are the author's own texts (empty = use the translated default).
 */
export interface StoredResult {
  outcome: ResultOutcome;
  title?: string;
  message?: string;
  referenceId?: string;
}

const key = (code: string) => `survey-result:${code}`;

const hasSessionStorage = () => {
  try {
    return typeof window !== 'undefined' && Boolean(window.sessionStorage);
  } catch {
    return false;
  }
};

const OUTCOMES: ResultOutcome[] = ['completed', 'terminated', 'over_quota', 'quality', 'closed'];

export const getStoredResult = (code?: string): StoredResult | null => {
  if (!code || !hasSessionStorage()) return null;
  try {
    const raw = window.sessionStorage.getItem(key(code));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredResult;
    return OUTCOMES.includes(parsed.outcome) ? parsed : null;
  } catch {
    return null;
  }
};

export const setStoredResult = (code: string | undefined, result: StoredResult) => {
  if (!code || !hasSessionStorage()) return;
  try {
    window.sessionStorage.setItem(key(code), JSON.stringify(result));
  } catch {
    // Storage can be full or blocked; the result page still renders for this page view.
  }
};

export const clearStoredResult = (code?: string) => {
  if (!code || !hasSessionStorage()) return;
  try {
    window.sessionStorage.removeItem(key(code));
  } catch {
    // ignore
  }
};
