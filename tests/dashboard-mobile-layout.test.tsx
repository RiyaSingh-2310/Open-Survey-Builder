import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import Dashboard from '@/features/dashboard/pages/Dashboard';

vi.mock('@/hooks/useSurveyData', () => ({
  useSurveyData: () => ({
    surveyData: {
      folders: [],
      unorganizedSurveys: [
        {
          id: 'survey-long',
          name: 'Demo 01 – Introduction & General Information',
          createdAt: '2026-04-01T10:00:00.000Z',
        },
      ],
    },
    isLoading: false,
    error: null,
    createSurvey: vi.fn(),
  }),
}));

vi.mock('@/hooks/useActiveUsers', () => ({
  useActiveUsers: () => ({ activeUsers: [] }),
}));

vi.mock('@/features/survey-editor/components/SurveySidebar', () => ({
  SurveySidebar: () => <div>Sidebar</div>,
}));

vi.mock('@/features/survey-editor/components/SurveyNavigationHeader', () => ({
  SurveyNavigationHeader: () => <div>Header</div>,
}));

vi.mock('@/features/dashboard/hooks/useDashboardAnalytics', () => ({
  useDashboardAnalytics: () => ({
    data: {
      generatedAt: '2026-12-24T00:00:00.000Z',
      totals: {
        surveys: 1,
        published: 1,
        drafts: 0,
        responses: 9,
        partial: 0,
        terminated: 0,
        responsesLast7Days: 9,
        responsesPrevious7Days: 0,
        responsesLast30Days: 9,
        responsesChangePercent: null,
        averagePerPublishedSurvey: 9,
        views: 12,
        starts: 10,
        completionRate: 90,
      },
      responsesPerDay: [{ day: '2026-12-24', count: 9 }],
      statusBreakdown: [{ status: 'submitted', count: 9 }],
      responseCounts: { 'survey-long': 9 },
      topSurveys: [
        {
          id: 'survey-long',
          name: 'Demo 01 – Introduction & General Information',
          isPublished: true,
          responses: 9,
          responsesLast7Days: 9,
          lastResponseAt: '2026-12-24T00:00:00.000Z',
        },
      ],
      recentResponses: [
        {
          id: 'response-1',
          surveyId: 'survey-long',
          surveyName: 'Demo 01 – Introduction & General Information',
          status: 'submitted',
          submittedAt: '2026-12-24T00:00:00.000Z',
          respondent: null,
        },
      ],
      recentSurveys: [],
    },
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  };
});

describe('dashboard mobile layout', () => {
  it('lets the dashboard column and long survey rows shrink instead of widening the page', () => {
    const queryClient = new QueryClient();
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <Dashboard />
        </QueryClientProvider>
      </MemoryRouter>,
    );

    expect(html).toContain('flex min-w-0 flex-1 flex-col bg-background');
    expect(html).toContain('min-w-0 flex-1 overflow-x-hidden overflow-y-auto');
    expect(html).toContain('data-testid="top-surveys"');
    expect(html).toContain('min-w-0 rounded-xl border border-border/70 bg-card');
    expect(html).toContain('Demo 01 – Introduction &amp; General Information');
  });
});
