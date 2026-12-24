/**
 * Server-side validation and clean-up of a FINAL survey submission (Phase 4).
 *
 * Until now the API trusted the browser for everything except termination: required questions, hidden
 * questions, skipped pages and malformed answers were all stored as sent. This module re-applies, on the
 * server, the same rules the respondent app applies before it submits:
 *
 *  - the answer list must be well formed (array of `{ questionId, value }`, value of a known shape);
 *  - answers for unknown questions, content blocks, hidden questions and pages the respondent never
 *    walked through (skipped by branching) are dropped, never stored as valid answers;
 *  - every visible, required question on the walked path must be answered (NPS: valid score, required
 *    follow-up; matrix: every row; ranking: every option);
 *  - number / text length / e-mail / phone / URL answers must have a valid format;
 *  - a `disable_completion` rule that matches blocks the final submit.
 *
 * It mirrors `src/lib/answer-values.ts` and `src/features/survey-response/lib/survey-flow.ts`
 * (`getFirstValidationError`, `getSubmittableAnswers`, `isCompletionDisabledForAnswers`); the parity tests in
 * `tests/phase4-server-validation-parity.test.ts` keep both sides in sync.
 *
 * Rollout switch: `SERVER_ANSWER_VALIDATION=enforce` (default) | `monitor` (evaluate and log counts only,
 * store as before) | `off`.
 */
import {
  FOLLOW_UP_SUFFIX,
  actionsOf,
  answersToMap,
  asString,
  hasConditionRule,
  isEmptyValue,
  isPageBreak,
  isRecord,
  isSystemField,
  ruleMatches,
  walkSurvey,
} from './survey-flow.js';
import { evaluateSurveyAutomation } from './calculated-fields.js';

export type AnswerValidationMode = 'enforce' | 'monitor' | 'off';

export const getAnswerValidationMode = (env: NodeJS.ProcessEnv = process.env): AnswerValidationMode => {
  const raw = env.SERVER_ANSWER_VALIDATION?.trim().toLowerCase();
  if (raw === 'monitor' || raw === 'off') return raw;
  return 'enforce';
};

export interface SubmissionIssue {
  questionId: string;
  message: string;
}

export interface SubmissionCheck {
  ok: boolean;
  /** HTTP status to answer with when `ok` is false. */
  status?: 400 | 422;
  code?: 'INVALID_ANSWERS' | 'VALIDATION_FAILED' | 'COMPLETION_DISABLED';
  message?: string;
  issues: SubmissionIssue[];
  /** Answers to store: stale / unknown / hidden answers removed, duplicates collapsed (last one wins). */
  answers: Array<{ questionId: string; value: unknown }>;
  dropped: { unknown: number; inactive: number; duplicate: number };
}

export const MAX_ANSWER_ENTRIES = 5000;
export const MAX_ANSWER_STRING_LENGTH = 200_000;
const MAX_ARRAY_ITEMS = 1000;
const MAX_QUESTION_ID_LENGTH = 200;
const MAX_FILES_PER_ANSWER = 50;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_ALLOWED_PATTERN = /^\+?[0-9\s().-]+$/;

const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isString = (value: unknown): value is string => typeof value === 'string';
const isStringArray = (value: unknown): value is string[] => (
  Array.isArray(value) && value.length <= MAX_ARRAY_ITEMS && value.every(isString)
);

/** True when `value` has one of the shapes the respondent app can produce. */
export const isWellFormedAnswerValue = (value: unknown): boolean => {
  if (value === null || value === undefined) return true;
  if (isString(value)) return value.length <= MAX_ANSWER_STRING_LENGTH || value.startsWith('data:');
  if (isFiniteNumber(value)) return true;
  if (Array.isArray(value)) return isStringArray(value);
  if (!isRecord(value)) return false;

  switch (value.kind) {
    case 'ranking':
      return isStringArray(value.orderedOptionIds);
    case 'matrix':
      return isRecord(value.selections)
        && Object.keys(value.selections).length <= MAX_ARRAY_ITEMS
        && Object.values(value.selections).every(isString);
    case 'fileUpload':
      return Array.isArray(value.files)
        && value.files.length <= MAX_FILES_PER_ANSWER
        && value.files.every((file) => isRecord(file) && isString(file.name) && isString(file.dataUrl));
    case 'signature':
      return isString(value.dataUrl);
    case 'verification':
      return typeof value.verified === 'boolean';
    case 'payment':
      return typeof value.confirmed === 'boolean';
    default:
      return false;
  }
};

