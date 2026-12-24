import React, { useMemo } from 'react';
import { Lock, Settings2 } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SUPPORTED_RESULT_LOCALES, resolveResultLocale } from '@/features/survey-response/lib/result-copy';
import { DateTimePicker } from '@/components/ui/datetime-picker';
import { getSafeHttpUrl } from '@/lib/safe-url';
import type { SurveySettings } from '@/types/survey';
import { SettingsSectionTitle } from './SettingsSectionTitle';

interface FormSettingsCardProps {
  settings?: SurveySettings;
  onSettingsChange: (settings: SurveySettings) => void;
  mode?: 'all' | 'security' | 'advanced' | 'behavior';
}

const DEFAULT_SETTINGS: SurveySettings = {
  locale: 'en',
  completion: {
    redirectUrl: '',
  },
  access: {
    isClosed: false,
    closeAt: '',
    maxSubmissions: undefined,
    closedMessage: {
      title: '',
      description: '',
    },
    passwordProtection: {
      enabled: false,
      password: '',
      hasPassword: false,
    },
    duplicateProtection: {
      enabled: false,
      uniqueFieldRef: '',
      appliesTo: 'submitted',
    },
    submissionRestriction: 'multiple',
  },
  behavior: {
    autoJumpSingleQuestionPages: false,
    saveLocalDraft: false,
    capturePartialSubmissions: false,
  },
  respondentIdentity: {
    enabled: true,
    nameRequired: true,
    emailRequired: true,
  },
};

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground/70">
    {children}
  </p>
);

const ToggleRow: React.FC<{
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  children?: React.ReactNode;
}> = ({ title, description, checked, onCheckedChange, children }) => (
  <div className="rounded-2xl border border-border/70 bg-muted/[0.06] px-4 py-3 transition-colors hover:bg-muted/[0.12]">
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </label>
    {children && <div className="mt-4">{children}</div>}
  </div>
);

