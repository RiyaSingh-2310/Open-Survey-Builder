import type { SurveySettings } from '@/types/survey';
import { getSafeHttpUrl } from '@/lib/safe-url';

export const getEffectiveCompletionRedirect = (survey: {
  redirectUrl?: string;
  settings?: SurveySettings;
}) => {
  const settingsRedirect = survey.settings?.completion?.redirectUrl?.trim();
  const legacyRedirect = survey.redirectUrl?.trim() || '';
  const candidate = settingsRedirect || legacyRedirect;

  return getSafeHttpUrl(candidate) || '';
};

export const getClosedFormContent = (
  settings?: SurveySettings,
  now = new Date(),
) => {
  const access = settings?.access;

  if (!access) {
    return null;
  }

  const closeAt = access.closeAt ? new Date(access.closeAt) : null;
  const isScheduledClosed = Boolean(
    closeAt &&
    !Number.isNaN(closeAt.getTime()) &&
    closeAt.getTime() <= now.getTime(),
  );

  if (!access.isClosed && !isScheduledClosed) {
    return null;
  }

  const title = access.closedMessage?.title?.trim() || 'This survey is currently closed.';
  const description = access.closedMessage?.description?.trim()
    || 'This survey is not accepting responses right now.';

  return {
    title,
    description,
  };
};

export const getPublicAccessClosedContent = (survey?: {
  settings?: SurveySettings;
  publicAccessState?: {
    isClosed?: boolean;
    closedTitle?: string;
    closedDescription?: string;
  };
}) => {
  if (survey?.publicAccessState?.isClosed) {
    return {
      title: survey.publicAccessState.closedTitle?.trim() || 'This survey is currently closed.',
      description: survey.publicAccessState.closedDescription?.trim()
        || 'This survey is not accepting responses right now.',
    };
  }

  return getClosedFormContent(survey?.settings);
};