const isAnswerEmpty = (value: unknown): boolean => {
  if (value === undefined || value === null) return true;
  if (isRecord(value)) {
    switch (value.kind) {
      case 'fileUpload': return !Array.isArray(value.files) || value.files.length === 0;
      case 'signature': return asString(value.dataUrl).trim() === '';
      case 'verification': return !value.verified;
      case 'payment': return !value.confirmed;
      default: return isEmptyValue(value);
    }
  }
  return isEmptyValue(value);
};

const parseNpsScore = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isInteger(value)) {
    return value >= 0 && value <= 10 ? value : null;
  }
  if (typeof value === 'string' && /^\d{1,2}$/.test(value.trim())) {
    const score = Number(value.trim());
    return score >= 0 && score <= 10 ? score : null;
  }
  return null;
};

type Question = Record<string, unknown>;

const numericLimit = (value: unknown): number | undefined => (isFiniteNumber(value) ? value : undefined);

/** `yyyy-MM-dd` that is a real calendar day (mirror of `parseDateValue`). */
const isRealIsoDate = (value: string): boolean => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

/** `H:mm` / `HH:mm` 24h (mirror of `parseTimeValue`). */
const isValidTime = (value: string): boolean => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return false;
  return Number(match[1]) <= 23 && Number(match[2]) <= 59;
};

const validateNumber = (question: Question, value: unknown): string | null => {
  if (question.inputType !== 'number' || isAnswerEmpty(value)) return null;
  if (!isString(value) && !isFiniteNumber(value)) return 'Enter a valid number.';

  const raw = String(value).trim();
  if (!/^-?\d+(\.\d+)?$/.test(raw)) return 'Enter a valid number.';
  const numeric = Number(raw);
  if (!Number.isFinite(numeric)) return 'Enter a valid number.';

  const min = numericLimit(question.minValue);
  const max = numericLimit(question.maxValue);
  if (min !== undefined && max !== undefined && (numeric < min || numeric > max)) {
    return `Enter a number between ${min} and ${max}.`;
  }
  if (min !== undefined && numeric < min) return `Enter a number of at least ${min}.`;
  if (max !== undefined && numeric > max) return `Enter a number no greater than ${max}.`;
  return null;
};

const validateText = (question: Question, value: unknown): string | null => {
  if (question.type !== 'text' || question.inputType === 'number') return null;
  if (!isString(value) || value.trim() === '') return null;

  const text = value.trim();
  const minLength = numericLimit(question.minLength);
  const maxLength = numericLimit(question.maxLength);
  if (minLength !== undefined && minLength > 0 && text.length < minLength) {
    return `Enter at least ${minLength} characters.`;
  }
  if (maxLength !== undefined && maxLength > 0 && text.length > maxLength) {
    return `Enter no more than ${maxLength} characters.`;
  }

  switch (question.inputType) {
    case 'email':
      return EMAIL_PATTERN.test(text) ? null : 'Please enter a valid email address.';
    case 'tel': {
      const digits = text.replace(/\D/g, '');
      return PHONE_ALLOWED_PATTERN.test(text) && digits.length >= 7 && digits.length <= 15
        ? null
        : 'Please enter a valid phone number.';
    }
    case 'url':
      try {
        const parsed = new URL(text);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:'
          ? null
          : 'Enter a valid URL starting with http:// or https://.';
      } catch {
        return 'Enter a valid URL starting with http:// or https://.';
      }
    case 'date': {
      if (!isRealIsoDate(text)) return 'Enter a valid date.';
      const minDate = typeof question.minDate === 'string' ? question.minDate : '';
      const maxDate = typeof question.maxDate === 'string' ? question.maxDate : '';
      if (minDate && text < minDate) return `Date must be on or after ${minDate}.`;
      if (maxDate && text > maxDate) return `Date must be on or before ${maxDate}.`;
      return null;
    }
    case 'dateRange': {
      const [from, to] = text.split('/');
      if (!from || !to || !isRealIsoDate(from) || !isRealIsoDate(to)) return 'Select both a start and an end date.';
      if (to < from) return 'End date must be on or after the start date.';
      const minDate = typeof question.minDate === 'string' ? question.minDate : '';
      const maxDate = typeof question.maxDate === 'string' ? question.maxDate : '';
      if (minDate && (from < minDate || to < minDate)) return `Dates must be on or after ${minDate}.`;
      if (maxDate && (from > maxDate || to > maxDate)) return `Dates must be on or before ${maxDate}.`;
      return null;
    }
    case 'time': {
      if (!isValidTime(text)) return 'Enter a valid time, for example 2:30 PM.';
      const normalized = text.length === 4 ? `0${text}` : text;
      const minTime = typeof question.minTime === 'string' ? question.minTime : '';
      const maxTime = typeof question.maxTime === 'string' ? question.maxTime : '';
      if (minTime && normalized < minTime) return `Time must be ${minTime} or later.`;
      if (maxTime && normalized > maxTime) return `Time must be ${maxTime} or earlier.`;
      return null;
    }
    default:
      return null;
  }
};

