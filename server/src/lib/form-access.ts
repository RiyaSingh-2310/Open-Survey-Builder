type JsonRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is JsonRecord => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);

export interface FormAccessDenial {
  status: 403 | 409;
  code: 'FORM_CLOSED' | 'RESPONSE_LIMIT_REACHED';
  message: string;
  title?: string;
  description?: string;
}

const getAccessSettings = (survey: { settings?: unknown }) => {
  if (!isRecord(survey.settings) || !isRecord(survey.settings.access)) {
    return null;
  }

  return survey.settings.access;
};

export const getFormClosedState = (
  survey: { settings?: unknown },
  now = new Date(),
): FormAccessDenial | null => {
  const access = getAccessSettings(survey);
  if (!access) {
    return null;
  }

  const closeAtRaw = typeof access.closeAt === 'string' ? access.closeAt : '';
  const closeAt = closeAtRaw ? new Date(closeAtRaw) : null;
  const isScheduledClosed = Boolean(
    closeAt &&
    !Number.isNaN(closeAt.getTime()) &&
    closeAt.getTime() <= now.getTime(),
  );
  const isManuallyClosed = access.isClosed === true;

  if (!isManuallyClosed && !isScheduledClosed) {
    return null;
  }

  const closedMessage = isRecord(access.closedMessage) ? access.closedMessage : {};
  const title = typeof closedMessage.title === 'string' && closedMessage.title.trim()
    ? closedMessage.title.trim()
    : 'This survey is currently closed.';
  const description = typeof closedMessage.description === 'string' && closedMessage.description.trim()
    ? closedMessage.description.trim()
    : 'This survey is not accepting responses right now.';

  return {
    status: 403,
    code: 'FORM_CLOSED',
    message: title,
    title,
    description,
  };
};

export const getMaxSubmissions = (survey: { settings?: unknown }): number | null => {
  const access = getAccessSettings(survey);
  if (!access) {
    return null;
  }

  const maxSubmissions = typeof access.maxSubmissions === 'number'
    ? access.maxSubmissions
    : Number(access.maxSubmissions);

  if (!Number.isFinite(maxSubmissions) || maxSubmissions <= 0) {
    return null;
  }

  return maxSubmissions;
};

export const getResponseLimitState = (
  survey: { settings?: unknown },
  submittedCount: number,
): FormAccessDenial | null => {
  const maxSubmissions = getMaxSubmissions(survey);
  if (maxSubmissions === null) {
    return null;
  }

  if (submittedCount < maxSubmissions) {
    return null;
  }

  return {
    status: 409,
    code: 'RESPONSE_LIMIT_REACHED',
    message: 'The survey has reached its response limit.',
    title: 'The survey has reached its response limit.',
    description: 'Thank you for your interest. No further responses can be accepted.',
  };
};

export const assertFormAcceptsResponses = async (
  survey: { settings?: unknown },
  countSubmitted: () => Promise<number>,
  now = new Date(),
): Promise<FormAccessDenial | null> => {
  const closed = getFormClosedState(survey, now);
  if (closed) {
    return closed;
  }

  const submittedCount = await countSubmitted();
  return getResponseLimitState(survey, submittedCount);
};
