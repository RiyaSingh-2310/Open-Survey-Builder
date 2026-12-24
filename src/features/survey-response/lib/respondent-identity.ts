import type { SurveySettings } from '@/types/survey';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\p{N}\s.'-]{0,79}$/u;

export interface RespondentIdentityConfig {
  enabled: boolean;
  nameRequired: boolean;
  emailRequired: boolean;
}

export const getRespondentIdentityConfig = (settings?: SurveySettings): RespondentIdentityConfig => ({
  enabled: settings?.respondentIdentity?.enabled !== false,
  nameRequired: settings?.respondentIdentity?.nameRequired !== false,
  emailRequired: settings?.respondentIdentity?.emailRequired !== false,
});

export const validateRespondentName = (value: string, required: boolean): string | null => {
  const trimmed = value.trim();
  if (!trimmed) {
    return required ? 'Please enter your name.' : null;
  }
  if (trimmed.length < 2) {
    return 'Please enter your name.';
  }
  if (!NAME_PATTERN.test(trimmed)) {
    return 'Please enter a valid name.';
  }
  return null;
};

export const validateRespondentEmail = (value: string, required: boolean): string | null => {
  const trimmed = value.trim();
  if (!trimmed) {
    return required ? 'Please enter your email address.' : null;
  }
  return EMAIL_PATTERN.test(trimmed) ? null : 'Please enter a valid email address.';
};

export type RestoredSurveyFlowState = 'identityName' | 'identityEmail' | 'questions';

export const isRespondentIdentityComplete = (
  config: RespondentIdentityConfig,
  name: string,
  email: string,
): boolean => {
  if (!config.enabled) return true;
  return validateRespondentName(name, config.nameRequired) === null
    && validateRespondentEmail(email, config.emailRequired) === null;
};

export const resolveRestoredFlowState = (input: {
  identityConfig: RespondentIdentityConfig;
  flowState?: string;
  respondentName?: string;
  respondentEmail?: string;
  currentQuestionId?: string;
  pageIndex?: number;
  answers?: Record<string, unknown>;
}): RestoredSurveyFlowState => {
  const name = input.respondentName || '';
  const email = input.respondentEmail || '';
  const identityComplete = isRespondentIdentityComplete(input.identityConfig, name, email);
  const hasAnswers = Object.keys(input.answers || {}).length > 0;
  const hasLaterPage = typeof input.pageIndex === 'number' && input.pageIndex > 0;
  const startedQuestions = input.flowState === 'questions'
    || hasAnswers
    || hasLaterPage
    || (!input.flowState && Boolean(input.currentQuestionId));

  if (input.identityConfig.enabled) {
    if (input.flowState === 'identityName') return 'identityName';
    if (input.flowState === 'identityEmail') return 'identityEmail';
    if (!identityComplete) {
      return validateRespondentName(name, input.identityConfig.nameRequired)
        ? 'identityName'
        : 'identityEmail';
    }
  }

  if (startedQuestions || identityComplete || !input.identityConfig.enabled) {
    return 'questions';
  }

  return 'identityName';
};
