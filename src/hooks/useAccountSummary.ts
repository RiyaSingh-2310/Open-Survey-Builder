import { useAuth } from '@/providers/AuthProvider';
import { useProfile } from '@/hooks/useProfile';

const initialsFrom = (name: string | null | undefined, email: string | null | undefined): string => {
  const trimmed = name?.trim();
  if (trimmed) {
    return trimmed
      .split(/\s+/)
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }
  return email?.substring(0, 2).toUpperCase() || 'U';
};

/**
 * One source for the account details shown in the sidebar and in the top-right menu, so the two can never disagree
 * (same initials, name, email, avatar and role).
 */
export function useAccountSummary() {
  const { user } = useAuth();
  const { profile, loading } = useProfile();

  const email = profile?.email || user?.email || '';
  const fullName = profile?.full_name?.trim() || email.split('@')[0] || 'Account';
  return {
    user,
    loading,
    email,
    fullName,
    initials: initialsFrom(profile?.full_name, email),
    avatarUrl: profile?.avatar_url ?? null,
    // Prefer the live profile role; fall back to the session role while the profile is still loading.
    isAdmin: profile?.role === 'admin' || user?.role === 'admin',
  };
}