const optionCount = (question: Question): number => (Array.isArray(question.options) ? question.options.length : 0);

/** Mirror of `validateRequiredAnswer` (+ NPS follow-up check of `getFirstValidationError`). */
const validateQuestion = (question: Question, answers: Record<string, unknown>): string | null => {
  const id = asString(question.id);
  const value = answers[id];
  const required = question.isRequired === true;

  if (question.type === 'nps') {
    if (isAnswerEmpty(value)) {
      if (required) return 'Please choose a score from 0 to 10.';
    } else if (parseNpsScore(value) === null) {
      return 'Please choose a score from 0 to 10.';
    }

    const followUp = isRecord(question.npsFollowUp) ? question.npsFollowUp : null;
    if (followUp && followUp.enabled === true && followUp.required === true && parseNpsScore(value) !== null) {
      if (isAnswerEmpty(answers[`${id}${FOLLOW_UP_SUFFIX}`])) return 'Please tell us why you chose this score.';
    }
    return null;
  }

  if (required) {
    if (isAnswerEmpty(value)) {
      if (question.type === 'recaptcha') return 'Please complete the verification step.';
      if (question.type === 'payment') return 'Please confirm the payment step.';
      return 'This field is required.';
    }
    if (question.type === 'matrix' && isRecord(value) && value.kind === 'matrix') {
      const answeredRows = isRecord(value.selections) ? Object.keys(value.selections).length : 0;
      if (answeredRows < optionCount(question)) return 'Please answer each row.';
    }
    if (question.type === 'ranking' && isRecord(value) && value.kind === 'ranking') {
      const ordered = Array.isArray(value.orderedOptionIds) ? value.orderedOptionIds.length : 0;
      if (ordered < optionCount(question)) return 'Please complete the ranking.';
    }
  }

  return validateNumber(question, value) ?? validateText(question, value);
};

const fail = (
  status: 400 | 422,
  code: NonNullable<SubmissionCheck['code']>,
  message: string,
  issues: SubmissionIssue[] = [],
  dropped: SubmissionCheck['dropped'] = { unknown: 0, inactive: 0, duplicate: 0 },
): SubmissionCheck => ({ ok: false, status, code, message, issues, answers: [], dropped });

