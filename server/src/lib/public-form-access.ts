import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';

interface PublicFormAccessTokenPayload extends jwt.JwtPayload {
  publicCode: string;
  scope: string;
  surveyId: string;
}

type JsonRecord = Record<string, unknown>;

const PUBLIC_FORM_ACCESS_SCOPE = 'public-form-access';
export const PUBLIC_FORM_ACCESS_HEADER = 'x-form-access-token';
const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$/;

const isJsonRecord = (value: unknown): value is JsonRecord => (
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value)
);

const cloneJson = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const getSettingsRecord = (surveyOrSettings: { settings?: unknown } | unknown): JsonRecord | undefined => {
  const rawValue = isJsonRecord(surveyOrSettings)
    && Object.prototype.hasOwnProperty.call(surveyOrSettings, 'settings')
    ? surveyOrSettings.settings
    : surveyOrSettings;

  return isJsonRecord(rawValue) ? cloneJson(rawValue) : undefined;
};

const getAccessRecord = (settings: JsonRecord | undefined): JsonRecord | undefined => {
  const access = settings?.access;
  return isJsonRecord(access) ? access : undefined;
};

const getPasswordProtectionRecord = (settings: JsonRecord | undefined): JsonRecord | undefined => {
  const access = getAccessRecord(settings);
  const passwordProtection = access?.passwordProtection;
  return isJsonRecord(passwordProtection) ? passwordProtection : undefined;
};

const readTrimmedString = (value: unknown) => (
  typeof value === 'string' ? value.trim() : ''
);

const looksLikeBcryptHash = (value: string) => BCRYPT_HASH_PATTERN.test(value);

const safeEqualStrings = (left: string, right: string) => {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return timingSafeEqual(leftBuffer, rightBuffer);
};

const getLegacyPlainPassword = (passwordProtection: JsonRecord | undefined) => {
  const legacyPassword = readTrimmedString(passwordProtection?.password);
  if (legacyPassword) {
    return legacyPassword;
  }

  const maybePlainHash = readTrimmedString(passwordProtection?.passwordHash);
  if (maybePlainHash && !looksLikeBcryptHash(maybePlainHash)) {
    return maybePlainHash;
  }

  return '';
};

const hasStoredFormPassword = (passwordProtection: JsonRecord | undefined) => {
  const passwordHash = readTrimmedString(passwordProtection?.passwordHash);
  return Boolean(passwordHash || getLegacyPlainPassword(passwordProtection));
};

export const prepareSurveySettingsForStorage = async (
  existingSettings: unknown,
  incomingSettings: unknown,
) => {
  if (!isJsonRecord(incomingSettings)) {
    return incomingSettings;
  }

  const nextSettings = cloneJson(incomingSettings);
  const passwordProtection = getPasswordProtectionRecord(nextSettings);

  if (!passwordProtection) {
    return nextSettings;
  }

  const existingPasswordProtection = getPasswordProtectionRecord(getSettingsRecord(existingSettings));
  const plainPassword = readTrimmedString(passwordProtection.password);
  const existingPasswordHash = readTrimmedString(existingPasswordProtection?.passwordHash);
  const existingLegacyPassword = getLegacyPlainPassword(existingPasswordProtection);

  delete passwordProtection.password;
  delete passwordProtection.hasPassword;

  if (!passwordProtection.enabled) {
    delete passwordProtection.passwordHash;
    return nextSettings;
  }

  if (plainPassword.length > 0) {
    passwordProtection.passwordHash = await bcrypt.hash(plainPassword, 10);
    return nextSettings;
  }

  if (existingPasswordHash && looksLikeBcryptHash(existingPasswordHash)) {
    passwordProtection.passwordHash = existingPasswordHash;
    return nextSettings;
  }

  if (existingLegacyPassword) {
    // Compatibility upgrade: hash previously stored plaintext without requiring re-entry.
    passwordProtection.passwordHash = await bcrypt.hash(existingLegacyPassword, 10);
    return nextSettings;
  }

  const incomingHash = readTrimmedString(passwordProtection.passwordHash);
  if (incomingHash && looksLikeBcryptHash(incomingHash)) {
    passwordProtection.passwordHash = incomingHash;
    return nextSettings;
  }

  delete passwordProtection.passwordHash;
  return nextSettings;
};

