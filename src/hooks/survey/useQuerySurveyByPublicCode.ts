import { useQuery } from '@tanstack/react-query';

import { debugLog } from '@/lib/logger';
import { apiFetch } from '@/lib/api';
import { Survey } from '@/types/survey';
import { dbSurveyToSurvey } from '@/utils/type-mappers';
import { DbSurvey } from '@/types/database';
import {
  buildPublicFormAccessHeaders,
  getStoredPublicFormAccessToken,
} from '@/features/survey-response/lib/public-form-access';

/**
 * Custom hook to fetch a survey by its public code.
 */
export function useQuerySurveyByPublicCode(publicCode: string, isPreviewMode = false) {
  debugLog(`Fetching survey with public code: ${publicCode}, preview mode: ${isPreviewMode}`);

  return useQuery({
    queryKey: ['survey', 'public', publicCode, isPreviewMode],
    queryFn: async () => {
      if (!publicCode) {
        throw new Error('Public code is required');
      }

      const data = await apiFetch(`/surveys/public/${publicCode}`, {
        headers: buildPublicFormAccessHeaders(getStoredPublicFormAccessToken(publicCode)),
      }) as DbSurvey;

      const convertedSurvey: Survey = dbSurveyToSurvey(data);
      const result: Survey = {
        ...convertedSurvey,
        ...(typeof data.settings === 'object' && data.settings !== null ? { settings: data.settings as Survey['settings'] } : {}),
        ...(typeof data.publicAccessState === 'object' && data.publicAccessState !== null
          ? { publicAccessState: data.publicAccessState as Survey['publicAccessState'] }
          : {}),
      };
      return result;
    },
    enabled: Boolean(publicCode) && !isPreviewMode,
    // A missing / unpublished / password-protected survey will not appear by asking again: show the answer at once
    // instead of retrying 4xx responses for several seconds. Network and 5xx errors still retry.
    retry: (failureCount, error) => {
      const status = (error as { status?: number }).status;
      return !(typeof status === 'number' && status >= 400 && status < 500) && failureCount < 2;
    },
    // The survey definition must not change underneath someone who is answering it: no refetch on tab focus,
    // reconnect or remount, so the page never re-renders from fresh data (or resets) mid-survey.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  });
}
