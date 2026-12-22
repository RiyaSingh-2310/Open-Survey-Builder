import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronLeft, ChevronRight, Search, ShieldCheck, X } from 'lucide-react';

import { apiFetch } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export type AdminUserStatus = 'pending' | 'approved' | 'rejected';

export interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  role: 'user' | 'admin';
  status: AdminUserStatus;
  twoFactorEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  surveyCount: number;
}

export interface AdminUsersResponse {
  users: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
  counts: { total: number; pending: number; approved: number; rejected: number; admins: number };
  system: { surveys: number; publishedSurveys: number; responses: number };
}

export const ADMIN_USERS_QUERY_KEY = 'adminUsers';
const PAGE_SIZE = 25;

const STATUS_STYLES: Record<AdminUserStatus, string> = {
  approved: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100',
  pending: 'bg-yellow-100 text-yellow-700 hover:bg-yellow-100',
  rejected: 'bg-rose-100 text-rose-700 hover:bg-rose-100',
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

const UserActions: React.FC<{
  user: AdminUser;
  isSelf: boolean;
  disabled?: boolean;
  onChangeStatus: (user: AdminUser, status: 'approved' | 'rejected') => void;
}> = ({ user, isSelf, disabled, onChangeStatus }) => (
  <div className="flex items-center justify-end gap-2">
    {user.status !== 'approved' && (
      <Button size="sm" onClick={() => onChangeStatus(user, 'approved')} disabled={disabled} className="font-semibold">
        <Check className="mr-1 h-4 w-4" /> Approve
      </Button>
    )}
    {user.status !== 'rejected' && !isSelf && (
      <Button
        size="sm"
        variant="outline"
        onClick={() => onChangeStatus(user, 'rejected')}
        disabled={disabled}
        className="font-semibold text-destructive hover:text-destructive"
      >
        <X className="mr-1 h-4 w-4" /> {user.status === 'approved' ? 'Revoke' : 'Deny'}
      </Button>
    )}
  </div>
);

const RoleBadge: React.FC<{ role: AdminUser['role'] }> = ({ role }) => (
  role === 'admin' ? (
    <Badge className="gap-1 font-semibold"><ShieldCheck className="h-3 w-3" />Admin</Badge>
  ) : (
    <Badge variant="outline" className="font-semibold">User</Badge>
  )
);

interface AdminUsersCardProps {
  currentUserId?: string;
  disabled?: boolean;
  onChangeStatus: (user: AdminUser, status: 'approved' | 'rejected') => void;
}

/**
 * Complete user directory for administrators: every account with its email, role, status and survey count.
 * The API only ever returns these columns, never password hashes or other credentials.
 */
export const AdminUsersCard: React.FC<AdminUsersCardProps> = ({ currentUserId, disabled, onChangeStatus }) => {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState<'all' | AdminUserStatus>('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(handle);
  }, [search]);

  const { data, isLoading, isError, error, isFetching } = useQuery({
    queryKey: [ADMIN_USERS_QUERY_KEY, { search: debouncedSearch, status, page }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (status !== 'all') params.set('status', status);
      return (await apiFetch(`/auth/admin/users?${params.toString()}`)) as AdminUsersResponse;
    },
    placeholderData: (previous) => previous,
  });

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const firstShown = data && data.total > 0 ? (data.page - 1) * data.pageSize + 1 : 0;
  const lastShown = data ? Math.min(data.total, data.page * data.pageSize) : 0;

  return (
    <Card className="shadow-sm" data-testid="admin-users-card">
      <CardHeader>
        <CardTitle>All users</CardTitle>
        <CardDescription>
          Every registered account with its email address, role and access status.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search by name or email..."
              aria-label="Search users"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              data-testid="admin-users-search"
            />
          </div>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value as 'all' | AdminUserStatus);
              setPage(1);
            }}
          >
            <SelectTrigger className="sm:w-48" aria-label="Filter by status" data-testid="admin-users-status-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <LoadingSpinner className="py-12" />
        ) : isError ? (
          <p className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-6 text-center text-sm text-destructive">
            {error instanceof Error ? error.message : 'Could not load users.'}
          </p>
        ) : !data || data.users.length === 0 ? (
          <div className="rounded-md border py-12 text-center text-muted-foreground">No users match your filters.</div>
        ) : (
          <>
            <ul className={`space-y-3 md:hidden ${isFetching ? 'opacity-70 transition-opacity' : ''}`} data-testid="admin-user-cards">
              {data.users.map((user) => {
                const isSelf = user.id === currentUserId;
                return (
                  <li key={user.id} className="rounded-xl border border-border/70 p-4" data-testid="admin-user-card">
                    <p className="font-semibold text-foreground">
                      {user.name || 'Unnamed'}
                      {isSelf ? <span className="ml-2 text-xs font-normal text-muted-foreground">(you)</span> : null}
                    </p>
                    <p className="break-all text-sm text-muted-foreground" data-testid="admin-user-email-mobile">{user.email}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <RoleBadge role={user.role} />
                      <Badge variant="secondary" className={`font-semibold capitalize ${STATUS_STYLES[user.status] ?? ''}`}>{user.status}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {user.surveyCount} survey{user.surveyCount === 1 ? '' : 's'} · joined {formatDate(user.createdAt)}
                      </span>
                    </div>
                    <div className="mt-3">
                      <UserActions user={user} isSelf={isSelf} disabled={disabled} onChangeStatus={onChangeStatus} />
                    </div>
                  </li>
                );
              })}
            </ul>

          <div className={`hidden rounded-md border md:block ${isFetching ? 'opacity-70 transition-opacity' : ''}`}>
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-bold">User</TableHead>
                  <TableHead className="font-bold">Role</TableHead>
                  <TableHead className="font-bold">Status</TableHead>
                  <TableHead className="text-right font-bold">Surveys</TableHead>
                  <TableHead className="font-bold">Joined</TableHead>
                  <TableHead className="text-right font-bold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.users.map((user) => {
                  const isSelf = user.id === currentUserId;
                  return (
                    <TableRow key={user.id} data-testid="admin-user-row" className="hover:bg-muted/30">
                      <TableCell>
                        <div className="flex min-w-0 flex-col">
                          <span className="font-semibold text-foreground">
                            {user.name || 'Unnamed'}
                            {isSelf ? <span className="ml-2 text-xs font-normal text-muted-foreground">(you)</span> : null}
                          </span>
                          <span className="break-all text-sm text-muted-foreground" data-testid="admin-user-email">{user.email}</span>
                        </div>
                      </TableCell>
                      <TableCell><RoleBadge role={user.role} /></TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`font-semibold capitalize ${STATUS_STYLES[user.status] ?? ''}`}>
                          {user.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{user.surveyCount}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(user.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <UserActions user={user} isSelf={isSelf} disabled={disabled} onChangeStatus={onChangeStatus} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          </>
        )}

        {data && data.total > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 text-sm text-muted-foreground sm:flex-row">
            <span data-testid="admin-users-range">
              Showing {firstShown}–{lastShown} of {data.total} user{data.total === 1 ? '' : 's'}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || isFetching}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                <ChevronLeft className="mr-1 h-4 w-4" /> Previous
              </Button>
              <span className="px-1 tabular-nums">Page {data.page} of {totalPages}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages || isFetching}
                onClick={() => setPage((current) => current + 1)}
              >
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