export const FormSettingsCard: React.FC<FormSettingsCardProps> = ({
  settings,
  onSettingsChange,
  mode = 'all',
}) => {
  const mergedSettings: SurveySettings = {
    ...DEFAULT_SETTINGS,
    ...settings,
    completion: {
      ...DEFAULT_SETTINGS.completion,
      ...settings?.completion,
    },
    access: {
      ...DEFAULT_SETTINGS.access,
      ...settings?.access,
      closedMessage: {
        ...DEFAULT_SETTINGS.access?.closedMessage,
        ...settings?.access?.closedMessage,
      },
      passwordProtection: {
        ...DEFAULT_SETTINGS.access?.passwordProtection,
        ...settings?.access?.passwordProtection,
      },
      duplicateProtection: {
        ...DEFAULT_SETTINGS.access?.duplicateProtection,
        ...settings?.access?.duplicateProtection,
      },
      submissionRestriction: settings?.access?.submissionRestriction || 'multiple',
    },
    behavior: {
      ...DEFAULT_SETTINGS.behavior,
      ...settings?.behavior,
    },
    respondentIdentity: {
      ...DEFAULT_SETTINGS.respondentIdentity,
      ...settings?.respondentIdentity,
    },
  };

  const showSecurity = mode === 'all' || mode === 'security';
  const showAdvanced = mode === 'all' || mode === 'advanced' || mode === 'behavior';

  const redirectValue = mergedSettings.completion?.redirectUrl || '';
  const redirectFeedback = useMemo(() => {
    const trimmed = redirectValue.trim();
    if (!trimmed) {
      return { ok: true, message: 'Leave blank to show the built-in thank-you screen after submission.' };
    }
    if (getSafeHttpUrl(trimmed)) {
      return { ok: true, message: 'Respondents will be redirected here after a successful submission.' };
    }
    return {
      ok: false,
      message: 'Use a full http:// or https:// URL. Other schemes are blocked for safety.',
    };
  }, [redirectValue]);

  const updateSettings = (updates: Partial<SurveySettings>) => {
    onSettingsChange({ ...mergedSettings, ...updates });
  };

  const updateCompletion = (updates: Partial<NonNullable<SurveySettings['completion']>>) => {
    updateSettings({ completion: { ...mergedSettings.completion, ...updates } });
  };

  const updateAccess = (updates: Partial<NonNullable<SurveySettings['access']>>) => {
    updateSettings({ access: { ...mergedSettings.access, ...updates } });
  };

  const updateClosedMessage = (updates: Partial<NonNullable<NonNullable<SurveySettings['access']>['closedMessage']>>) => {
    updateAccess({ closedMessage: { ...mergedSettings.access?.closedMessage, ...updates } });
  };

  const updateBehavior = (updates: Partial<NonNullable<SurveySettings['behavior']>>) => {
    updateSettings({ behavior: { ...mergedSettings.behavior, ...updates } });
  };

  const updatePasswordProtection = (updates: Partial<NonNullable<NonNullable<SurveySettings['access']>['passwordProtection']>>) => {
    updateAccess({ passwordProtection: { ...mergedSettings.access?.passwordProtection, ...updates } });
  };

  const updateDuplicateProtection = (updates: Partial<NonNullable<NonNullable<SurveySettings['access']>['duplicateProtection']>>) => {
    updateAccess({ duplicateProtection: { ...mergedSettings.access?.duplicateProtection, ...updates } });
  };

  const HeaderIcon = mode === 'security' ? Lock : Settings2;
  const title = mode === 'security'
    ? 'Security & Access'
    : mode === 'advanced' || mode === 'behavior'
      ? 'Advanced'
      : 'Form Settings';
  const description = mode === 'security'
    ? 'Password protection, close rules, and respondent access controls.'
    : 'Completion redirect, form behavior, and related runtime preferences.';

  return (
    <section className="overflow-hidden rounded-[34px] border border-border/70 bg-background shadow-[0_14px_50px_rgba(15,15,15,0.05)]">
      <div className="flex items-center gap-3 border-b border-border/60 bg-muted/[0.18] px-6 py-4 sm:px-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border/70 bg-background">
          <HeaderIcon className="h-4 w-4 text-foreground/70" />
        </div>
        <div>
          <SettingsSectionTitle>{title}</SettingsSectionTitle>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
      </div>

      <div className="divide-y divide-border/40 px-6 sm:px-8">
        {showSecurity ? (
          <>
            <div className="space-y-4 py-7">
              <SectionLabel>Access</SectionLabel>
              <div className="grid gap-4 sm:grid-cols-2">
                <ToggleRow
                  title="Close Form Manually"
                  description="Stop accepting new responses immediately."
                  checked={Boolean(mergedSettings.access?.isClosed)}
                  onCheckedChange={(checked) => updateAccess({ isClosed: checked })}
                />
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    Auto-Close At
                  </Label>
                  <DateTimePicker
                    value={mergedSettings.access?.closeAt || ''}
                    onChange={(iso) => updateAccess({ closeAt: iso })}
                    placeholder="No scheduled close"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="survey-max-submissions" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    Max Submissions
                  </Label>
                  <Input
                    id="survey-max-submissions"
                    type="number"
                    value={mergedSettings.access?.maxSubmissions ?? ''}
                    onChange={(e) => updateAccess({ maxSubmissions: e.target.value ? Number(e.target.value) : undefined })}
                    placeholder="No cap"
                    className="rounded-xl border-border/70 bg-muted/[0.08]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 py-7">
              <SectionLabel>Closed State Message</SectionLabel>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="survey-closed-title" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    Title
                  </Label>
                  <Input
                    id="survey-closed-title"
                    value={mergedSettings.access?.closedMessage?.title || ''}
                    onChange={(e) => updateClosedMessage({ title: e.target.value })}
                    placeholder="This form is closed"
                    className="rounded-xl border-border/70 bg-muted/[0.08]"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="survey-closed-description" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    Description
                  </Label>
                  <Textarea
                    id="survey-closed-description"
                    value={mergedSettings.access?.closedMessage?.description || ''}
                    onChange={(e) => updateClosedMessage({ description: e.target.value })}
                    placeholder="Explain why the form is no longer accepting responses."
                    className="min-h-[88px] rounded-xl border-border/70 bg-muted/[0.08]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 py-7">
              <SectionLabel>Respondent Security</SectionLabel>
              <div className="space-y-3">
                <ToggleRow
                  title="Password Protection"
                  description="Require respondents to unlock the form before continuing."
                  checked={Boolean(mergedSettings.access?.passwordProtection?.enabled)}
                  onCheckedChange={(checked) => updatePasswordProtection({ enabled: checked })}
                >
                  {mergedSettings.access?.passwordProtection?.enabled && (
                    <div className="space-y-1.5">
                      <Label htmlFor="survey-password" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                        Password
                      </Label>
                      <Input
                        id="survey-password"
                        type="password"
                        value={mergedSettings.access?.passwordProtection?.password || ''}
                        onChange={(e) => updatePasswordProtection({ password: e.target.value })}
                        placeholder={mergedSettings.access?.passwordProtection?.hasPassword ? 'Stored — type to replace' : 'Enter a password'}
                        className="rounded-xl border-border/70 bg-background"
                      />
                      {mergedSettings.access?.passwordProtection?.hasPassword && (
                        <p className="text-xs text-muted-foreground">A password is already set for this form.</p>
                      )}
                    </div>
                  )}
                </ToggleRow>

                <ToggleRow
                  title="Duplicate Protection"
                  description="Prevent multiple submissions from the same respondent key."
                  checked={Boolean(mergedSettings.access?.duplicateProtection?.enabled)}
                  onCheckedChange={(checked) => updateDuplicateProtection({ enabled: checked })}
                >
                  {mergedSettings.access?.duplicateProtection?.enabled && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="survey-duplicate-ref" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                          Unique Field Ref
                        </Label>
                        <Input
                          id="survey-duplicate-ref"
                          value={mergedSettings.access?.duplicateProtection?.uniqueFieldRef || ''}
                          onChange={(e) => updateDuplicateProtection({ uniqueFieldRef: e.target.value })}
                          placeholder="hidden:lead_id"
                          className="rounded-xl border-border/70 bg-background"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="survey-duplicate-scope" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                          Applies To
                        </Label>
                        <select
                          id="survey-duplicate-scope"
                          value={mergedSettings.access?.duplicateProtection?.appliesTo || 'submitted'}
                          onChange={(e) => updateDuplicateProtection({ appliesTo: e.target.value as 'submitted' | 'submitted_and_partial' })}
                          className="osb-select h-10 w-full rounded-xl border border-border/70 bg-background px-3 pr-10 text-sm text-foreground outline-none focus:border-foreground/25"
                        >
                          <option value="submitted">Submitted responses</option>
                          <option value="submitted_and_partial">Submitted and in-progress</option>
                        </select>
                      </div>
                    </div>
                  )}
                </ToggleRow>

                <div className="space-y-1.5">
                  <Label htmlFor="survey-submission-restriction" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    Repeat submissions
                  </Label>
                  <select
                    id="survey-submission-restriction"
                    value={mergedSettings.access?.submissionRestriction || 'multiple'}
                    onChange={(e) => updateAccess({ submissionRestriction: e.target.value as 'multiple' | 'device' | 'email' })}
                    className="osb-select h-10 w-full rounded-xl border border-border/70 bg-background px-3 pr-10 text-sm text-foreground outline-none focus:border-foreground/25"
                  >
                    <option value="multiple">Allow multiple submissions</option>
                    <option value="device">Allow only one submission from the same device</option>
                    <option value="email">Allow only one submission per email</option>
                  </select>
                  <p className="text-xs text-muted-foreground">
                    Device checks use a stored browser token. They reduce repeat submissions and do not prove a unique person.
                  </p>
                </div>
              </div>
            </div>
          </>
        ) : null}

        {showAdvanced ? (
          <>
            <div className="space-y-4 py-7">
              <SectionLabel>Language</SectionLabel>
              <div className="space-y-1.5">
                <Label htmlFor="survey-locale" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Respondent language
                </Label>
                <Select
                  value={resolveResultLocale(mergedSettings.locale)}
                  onValueChange={(value) => updateSettings({ locale: value })}
                >
                  <SelectTrigger id="survey-locale" data-testid="survey-locale" className="rounded-xl border-border/70 bg-muted/[0.08]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SUPPORTED_RESULT_LOCALES.map((entry) => (
                      <SelectItem key={entry.code} value={entry.code}>
                        {entry.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Language of the built-in completion, screen-out, quota, quality and closed pages, and the password screen.
                  Text you write yourself is shown exactly as written.
                </p>
              </div>
            </div>

            <div className="space-y-4 py-7">
              <SectionLabel>Completion Redirect</SectionLabel>
              <div className="space-y-1.5">
                <Label htmlFor="survey-completion-redirect" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Redirect URL
                </Label>
                <Input
                  id="survey-completion-redirect"
                  value={redirectValue}
                  onChange={(e) => updateCompletion({ redirectUrl: e.target.value })}
                  placeholder="https://example.com/thanks"
                  className="rounded-xl border-border/70 bg-muted/[0.08]"
                />
                <p className={`text-xs ${redirectFeedback.ok ? 'text-muted-foreground' : 'text-destructive'}`}>
                  {redirectFeedback.message}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="survey-termination-redirect" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Termination Redirect URL
                </Label>
                <Input
                  id="survey-termination-redirect"
                  value={mergedSettings.completion?.terminationRedirectUrl || ''}
                  onChange={(e) => updateCompletion({ terminationRedirectUrl: e.target.value })}
                  placeholder="https://example.com/not-eligible"
                  className="rounded-xl border-border/70 bg-muted/[0.08]"
                />
                <p className="text-xs text-muted-foreground">
                  Leave blank to show the termination message. Only http:// and https:// URLs are accepted.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="survey-termination-title" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    Termination title
                  </Label>
                  <Input
                    id="survey-termination-title"
                    value={mergedSettings.completion?.terminationTitle || ''}
                    onChange={(e) => updateCompletion({ terminationTitle: e.target.value })}
                    placeholder="Thank you"
                    className="rounded-xl border-border/70 bg-muted/[0.08]"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="survey-termination-message" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    Termination message
                  </Label>
                  <Textarea
                    id="survey-termination-message"
                    value={mergedSettings.completion?.terminationMessage || ''}
                    onChange={(e) => updateCompletion({ terminationMessage: e.target.value })}
                    placeholder="Explain why the respondent cannot continue."
                    className="min-h-[88px] rounded-xl border-border/70 bg-muted/[0.08]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 py-7">
              <SectionLabel>Respondent details</SectionLabel>
              <div className="space-y-3">
                <ToggleRow
                  title="Collect name and email"
                  description="Ask for name and email after the welcome page and before the first question."
                  checked={mergedSettings.respondentIdentity?.enabled !== false}
                  onCheckedChange={(checked) => updateSettings({
                    respondentIdentity: { ...mergedSettings.respondentIdentity, enabled: checked },
                  })}
                />
                <ToggleRow
                  title="Require name"
                  description="Respondents must enter a name before continuing."
                  checked={mergedSettings.respondentIdentity?.nameRequired !== false}
                  onCheckedChange={(checked) => updateSettings({
                    respondentIdentity: { ...mergedSettings.respondentIdentity, nameRequired: checked },
                  })}
                />
                <ToggleRow
                  title="Require email"
                  description="Respondents must enter a valid email address before continuing."
                  checked={mergedSettings.respondentIdentity?.emailRequired !== false}
                  onCheckedChange={(checked) => updateSettings({
                    respondentIdentity: { ...mergedSettings.respondentIdentity, emailRequired: checked },
                  })}
                />
              </div>
            </div>

            <div className="space-y-4 py-7">
              <SectionLabel>Behavior</SectionLabel>
              <div className="space-y-3">
                <ToggleRow
                  title="Auto-Jump Single Pages"
                  description="Advance automatically on single-question pages when possible."
                  checked={Boolean(mergedSettings.behavior?.autoJumpSingleQuestionPages)}
                  onCheckedChange={(checked) => updateBehavior({ autoJumpSingleQuestionPages: checked })}
                />
                <ToggleRow
                  title="Save Local Draft"
                  description="Keep unfinished progress in the browser."
                  checked={Boolean(mergedSettings.behavior?.saveLocalDraft)}
                  onCheckedChange={(checked) => updateBehavior({ saveLocalDraft: checked })}
                />
                <ToggleRow
                  title="Capture Partial Submissions"
                  description="Store in-progress responses server-side."
                  checked={Boolean(mergedSettings.behavior?.capturePartialSubmissions)}
                  onCheckedChange={(checked) => updateBehavior({ capturePartialSubmissions: checked })}
                />
              </div>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
};
