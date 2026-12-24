import type { SurveySettings } from '@/types/survey';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\s.'-]{0,79}$/u;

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
