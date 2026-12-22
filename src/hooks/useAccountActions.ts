import { useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';

import { toast } from '@/components/ui/sonner';
import { apiFetch } from '@/lib/api';
import { buildAccountSettingsPath, getLastSurveyId } from '@/lib/last-survey';
import { useAuth } from '@/providers/AuthProvider';

/** Log out and open-profile-settings, shared by the sidebar profile and the top-right account menu. */
export function useAccountActions() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { id: routeSurveyId } = useParams();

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

  const openProfileSettings = useCallback(async () => {
    const knownId = routeSurveyId || getLastSurveyId();
    if (knownId) {
      navigate(buildAccountSettingsPath(knownId));
      return;
    }

    try {
      const surveys = await apiFetch('/surveys') as Array<{ id?: string }>;
      const firstId = Array.isArray(surveys) ? surveys.find((item) => item?.id)?.id : null;
      if (firstId) {
        navigate(buildAccountSettingsPath(firstId));
        return;
      }
      toast('Create a survey first to open Account Settings.');
      navigate('/dashboard');
    } catch {
      toast('Unable to open Account Settings right now.');
      navigate('/dashboard');
    }
  }, [navigate, routeSurveyId]);

  return { logout, openProfileSettings, navigate };
}
