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
import { SidebarProvider } from '@/components/ui/sidebar';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const { surveyData, isLoading, error } = useSurveyData();
  const { activeUsers } = useActiveUsers(undefined);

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
              <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
              <p className="text-muted-foreground mb-6">
                Manage your surveys and keep track of publishing status.
              </p>

              {(() => {
                const folderSurveys = surveyData?.folders.flatMap((folder) => folder.surveys) ?? [];
                const unorganized = surveyData?.unorganizedSurveys ?? [];
                const allSurveys = [...folderSurveys, ...unorganized];
                const published = allSurveys.filter((survey) => survey.isPublished).length;
                const drafts = allSurveys.length - published;

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                    <div className="rounded-xl border border-border/70 bg-card px-5 py-4">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">Total surveys</p>
                      <p className="mt-1 text-2xl font-semibold">{allSurveys.length}</p>
                    </div>
                    <div className="rounded-xl border border-border/70 bg-card px-5 py-4">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">Published</p>
                      <p className="mt-1 text-2xl font-semibold">{published}</p>
                    </div>
                    <div className="rounded-xl border border-border/70 bg-card px-5 py-4">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">Drafts</p>
                      <p className="mt-1 text-2xl font-semibold">{drafts}</p>
                    </div>
                  </div>
                );
              })()}
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Folder Cards */}
                {surveyData?.folders.map((folder) => (
                  <FolderCard key={folder.id} folder={folder} />
                ))}
                
                {/* Unorganized Survey Cards */}
                {surveyData?.unorganizedSurveys.map((survey) => (
                  <SurveyCard key={survey.id} survey={survey} />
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