export const sanitizeSurveyForClient = <T extends Record<string, unknown>>(
  survey: T,
  options: {
    locked?: boolean;
    closed?: boolean;
    closedTitle?: string;
    closedDescription?: string;
    closedReason?: 'closed' | 'quota';
  } = {},
) => {
  const nextSurvey = {
    ...survey,
  } as T & {
    publicAccessState?: {
      passwordRequired?: boolean;
      isClosed?: boolean;
      closedTitle?: string;
      closedDescription?: string;
      closedReason?: 'closed' | 'quota';
    };
    questions?: unknown[];
    settings?: unknown;
  };

  const settings = getSettingsRecord(survey);

  if (settings) {
    const passwordProtection = getPasswordProtectionRecord(settings);

    if (passwordProtection) {
      const hasPassword = hasStoredFormPassword(passwordProtection);
      delete passwordProtection.passwordHash;
      delete passwordProtection.password;
      passwordProtection.hasPassword = hasPassword;
    }

    nextSurvey.settings = settings as unknown;
  }

  const publicAccessState: {
    passwordRequired?: boolean;
    isClosed?: boolean;
    closedTitle?: string;
    closedDescription?: string;
    closedReason?: 'closed' | 'quota';
  } = {
    ...(nextSurvey.publicAccessState || {}),
  };

  if (options.locked) {
    nextSurvey.questions = [];
    publicAccessState.passwordRequired = true;
  }

  if (options.closed) {
    publicAccessState.isClosed = true;
    if (options.closedReason) {
      publicAccessState.closedReason = options.closedReason;
    }
    if (options.closedTitle) {
      publicAccessState.closedTitle = options.closedTitle;
    }
    if (options.closedDescription) {
      publicAccessState.closedDescription = options.closedDescription;
    }
  }

  if (Object.keys(publicAccessState).length > 0) {
    nextSurvey.publicAccessState = publicAccessState;
  }

  return nextSurvey;
};

export const isSurveyPasswordProtected = (survey: { settings?: unknown }) => {
  const passwordProtection = getPasswordProtectionRecord(getSettingsRecord(survey));

  return Boolean(
    passwordProtection?.enabled
    && hasStoredFormPassword(passwordProtection),
  );
};

export const settingsNeedLegacyPasswordUpgrade = (settings: unknown) => {
  const passwordProtection = getPasswordProtectionRecord(getSettingsRecord(settings));
  if (!passwordProtection?.enabled) {
    return false;
  }

  const passwordHash = readTrimmedString(passwordProtection.passwordHash);
  if (passwordHash && looksLikeBcryptHash(passwordHash)) {
    return false;
  }

  return hasStoredFormPassword(passwordProtection);
};

export const createPublicFormAccessToken = (surveyId: string, publicCode: string) => (
  jwt.sign(
    {
      surveyId,
      publicCode,
      scope: PUBLIC_FORM_ACCESS_SCOPE,
    },
    config.jwtSecret,
    { expiresIn: '2h' },
  )
);

export const hasValidPublicFormAccessToken = (
  token: string | undefined,
  surveyId: string,
  publicCode: string | null | undefined,
) => {
  if (!token || !publicCode) {
    return false;
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as PublicFormAccessTokenPayload;

    return decoded.scope === PUBLIC_FORM_ACCESS_SCOPE
      && decoded.surveyId === surveyId
      && decoded.publicCode === publicCode;
  } catch {
    return false;
  }
};

export const getPublicFormAccessTokenFromRequest = (req: Pick<Request, 'body' | 'header'>) => {
  const headerToken = req.header(PUBLIC_FORM_ACCESS_HEADER);

  if (typeof headerToken === 'string' && headerToken.trim().length > 0) {
    return headerToken;
  }

  const bodyToken = req.body?.publicAccessToken;
  return typeof bodyToken === 'string' && bodyToken.trim().length > 0
    ? bodyToken
    : undefined;
};

export const verifyPublicFormPassword = async (
  survey: { settings?: unknown },
  password: string,
) => {
  const passwordProtection = getPasswordProtectionRecord(getSettingsRecord(survey));
  const passwordHash = readTrimmedString(passwordProtection?.passwordHash);
  const legacyPlainPassword = getLegacyPlainPassword(passwordProtection);
  const candidate = typeof password === 'string' ? password : '';

  if (passwordHash && looksLikeBcryptHash(passwordHash)) {
    return bcrypt.compare(candidate, passwordHash);
  }

  if (legacyPlainPassword) {
    return safeEqualStrings(candidate, legacyPlainPassword);
  }

  return false;
};
