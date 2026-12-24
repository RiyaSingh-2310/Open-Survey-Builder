import type { AnswerValue } from '@/types/survey';

export interface StoredResponseDraft {
  responseId: string;
  sessionToken: string;
  status?: 'draft' | 'partial' | 'submitted' | 'terminated';
  answers?: Record<string, AnswerValue>;
  /** Last page the respondent was on (structural page index), restored after a refresh. */
  pageIndex?: number;
  currentQuestionId?: string;
  flowState?: 'welcome' | 'permissions' | 'identityName' | 'identityEmail' | 'questions' | 'thankYou' | 'terminated';
  respondentName?: string;
  respondentEmail?: string;
  skippedQuestionIds?: string[];
  /** Respondent-specific question order persisted for this response session. */
  questionOrder?: string[];
  /** Set when a termination rule ended the survey; keeps the end screen after a refresh. */
  termination?: { title: string; message: string; questionId?: string; outcome?: 'terminated' | 'over_quota' | 'quality' };
  updatedAt?: string;
}

const getStorageKey = (draftKey: string) => `survey-response-draft:${draftKey}`;

export const getStoredResponseDraft = (draftKey?: string): StoredResponseDraft | null => {
  if (!draftKey || typeof window === 'undefined') {
    return null;
  }

  const rawValue = window.localStorage.getItem(getStorageKey(draftKey));
  if (!rawValue) {
    return null;
  }

  try {
    return JSON.parse(rawValue) as StoredResponseDraft;
  } catch {
    window.localStorage.removeItem(getStorageKey(draftKey));
    return null;
  }
};

export const setStoredResponseDraft = (draftKey: string | undefined, draft: StoredResponseDraft) => {
  if (!draftKey || typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(getStorageKey(draftKey), JSON.stringify(draft));
};

export const clearStoredResponseDraft = (draftKey?: string) => {
  if (!draftKey || typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(getStorageKey(draftKey));
};
