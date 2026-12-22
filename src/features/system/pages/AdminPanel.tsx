import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { Check, X, Search, LogOut, Users, UserCheck, Clock, ShieldCheck, FileText, ClipboardList } from 'lucide-react';

import { apiFetch } from '@/lib/api';
import { useAuth } from '@/providers/AuthProvider';
import { useProfile } from '@/hooks/useProfile';
import { toast } from '@/components/ui/sonner';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useAccountActions } from '@/hooks/useAccountActions';
import { AdminUsersCard, ADMIN_USERS_QUERY_KEY, type AdminUser, type AdminUsersResponse } from '../components/AdminUsersCard';
import { getErrorMessage } from '@/lib/error-utils';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AdminSidebar } from '../components/AdminSidebar';
import { AccountSecurityCard } from '@/features/survey-editor/components/AccountSecurityCard';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface ProfileRequest {
  id: string;
  name: string | null;
  email: string | null;
  status: 'pending' | 'approved' | 'rejected';
  role: 'user' | 'admin';
  updatedAt: string | null;
}

type PendingAction = { id: string; name: string | null; email?: string | null; action: 'approved' | 'rejected' } | null;

type AuthProfile = {
  id: string;
  email: string | null;
  name: string | null;
  role: 'user' | 'admin' | string;
  status: string;
};

