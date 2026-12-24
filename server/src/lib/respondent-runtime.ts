import { createHash } from 'node:crypto';

type JsonRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is JsonRecord => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\p{N}\s.'-]{0,79}$/u;

export type SubmissionRestrictionMode = 'multiple' | 'device' | 'email';

export const hashDeviceToken = (surveyId: string, token: string): string => (
  createHash('sha256').update(`osb-device:${surveyId}:${token}`).digest('hex')
);

export const hashEmailKey = (email: string): string => (
  createHash('sha256').update(`osb-email:${email.trim().toLowerCase()}`).digest('hex')
);

export const getSettingsRecord = (settings: unknown): JsonRecord => (
  isRecord(settings) ? settings : {}
);

export const getSubmissionRestriction = (survey: { settings?: unknown }): SubmissionRestrictionMode => {
  const access = getSettingsRecord(survey.settings).access;
  const mode = isRecord(access) ? access.submissionRestriction : undefined;
  return mode === 'device' || mode === 'email' ? mode : 'multiple';
};

export const getRespondentIdentityConfig = (survey: { settings?: unknown }) => {
  const identity = getSettingsRecord(survey.settings).respondentIdentity;
  const record = isRecord(identity) ? identity : {};
  // Existing surveys without this setting keep their previous submit contract.
  // The respondent UI still collects identity unless the owner turns it off.
  const configured = isRecord(getSettingsRecord(survey.settings).respondentIdentity);
  return {
    enabled: configured ? record.enabled !== false : false,
    nameRequired: record.nameRequired !== false,
    emailRequired: record.emailRequired !== false,
  };
};

export const readRespondentName = (body: JsonRecord, metadata: unknown): string | null => {
  if (typeof body.respondentName === 'string' && body.respondentName.trim()) {
    return body.respondentName.trim();
  }
  if (isRecord(metadata) && typeof metadata.respondentName === 'string' && metadata.respondentName.trim()) {
    return metadata.respondentName.trim();
  }
  return null;
};

export const readRespondentEmail = (body: JsonRecord, metadata: unknown): string | null => {
  if (typeof body.participantEmail === 'string' && body.participantEmail.trim()) {
    return body.participantEmail.trim();
  }
  if (isRecord(metadata) && typeof metadata.respondentEmail === 'string' && metadata.respondentEmail.trim()) {
    return metadata.respondentEmail.trim();
  }
  return null;
};

export const readDeviceToken = (metadata: unknown): string | null => {
  if (isRecord(metadata) && typeof metadata.deviceToken === 'string' && metadata.deviceToken.trim().length >= 16) {
    return metadata.deviceToken.trim();
  }
  return null;
};

export const validateRespondentIdentity = (
  survey: { settings?: unknown },
  name: string | null,
  email: string | null,
): string | null => {
  const config = getRespondentIdentityConfig(survey);
  if (!config.enabled) return null;
  if (config.nameRequired && !name) return 'Please enter your name.';
  if (name && (name.length < 2 || !NAME_PATTERN.test(name))) return 'Please enter a valid name.';
  if (config.emailRequired && !email) return 'Please enter your email address.';
  if (email && !EMAIL_PATTERN.test(email)) return 'Please enter a valid email address.';
  return null;
};

export const isSafeHttpUrl = (value: unknown): boolean => {
  if (typeof value !== 'string' || !value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const validateSurveyRuntimeSettings = (settings: unknown): string | null => {
  if (!isRecord(settings)) return null;
  const completion = isRecord(settings.completion) ? settings.completion : {};
  if (!isSafeHttpUrl(completion.redirectUrl) || !isSafeHttpUrl(completion.terminationRedirectUrl)) {
    return 'Redirect URLs must use http:// or https://.';
  }
  const access = isRecord(settings.access) ? settings.access : {};
  if (
    access.submissionRestriction !== undefined
    && access.submissionRestriction !== 'multiple'
    && access.submissionRestriction !== 'device'
    && access.submissionRestriction !== 'email'
  ) {
    return 'Choose a valid submission restriction.';
  }
  const randomization = isRecord(settings.questionRandomization) ? settings.questionRandomization : null;
  if (
    randomization
    && randomization.mode !== undefined
    && randomization.mode !== 'original'
    && randomization.mode !== 'all'
    && randomization.mode !== 'groups'
  ) {
    return 'Choose a valid question randomization mode.';
  }
  return null;
};
