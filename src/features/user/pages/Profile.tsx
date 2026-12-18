import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

import { apiFetch } from '@/lib/api';
import { buildAccountSettingsPath, getLastSurveyId } from '@/lib/last-survey';

/**
 * Legacy /profile route — redirects into the survey Settings → Account Settings section.
 */
const Profile = () => {
  const navigate = useNavigate();
  const [message, setMessage] = useState('Opening account settings…');

  useEffect(() => {
    let cancelled = false;

    const redirect = async () => {
      const knownId = getLastSurveyId();
      if (knownId) {
        navigate(buildAccountSettingsPath(knownId), { replace: true });
        return;
      }

      try {
        const surveys = await apiFetch('/surveys') as Array<{ id?: string }>;
        const firstId = Array.isArray(surveys) ? surveys.find((item) => item?.id)?.id : null;
        if (cancelled) return;
        if (firstId) {
          navigate(buildAccountSettingsPath(firstId), { replace: true });
          return;
        }
        setMessage('Create a survey to manage account settings.');
        navigate('/dashboard', { replace: true });
      } catch {
        if (!cancelled) {
          setMessage('Unable to open account settings.');
          navigate('/dashboard', { replace: true });
        }
      }
    };

    void redirect();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  );
};

export default Profile;
