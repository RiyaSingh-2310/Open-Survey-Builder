import { useQuery } from '@tanstack/react-query';

import { apiFetch } from '@/lib/api';
import { dbSurveyResponseToSurveyResponse } from '@/utils/type-mappers';
import { DbSurveyResponse } from '@/types/database';

export function useQuerySurveyResponses(
  surveyId: string | undefined,
  options: { includeTerminated?: boolean; enabled?: boolean } = {},
) {
  const includeTerminated = options.includeTerminated === true;
  return useQuery({
    queryKey: includeTerminated ? ['surveyResponses', surveyId, 'withTerminated'] : ['surveyResponses', surveyId],
    queryFn: async () => {
      if (!surveyId) {
        return [];
      }

      const query = includeTerminated ? '?includeTerminated=true&includePartial=true' : '';
      const data = await apiFetch(`/surveys/${surveyId}/responses${query}`) as DbSurveyResponse[];
      return (data || []).map((item) => dbSurveyResponseToSurveyResponse(item));
    },
    enabled: Boolean(surveyId) && options.enabled !== false,
  });
}