/** Validates and cleans the answers of a final (non-partial, non-terminated) submission. */
export const checkFinalSubmission = (
  survey: { questions?: unknown; computedFields?: unknown; automationRules?: unknown },
  answersInput: unknown,
  metadata?: unknown,
): SubmissionCheck => {
  const input = answersInput === undefined || answersInput === null ? [] : answersInput;

  // 1. Envelope and shape.
  if (!Array.isArray(input)) {
    return fail(400, 'INVALID_ANSWERS', 'Answers must be a list.');
  }
  if (input.length > MAX_ANSWER_ENTRIES) {
    return fail(400, 'INVALID_ANSWERS', 'Too many answers.');
  }
  for (const entry of input) {
    if (!isRecord(entry) || !isString(entry.questionId) || entry.questionId.length === 0
      || entry.questionId.length > MAX_QUESTION_ID_LENGTH) {
      return fail(400, 'INVALID_ANSWERS', 'Every answer needs a question id.');
    }
    if (!isWellFormedAnswerValue(entry.value)) {
      return fail(400, 'INVALID_ANSWERS', 'An answer has an unsupported format.');
    }
  }

  // 2. Collapse duplicates (last one wins).
  const dropped = { unknown: 0, inactive: 0, duplicate: 0 };
  const byQuestion = new Map<string, unknown>();
  (input as Array<{ questionId: string; value: unknown }>).forEach((entry) => {
    if (byQuestion.has(entry.questionId)) dropped.duplicate += 1;
    byQuestion.delete(entry.questionId);
    byQuestion.set(entry.questionId, entry.value);
  });

  // 3. Walk the survey for these answers.
  const walk = walkSurvey(survey, [...byQuestion.entries()].map(([questionId, value]) => ({ questionId, value })));
  const hiddenFields = isRecord(metadata) && isRecord(metadata.hiddenFields)
    ? Object.fromEntries(Object.entries(metadata.hiddenFields).filter((entry): entry is [string, string] => typeof entry[1] === 'string'))
    : {};
  const automation = evaluateSurveyAutomation(survey, [...byQuestion.entries()].map(([questionId, value]) => ({ questionId, value })), hiddenFields);
  const byId = new Map(walk.questions.map((question) => [asString(question.id), question]));
  const activeIds = new Set<string>();
  walk.activeQuestionIds.forEach((id) => {
    const question = byId.get(id);
    if (!question || isPageBreak(question) || isSystemField(question) || question.type === 'content') return;
    if (automation.questionVisibility[id] === false) return;
    if (walk.visibility.get(id) !== false && walk.enabled.get(id) !== false) activeIds.add(id);
  });

  // 4. Keep only answers that belong to the walked path (system fields are kept as before).
  const kept: Array<{ questionId: string; value: unknown }> = [];
  byQuestion.forEach((value, key) => {
    const baseId = key.endsWith(FOLLOW_UP_SUFFIX) ? key.slice(0, -FOLLOW_UP_SUFFIX.length) : key;
    const question = byId.get(baseId);
    if (!question) {
      dropped.unknown += 1;
      return;
    }
    if (isSystemField(question)) {
      kept.push({ questionId: key, value });
      return;
    }
    if (!activeIds.has(baseId)) {
      dropped.inactive += 1;
      return;
    }
    if (key !== baseId && question.type !== 'nps') {
      dropped.unknown += 1;
      return;
    }
    if (value === null || value === undefined) return;
    kept.push({ questionId: key, value });
  });

  // 5. Required + format validation of the active questions.
  const keptMap = answersToMap(kept);
  const issues: SubmissionIssue[] = [];
  // `require_answer` actions of matching rules make their target mandatory (mirror of the client).
  const logicRequired = new Set<string>();
  walk.questions.forEach((question) => {
    if (!hasConditionRule(question.logic) || !ruleMatches(question.logic as Record<string, unknown>, keptMap)) return;
    actionsOf(question.logic as Record<string, unknown>).forEach((action) => {
      const targetId = asString(action.targetId);
      if (action.type === 'require_answer' && targetId) logicRequired.add(targetId);
    });
  });
  Object.entries(automation.questionRequired).forEach(([id, required]) => {
    if (required) logicRequired.add(id);
  });
  walk.questions.forEach((question) => {
    const id = asString(question.id);
    if (!activeIds.has(id)) return;
    const message = validateQuestion(
      logicRequired.has(id) && question.isRequired !== true ? { ...question, isRequired: true } : question,
      keptMap,
    );
    if (message) issues.push({ questionId: id, message });
  });
  if (issues.length > 0) {
    return fail(422, 'VALIDATION_FAILED', issues[0].message, issues, dropped);
  }

  // 6. A matching `disable_completion` rule blocks the final submit.
  const completionBlocked = walk.questions.some((question) => (
    hasConditionRule(question.logic)
    && actionsOf(question.logic as Record<string, unknown>).some((action) => action.type === 'disable_completion')
    && ruleMatches(question.logic as Record<string, unknown>, keptMap)
  ));
  if (completionBlocked || automation.completionDisabled) {
    return fail(422, 'COMPLETION_DISABLED', 'Based on your answers this survey cannot be submitted.', [], dropped);
  }

  return { ok: true, issues: [], answers: kept, dropped };
};
