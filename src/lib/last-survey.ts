const LAST_SURVEY_STORAGE_KEY = 'sb_last_survey_id';

export const rememberLastSurveyId = (surveyId: string | undefined | null) => {
  if (!surveyId) return;
  try {
    localStorage.setItem(LAST_SURVEY_STORAGE_KEY, surveyId);
  } catch {
    // ignore storage failures
  }
};

export const getLastSurveyId = (): string | null => {
  try {
    return localStorage.getItem(LAST_SURVEY_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const buildAccountSettingsPath = (surveyId: string) => (
  `/survey/${surveyId}?tab=settings#account`
);
