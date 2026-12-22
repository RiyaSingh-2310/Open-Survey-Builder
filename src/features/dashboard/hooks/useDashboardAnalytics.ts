import { useQuery } from '@tanstack/react-query';

import { apiFetch } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';

export interface DashboardAnalytics {
  generatedAt: string;
  totals: {
    surveys: number;
    published: number;
    drafts: number;
    responses: number;
    partial: number;
    terminated: number;
    responsesLast7Days: number;
    responsesPrevious7Days: number;
    responsesLast30Days: number;
    responsesChangePercent: number | null;
    averagePerPublishedSurvey: number;
    views: number;
    starts: number;
    completionRate: number | null;
  };
  responsesPerDay: Array<{ day: string; count: number }>;
  statusBreakdown: Array<{ status: 'submitted' | 'partial' | 'terminated' | string; count: number }>;
  responseCounts: Record<string, number>;
  topSurveys: Array<{
    id: string;
    name: string;
    isPublished: boolean;
    responses: number;
    responsesLast7Days: number;
    lastResponseAt: string | null;
  }>;
  recentResponses: Array<{
    id: string;
    surveyId: string;
    surveyName: string;
    status: string;
    submittedAt: string;
    respondent: string | null;
  }>;
  recentSurveys: Array<{ id: string; name: string; isPublished: boolean; updatedAt: string }>;
}

export const DASHBOARD_ANALYTICS_KEY = 'dashboardAnalytics';

/** Real, database-backed dashboard KPIs for the signed-in user (days are bucketed in the browser's time zone). */
export function useDashboardAnalytics() {
  const { user } = useAuth();
  return useQuery({
    queryKey: [DASHBOARD_ANALYTICS_KEY, user?.id],
    queryFn: async () => (
      await apiFetch(`/surveys/analytics/overview?tzOffset=${new Date().getTimezoneOffset()}`)
    ) as DashboardAnalytics,
    enabled: Boolean(user?.id),
    staleTime: 30_000,
  });
}
