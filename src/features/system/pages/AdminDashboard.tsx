import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, Clock, FileText, ShieldCheck, UserCheck, Users } from 'lucide-react';

import { apiFetch } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { AdminShell } from '../components/AdminShell';
import { ADMIN_USERS_QUERY_KEY, type AdminUser, type AdminUsersResponse } from '../components/AdminUsersCard';

/** How many accounts the Recent Users card lists. */
export const RECENT_USERS_COUNT = 5;

const STATUS_STYLES: Record<AdminUser['status'], string> = {
  approved: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100',
  pending: 'bg-amber-100 text-amber-700 hover:bg-amber-100',
  rejected: 'bg-rose-100 text-rose-700 hover:bg-rose-100',
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

/** Administrator Dashboard: system-wide totals and the five most recently registered users. */
const AdminDashboardContent = () => {
  const { data: overview } = useQuery({
    queryKey: [ADMIN_USERS_QUERY_KEY, 'overview'],
    queryFn: async () => (await apiFetch('/auth/admin/users?pageSize=1')) as AdminUsersResponse,
  });

  const { data: recent, isLoading, isError, error } = useQuery({
    queryKey: [ADMIN_USERS_QUERY_KEY, 'recent', RECENT_USERS_COUNT],
    queryFn: async () => (await apiFetch(`/auth/admin/users?page=1&pageSize=${RECENT_USERS_COUNT}`)) as AdminUsersResponse,
  });

  const recentUsers = (recent?.users ?? []).slice(0, RECENT_USERS_COUNT);

  return (
    <>
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">System-wide totals and the newest accounts.</p>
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

      <Card className="shadow-sm" data-testid="recent-users-card">
        <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <CardTitle>Recent Users</CardTitle>
            <CardDescription>The {RECENT_USERS_COUNT} most recently registered accounts.</CardDescription>
          </div>
          <Button asChild variant="outline" size="sm" className="gap-2 self-start" data-testid="view-all-users">
            <Link to="/admin">
              View All Users
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <LoadingSpinner className="py-12" />
          ) : isError ? (
            <p className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-6 text-center text-sm text-destructive">
              {error instanceof Error ? error.message : 'Could not load users.'}
            </p>
          ) : recentUsers.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No users yet.</p>
          ) : (
            <ul className="divide-y rounded-md border" data-testid="recent-users-list">
              {recentUsers.map((user) => (
                <li
                  key={user.id}
                  className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  data-testid="recent-user-row"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">{user.name || 'Unnamed'}</p>
                    <p className="break-all text-sm text-muted-foreground">{user.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {user.role === 'admin' ? (
                      <Badge className="gap-1 font-semibold"><ShieldCheck className="h-3 w-3" />Admin</Badge>
                    ) : (
                      <Badge variant="outline" className="font-semibold">User</Badge>
                    )}
                    <Badge variant="secondary" className={`font-semibold capitalize ${STATUS_STYLES[user.status] ?? ''}`}>
                      {user.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">Joined {formatDate(user.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
};

const AdminDashboard = () => (
  <AdminShell>
    <AdminDashboardContent />
  </AdminShell>
);

export default AdminDashboard;
