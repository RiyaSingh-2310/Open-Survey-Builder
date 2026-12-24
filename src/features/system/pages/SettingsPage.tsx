import React from 'react';

import { SidebarProvider } from '@/components/ui/sidebar';
import { SurveySidebar } from '@/features/survey-editor/components/SurveySidebar';
import { SurveyNavigationHeader } from '@/features/survey-editor/components/SurveyNavigationHeader';
import { AccountSecurityCard } from '@/features/survey-editor/components/AccountSecurityCard';
import { useAccountSummary } from '@/hooks/useAccountSummary';
import { useActiveUsers } from '@/hooks/useActiveUsers';
import { AdminShell } from '../components/AdminShell';

const SettingsContent = () => (
  <div className="mx-auto w-full max-w-3xl space-y-6" data-testid="settings-page">
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
      <p className="text-muted-foreground">Your profile, password and two-factor authentication.</p>
    </div>
    <AccountSecurityCard />
  </div>
);

/** Same frame as the survey Dashboard, for people who are not administrators. */
const MemberSettingsShell = ({ children }: { children: React.ReactNode }) => {
  const { activeUsers } = useActiveUsers(undefined);
  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex h-dvh w-full">
        <SurveySidebar />
        <div className="flex min-w-0 flex-1 flex-col bg-background">
          <SurveyNavigationHeader activeUsers={activeUsers} />
          <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-6 pt-20" tabIndex={0} aria-label="Settings">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

/** Dedicated account Settings page (`/settings`): a page of its own, never a popup. */
const SettingsPage = () => {
  const { isAdmin } = useAccountSummary();
  return isAdmin ? (
    <AdminShell>
      <SettingsContent />
    </AdminShell>
  ) : (
    <MemberSettingsShell>
      <SettingsContent />
    </MemberSettingsShell>
  );
};

export default SettingsPage;
