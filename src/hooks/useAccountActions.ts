import { useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';

import { toast } from '@/components/ui/sonner';
import { useAuth } from '@/providers/AuthProvider';

/** Log out and open-profile-settings (the Settings page), shared by the sidebar profile and the top-right account menu. */
export function useAccountActions() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const loggingOutRef = useRef(false);

  const logout = useCallback(async () => {
    // A second click while the first logout runs must not toast or navigate twice.
    if (loggingOutRef.current) return;
    loggingOutRef.current = true;
    try {
      await signOut();
      // Drop everything cached for this account so the next person to sign in on this browser starts clean.
      queryClient.clear();
      toast('You have been signed out of your account');
      navigate('/login', { replace: true });
    } catch {
      toast('There was a problem signing out. Please try again.');
    } finally {
      loggingOutRef.current = false;
    }
  }, [navigate, queryClient, signOut]);

  const openProfileSettings = useCallback(() => {
    navigate('/settings');
  }, [navigate]);

  return { logout, openProfileSettings, navigate };
}
