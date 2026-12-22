import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSurveyData } from '@/hooks/useSurveyData';
import { SurveyNavigationHeader } from '@/features/survey-editor/components/SurveyNavigationHeader';
import { SurveySidebar } from '@/features/survey-editor/components/SurveySidebar';
import { FolderCard } from '@/components/dashboard/FolderCard';
import { SurveyCard } from '@/components/dashboard/SurveyCard';
import { useActiveUsers } from '@/hooks/useActiveUsers';
import { useAuth } from '@/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { DashboardAnalytics, DashboardAnalyticsSkeleton } from '../components/DashboardAnalytics';
import { useDashboardAnalytics } from '../hooks/useDashboardAnalytics';
import { SidebarProvider } from '@/components/ui/sidebar';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const { surveyData, isLoading, error } = useSurveyData();
  const { activeUsers } = useActiveUsers(undefined);
  const analyticsQuery = useDashboardAnalytics();

  useEffect(() => {
    // Admins operate the Admin Portal by default; avoid survey-owner error states.
    if (isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [isAdmin, navigate]);

  if (isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md space-y-4 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Opening Admin Portal…</p>
          <Button asChild variant="outline">
            <Link to="/admin">Continue to Admin</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <SidebarProvider defaultOpen={true}>
        <div className="flex h-screen w-full">
          <SurveySidebar />
          <div className="flex-1 flex flex-col">
            <SurveyNavigationHeader activeUsers={activeUsers} />
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          </div>
        </div>
      </SidebarProvider>
    );
  }

  if (error) {
    return (
      <SidebarProvider defaultOpen={true}>
        <div className="flex h-screen w-full">
          <SurveySidebar />
          <div className="flex-1 flex flex-col">
            <SurveyNavigationHeader activeUsers={activeUsers} />
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center p-8 max-w-md text-destructive">
                <h2 className="text-2xl font-semibold mb-4">Error Loading Dashboard</h2>
                <p>{error instanceof Error ? error.message : 'An unexpected error occurred'}</p>
              </div>
            </div>
          </div>
        </div>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex h-screen w-full">
        <SurveySidebar />
        <div className="flex-1 flex flex-col bg-background">
          <SurveyNavigationHeader activeUsers={activeUsers} />
          <main className="flex-1 p-6 pt-20 overflow-y-auto" tabIndex={0} aria-label="Dashboard">
            <div className="max-w-7xl mx-auto">
              <h1 className="mb-2 text-3xl font-bold tracking-tight">Dashboard</h1>
              <p className="text-muted-foreground mb-6">
                Your surveys, response activity and key performance indicators in one place.
              </p>

              {(() => {
                const folderSurveys = surveyData?.folders.flatMap((folder) => folder.surveys) ?? [];
                const unorganized = surveyData?.unorganizedSurveys ?? [];
                const surveyNames = new Map([...folderSurveys, ...unorganized].map((survey) => [survey.id, survey.name]));

                if (analyticsQuery.data) {
                  return <DashboardAnalytics analytics={analyticsQuery.data} surveyNames={surveyNames} />;
                }
                if (analyticsQuery.isError) {
                  return (
                    <div
                      className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card px-5 py-4 text-sm"
                      role="alert"
                      data-testid="dashboard-analytics-error"
                    >
                      <span className="text-muted-foreground">Analytics are unavailable right now. Your surveys below are not affected.</span>
                      <Button variant="outline" size="sm" onClick={() => void analyticsQuery.refetch()}>Retry</Button>
                    </div>
                  );
                }
                return <DashboardAnalyticsSkeleton />;
              })()}

              <h2 className="mb-4 text-lg font-semibold">Your surveys</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Folder Cards */}
                {surveyData?.folders.map((folder) => (
                  <FolderCard key={folder.id} folder={folder} />
                ))}
                
                {/* Unorganized Survey Cards */}
                {surveyData?.unorganizedSurveys.map((survey) => (
                  <SurveyCard key={survey.id} survey={survey} responseCount={analyticsQuery.data ? (analyticsQuery.data.responseCounts[survey.id] ?? 0) : analyticsQuery.isError ? undefined : null} />
                ))}
              </div>

              {/* Empty state */}
              {(!surveyData?.folders.length && !surveyData?.unorganizedSurveys.length) && (
                <div className="text-center py-12">
                  <h3 className="text-lg font-medium text-muted-foreground mb-2">No surveys yet</h3>
                  <p className="text-muted-foreground">
                    Use New survey in the sidebar to start your first form.
                  </p>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Dashboard;