const AdminPanel = () => {
  const { user, signOut } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { logout } = useAccountActions();
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [search, setSearch] = useState('');
  const [accountSettingsOpen, setAccountSettingsOpen] = useState(false);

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

  const { data: pendingRequests, isLoading } = useQuery({
    queryKey: ['pendingRequests'],
    queryFn: async () => apiFetch('/auth/admin/pending'),
    enabled: isAdmin,
  });

  const { data: overview } = useQuery({
    queryKey: [ADMIN_USERS_QUERY_KEY, 'overview'],
    queryFn: async () => (await apiFetch('/auth/admin/users?pageSize=1')) as AdminUsersResponse,
    enabled: isAdmin,
  });

  const updateProfileStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'approved' | 'rejected' }) => {
      return apiFetch(`/auth/admin/profiles/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['pendingRequests'] });
      queryClient.invalidateQueries({ queryKey: [ADMIN_USERS_QUERY_KEY] });
      toast.success(`User ${variables.status === 'approved' ? 'approved' : 'rejected'} successfully`);
    },
    onError: (error: unknown) => {
      toast.error('Failed to update user status', { description: getErrorMessage(error) });
    },
  });

  const handleApprove = (id: string, name: string | null) => {
    setPendingAction({ id, name, action: 'approved' });
  };

  const handleReject = (id: string, name: string | null) => {
    setPendingAction({ id, name, action: 'rejected' });
  };

  const handleChangeUserStatus = (target: AdminUser, action: 'approved' | 'rejected') => {
    setPendingAction({ id: target.id, name: target.name || target.email, email: target.email, action });
  };

  const handleConfirmAction = () => {
    if (!pendingAction) return;
    updateProfileStatus.mutate({ id: pendingAction.id, status: pendingAction.action });
    setPendingAction(null);
  };

  const handleSwitchAccount = async () => {
    await signOut();
    navigate('/login', { replace: true, state: { from: '/admin' } });
  };

  if (authPending) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!isAdmin) {
    const signedInAs =
      authProfile?.email || profile?.email || user?.email || 'an unknown account';

    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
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
    <div className="flex min-h-screen w-full bg-background">
    <AdminSidebar onOpenSettings={() => setAccountSettingsOpen(true)} />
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

      <div className="mx-auto w-full max-w-7xl space-y-8 p-4 sm:p-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Administration</h1>
          <p className="text-muted-foreground">Review access requests, manage user accounts and see system-wide totals.</p>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" data-testid="admin-kpis">
          {[
            { label: 'Total users', value: overview?.counts.total, icon: Users },
            { label: 'Approved', value: overview?.counts.approved, icon: UserCheck },
            { label: 'Pending', value: overview?.counts.pending, icon: Clock },
            { label: 'Admins', value: overview?.counts.admins, icon: ShieldCheck },
            { label: 'Surveys', value: overview?.system.surveys, icon: FileText },
            { label: 'Responses', value: overview?.system.responses, icon: ClipboardList },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-xl border border-border/70 bg-card px-4 py-3">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
                <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
              </div>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{value === undefined ? '–' : value.toLocaleString()}</p>
            </div>
          ))}
        </div>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Pending Access Requests</CardTitle>
            <CardDescription>
              Review users who have recently signed up and are waiting for approval.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <LoadingSpinner className="py-12" />
            ) : (
              <>
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    placeholder="Search by name or email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div className="rounded-md border">
                  {(() => {
                    const q = search.toLowerCase();
                    const displayedRequests = (pendingRequests ?? []).filter((r: ProfileRequest) =>
                      !q || r.name?.toLowerCase().includes(q) || r.email?.toLowerCase().includes(q),
                    );
                    return !displayedRequests || displayedRequests.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        <Check className="h-12 w-12 mx-auto mb-4 opacity-10" />
                        <p>No pending access requests.</p>
                      </div>
                    ) : (
                      <>
                      <ul className="divide-y md:hidden" data-testid="pending-cards">
                        {displayedRequests.map((request: ProfileRequest) => (
                          <li key={request.id} className="space-y-3 p-4">
                            <div>
                              <p className="font-bold text-foreground">{request.name || 'Anonymous'}</p>
                              <p className="break-all text-sm text-muted-foreground">{request.email}</p>
                              <p className="mt-1 text-xs text-muted-foreground">
                                Requested {request.updatedAt ? new Date(request.updatedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A'}
                              </p>
                            </div>
                            <div className="flex items-center justify-end gap-2">
                              <Button size="sm" variant="destructive" onClick={() => handleReject(request.id, request.name)} disabled={updateProfileStatus.isPending} className="font-bold">
                                <X className="h-4 w-4 mr-1" /> Deny
                              </Button>
                              <Button size="sm" onClick={() => handleApprove(request.id, request.name)} disabled={updateProfileStatus.isPending} className="font-bold">
                                <Check className="h-4 w-4 mr-1" /> Approve
                              </Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                      <Table className="hidden md:table">
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            <TableHead className="font-bold">User Information</TableHead>
                            <TableHead className="font-bold">Status</TableHead>
                            <TableHead className="font-bold">Requested On</TableHead>
                            <TableHead className="text-right font-bold">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {displayedRequests.map((request: ProfileRequest) => (
                            <TableRow key={request.id} className="hover:bg-muted/30 transition-colors">
                              <TableCell>
                                <div className="flex flex-col">
                                  <span className="font-bold text-foreground">
                                    {request.name || 'Anonymous'}
                                  </span>
                                  <span className="text-sm text-muted-foreground">{request.email}</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant="secondary"
                                  className="font-bold bg-amber-100 text-amber-700 hover:bg-amber-200"
                                >
                                  {request.status}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-muted-foreground">
                                {request.updatedAt
                                  ? new Date(request.updatedAt).toLocaleDateString(undefined, {
                                      year: 'numeric',
                                      month: 'short',
                                      day: 'numeric',
                                    })
                                  : 'N/A'}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => handleReject(request.id, request.name)}
                                    disabled={updateProfileStatus.isPending}
                                    className="font-bold"
                                  >
                                    <X className="h-4 w-4 mr-1" /> Deny
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="default"
                                    onClick={() => handleApprove(request.id, request.name)}
                                    disabled={updateProfileStatus.isPending}
                                    className="font-bold"
                                  >
                                    <Check className="h-4 w-4 mr-1" /> Approve
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      </>
                    );
                  })()}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <AdminUsersCard
          currentUserId={user?.id}
          disabled={updateProfileStatus.isPending}
          onChangeStatus={handleChangeUserStatus}
        />
      </div>

      <AlertDialog
        open={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction?.action === 'approved' ? 'Approve' : 'Deny'} access for{' '}
              {pendingAction?.name || pendingAction?.email || 'this user'}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.action === 'approved'
                ? 'The user will be granted access and can log in immediately.'
                : 'The user will be denied access and cannot log in.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={
                pendingAction?.action === 'rejected'
                  ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                  : ''
              }
              onClick={handleConfirmAction}
            >
              {pendingAction?.action === 'approved' ? 'Approve' : 'Deny'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </div>
    <Dialog open={accountSettingsOpen} onOpenChange={setAccountSettingsOpen}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto" data-testid="admin-account-settings">
        <DialogHeader className="sr-only">
          <DialogTitle>Account settings</DialogTitle>
          <DialogDescription>Your profile, password and two-factor authentication.</DialogDescription>
        </DialogHeader>
        <AccountSecurityCard />
      </DialogContent>
    </Dialog>
    </SidebarProvider>
  );
};

export default AdminPanel;
