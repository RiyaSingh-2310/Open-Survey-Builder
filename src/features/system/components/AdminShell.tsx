import React, { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';

import { apiFetch } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';
import { useProfile } from '@/hooks/useProfile';
import { useAccountActions } from '@/hooks/useAccountActions';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AdminSidebar } from './AdminSidebar';

type AuthProfile = {
  id: string;
  email: string | null;
  name: string | null;
  role: 'user' | 'admin' | string;
  status: string;
};

/**
 * Shared frame of every administrator page (Dashboard overview, Admin user management, Settings): it verifies the
 * role against the API (covering stale local storage), shows the access-denied / loading states, and renders the
 * sidebar and header around the page content.
 */
export const AdminShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, signOut } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  const navigate = useNavigate();
  const { logout } = useAccountActions();

  // Authoritative role check from the API (covers stale localStorage / missing role).
  const {
    data: authProfile,
    isLoading: authProfileLoading,
    isError: authProfileError,
    refetch: refetchAuthProfile,
  } = useQuery({
    queryKey: ['admin-auth-profile', user?.id],
    queryFn: async () => apiFetch('/auth/profile') as Promise<AuthProfile>,
    enabled: Boolean(user?.id),
    staleTime: 15_000,
    retry: 1,
  });

  const resolvedRole = useMemo(() => {
    if (authProfile?.role === 'admin' || authProfile?.role === 'user') {
      return authProfile.role;
    }
    if (profile?.role === 'admin' || profile?.role === 'user') {
      return profile.role;
    }
    if (user?.role === 'admin' || user?.role === 'user') {
      return user.role;
    }
    return null;
  }, [authProfile?.role, profile?.role, user?.role]);

  const isAdmin = resolvedRole === 'admin';
  const authPending = Boolean(user) && (authProfileLoading || profileLoading) && !isAdmin;

  useEffect(() => {
    if (authProfile?.role && user?.id && authProfile.role !== user.role) {
      // Keep local session role aligned with production profile.
      try {
        const raw = localStorage.getItem('sb_user');
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, unknown>;
          localStorage.setItem(
            'sb_user',
            JSON.stringify({
              ...parsed,
              role: authProfile.role,
              status: authProfile.status,
              email: authProfile.email,
              name: authProfile.name,
            }),
          );
        }
      } catch {
        // ignore storage sync failures
      }
    }
  }, [authProfile, user?.id, user?.role]);

  const handleSwitchAccount = async () => {
    await signOut();
    navigate('/login', { replace: true, state: { from: '/admin' } });
  };

  if (authPending) {
    return (
      <LoadingSpinner fullScreen />
    );
  }

  if (!isAdmin) {
    const signedInAs =
      authProfile?.email || profile?.email || user?.email || 'an unknown account';

    return (
      <div className="min-h-dvh bg-background flex items-center justify-center p-4">
        <div className="mx-auto max-w-md space-y-4 text-center">
          <h1 className="text-2xl font-bold">Access Denied</h1>
          <p className="text-muted-foreground">
            You do not have permission to view this page.
          </p>
          <p className="text-sm text-muted-foreground">
            Signed in as <span className="font-medium text-foreground">{signedInAs}</span>
            {resolvedRole ? (
              <>
                {' '}
                (role: <span className="font-medium text-foreground">{resolvedRole}</span>)
              </>
            ) : null}
            . Administrator access is required.
          </p>
          {authProfileError ? (
            <p className="text-sm text-destructive">
              Could not verify your role from the server.{' '}
              <button type="button" className="underline" onClick={() => void refetchAuthProfile()}>
                Retry
              </button>
            </p>
          ) : null}
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button variant="outline" asChild>
              <Link to="/dashboard">Back to Dashboard</Link>
            </Button>
            <Button onClick={() => void handleSwitchAccount()} className="gap-2">
              <LogOut className="h-4 w-4" />
              Sign out &amp; use admin account
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-dvh w-full bg-background">
        <AdminSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b bg-background/95 backdrop-blur sticky top-0 z-50">
          <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="md:hidden" />
              <span className="text-sm font-medium text-muted-foreground">Administration</span>
            </div>
            <div className="ml-auto flex min-w-0 items-center gap-3">
              <span
                className="hidden min-w-0 truncate text-sm text-muted-foreground sm:block"
                data-testid="admin-signed-in-as"
                title={authProfile?.email || user?.email || undefined}
              >
                {authProfile?.email || user?.email}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => void logout()}
                data-testid="admin-logout"
              >
                <LogOut className="h-4 w-4" />
                Log out
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl space-y-8 p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default AdminShell;
