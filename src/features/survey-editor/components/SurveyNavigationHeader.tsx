import { debugLog, debugWarn } from '@/lib/logger';
import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Home, FileText, Check, RotateCw, WifiOff, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useSurveyData } from '@/hooks/useSurveyData';
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider
} from '@/components/ui/tooltip';
import { useAuth } from '@/providers/AuthProvider';
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import { ShareSurveyButton } from '@/features/survey-editor/components/ShareSurveyButton';
import { AccountMenu } from '@/components/AccountMenu';
import { Survey } from '@/types/survey';
import { ActiveUser } from '@/types/survey-organization';

interface SurveyNavigationHeaderProps {
  activeUsers: ActiveUser[];
  isSaving?: boolean;
  lastSaved?: Date | null;
  survey?: Survey;
  onPublishToggle?: () => void;
  onSave?: () => void | Promise<void>;
  statusText?: string | null;
  /** Return false to cancel leaving the editor (e.g. unsaved changes). */
  onNavigateAway?: () => boolean;
}

const getInitials = (name: string) => {
  const parts = name.replace(/@.*$/, '').split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? `${parts[0][0]}${parts[1][0]}` : (parts[0] ?? '?').slice(0, 2);
  return letters.toUpperCase();
};

export function SurveyNavigationHeader({ 
  activeUsers, 
  isSaving, 
  lastSaved, 
  survey,
  onPublishToggle,
  onSave,
  statusText,
  onNavigateAway,
}: SurveyNavigationHeaderProps) {
  const navigate = useNavigate();
  const { id: surveyId } = useParams();
  const { surveyData } = useSurveyData();
  const { user: currentUser } = useAuth();
  const { isMobile } = useSidebar();

  // Tick every 30s to refresh relative time display
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  // Check if user is online
  const [isOnline, setIsOnline] = React.useState(navigator.onLine);

  // State for showing saving status with minimum duration
  const [showSaving, setShowSaving] = React.useState(false);
  const savingTimeoutRef = React.useRef<ReturnType<typeof setTimeout>>();

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Handle saving state with minimum 1-second display
  React.useEffect(() => {
    if (isSaving) {
      setShowSaving(true);
      // Clear any existing timeout
      if (savingTimeoutRef.current) {
        clearTimeout(savingTimeoutRef.current);
      }
    } else if (showSaving) {
      // When saving stops, wait at least 1 second before hiding
      savingTimeoutRef.current = setTimeout(() => {
        setShowSaving(false);
      }, 1000);
    }

    return () => {
      if (savingTimeoutRef.current) {
        clearTimeout(savingTimeoutRef.current);
      }
    };
  }, [isSaving, showSaving]);

  // Debug logging
  debugLog("[DEBUG] SurveyNavigationHeader - activeUsers prop:", activeUsers);
  debugLog("[DEBUG] SurveyNavigationHeader - currentUser:", currentUser);
  debugLog("[DEBUG] SurveyNavigationHeader - surveyId:", surveyId);

  const getCurrentSurveyContext = () => {
    if (!surveyId || !surveyData) return null;

    const unorganized = surveyData.unorganizedSurveys.find(s => s.id === surveyId);
    if (unorganized) return { name: unorganized.name, survey: unorganized };

    for (const folder of surveyData.folders) {
      const folderSurvey = folder.surveys.find(s => s.id === surveyId);
      if (folderSurvey) {
        return {
          name: folderSurvey.name,
          folder: folder.name,
          survey: folderSurvey,
        };
      }
    }

    return null;
  };

  const current = getCurrentSurveyContext();
  const displayName = survey?.title?.trim() || current?.name || 'Untitled Survey';

  // Show current user if no active users are available but we have a current user
  // The signed-in user is the account menu at the end of the row; only *other* people editing are listed here.
  const displayUsers = activeUsers.filter((activeUser) => activeUser.id !== currentUser?.id);

  debugLog("[DEBUG] SurveyNavigationHeader - displayUsers:", displayUsers);
  debugLog("[DEBUG] SurveyNavigationHeader - will render", displayUsers.length, "users");

  // The visible label stays short ("Saved") so it never overflows the header at tablet width; the exact age of
  // the last save is available as the tooltip.
  const describeLastSaved = (date: Date | null) => {
    if (!date) return 'Not saved yet';

    const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
    const diffMinutes = Math.floor(diffSeconds / 60);
    const diffHours = Math.floor(diffMinutes / 60);

    if (diffSeconds < 60) return 'Saved just now';
    if (diffMinutes < 60) return `Saved ${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `Saved ${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    return `Saved on ${date.toLocaleDateString()}`;
  };

  const getSaveStatusText = () => {
    if (showSaving) return 'Saving...';
    if (statusText) return statusText;
    if (!isOnline) return 'Offline';
    return lastSaved ? 'Saved' : 'Not saved yet';
  };

  const getSaveStatusTitle = () => {
    const text = getSaveStatusText();
    return text === 'Saved' ? describeLastSaved(lastSaved ?? null) : text;
  };

  const getSaveStatusIcon = () => {
    if (!isOnline) {
      return <WifiOff className="h-4 w-4 text-gray-400" />;
    }

    if (statusText === "Typing..." || statusText === 'Unsaved changes') {
      return <div className="h-4 w-4 rounded-full bg-blue-400"></div>;
    }

    if (showSaving || statusText === "Saving...") {
      return <RotateCw className="h-4 w-4 text-gray-400 animate-spin" />;
    }

    if (statusText === 'Save failed') {
      return <WifiOff className="h-4 w-4 text-red-400" />;
    }

    return <Check className="h-4 w-4 text-gray-400" />;
  };

  const shouldShowText = () => {
    return showSaving || statusText !== null;
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-14 border-b bg-background px-2 sm:px-4 flex items-center justify-between gap-2">
      {/* Left: Navigation path */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-4">
        {isMobile && <SidebarTrigger />}
        <div className="md:w-56 flex-shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (onNavigateAway && !onNavigateAway()) return;
              navigate('/dashboard');
            }}
            aria-label="Dashboard"
            className="w-full flex items-center gap-2 justify-start"
          >
            <Home className="h-4 w-4" />
            <span className="hidden sm:inline">Dashboard</span>
          </Button>
        </div>
        {(current || survey) && (
          <>
            <Separator orientation="vertical" className="hidden h-4 sm:block" />
            <div className="hidden min-w-0 items-center gap-1 text-sm text-muted-foreground sm:flex">
              {current?.folder && (
                <>
                  <span>{current.folder}</span>
                  <span className="mx-1">/</span>
                </>
              )}
              <FileText className="h-4 w-4" />
              <span className="truncate">{displayName}</span>
            </div>
          </>
        )}
      </div>

      {/* Right: Save status, Save button, Share, Active user avatars */}
      <TooltipProvider>
        <div className="flex flex-shrink-0 items-center gap-2 sm:gap-3 sm:pr-2 z-50 relative">
          {/* Save Status */}
          {(survey || onSave) && (
            <div className="flex items-center gap-1.5 whitespace-nowrap text-sm text-muted-foreground" title={getSaveStatusTitle()} role="status" data-testid="save-status">
              {getSaveStatusIcon()}
              <span className="sr-only text-xs lg:not-sr-only">{getSaveStatusText()}</span>
            </div>
          )}

          {onSave && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                void onSave();
              }}
              disabled={Boolean(isSaving) || !isOnline}
              aria-label="Save survey"
              className="h-8 gap-1.5 px-2 sm:px-3"
            >
              {isSaving ? (
                <RotateCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">Save</span>
            </Button>
          )}

          {survey && surveyId && (
            <ShareSurveyButton
              survey={survey}
              onPublishToggle={onPublishToggle}
            />
          )}

          {/* Active User Avatars */}
          <div className="flex items-center -space-x-2">
            {displayUsers.map((user, index) => (
              <Tooltip key={user.id} delayDuration={0}>
                <TooltipTrigger type="button" aria-label={user.name}>
                  <div className="relative">
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.name}
                        className="w-8 h-8 rounded-full border-2 border-white bg-gray-200 object-cover"
                      />
                    ) : (
                      // Initials are rendered locally: no user name or email is sent to a third-party avatar service.
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-foreground text-[11px] font-semibold uppercase text-background"
                      >
                        {getInitials(user.name)}
                      </span>
                    )}
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 border border-white rounded-full" />
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <p className="text-xs">{user.name}</p>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
          <AccountMenu />
        </div>
      </TooltipProvider>
    </header>
  );
}
