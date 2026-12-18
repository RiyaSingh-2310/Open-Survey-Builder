import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  ImagePlus,
  Lock,
  Palette,
  Settings2,
  Share2,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import type { Survey } from '@/types/survey';
import { SurveyAppearanceCard } from './SurveyAppearanceCard';
import { SurveyBrandingCard } from './SurveyBrandingCard';
import { ShareMetadataCard } from './ShareMetadataCard';
import { FormSettingsCard } from './FormSettingsCard';
import { EmailNotificationsCard } from './EmailNotificationsCard';
import { HiddenFieldsCard } from './HiddenFieldsCard';
import { ComputedFieldsCard } from './ComputedFieldsCard';
import { AutomationRulesCard } from './AutomationRulesCard';
import { DataRetentionCard } from './DataRetentionCard';
import { DeliveryModesCard } from './DeliveryModesCard';
import { SurveyRecordingSettings } from './SurveyRecordingSettings';
import { AccountSecurityCard } from './AccountSecurityCard';
import { ManualSaveBar } from './ManualSaveBar';

export type SettingsSectionId =
  | 'theme'
  | 'branding'
  | 'share'
  | 'security'
  | 'notifications'
  | 'account'
  | 'advanced';

const SECTIONS: Array<{
  id: SettingsSectionId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'theme', label: 'Form Theme', description: 'Colors, typography, width, and card style', icon: Palette },
  { id: 'branding', label: 'Branding', description: 'Logo and cover image', icon: ImagePlus },
  { id: 'share', label: 'Share & Metadata', description: 'SEO and social sharing', icon: Share2 },
  { id: 'security', label: 'Security & Access', description: 'Password, access, locale, redirect', icon: Lock },
  { id: 'notifications', label: 'Notifications', description: 'Owner and respondent emails', icon: Bell },
  { id: 'account', label: 'Account Security', description: 'Password, 2FA, and logout', icon: Shield },
  { id: 'advanced', label: 'Advanced', description: 'Hidden fields, automation, delivery', icon: Settings2 },
];

interface SettingsWorkspaceProps {
  survey: Survey;
  updateSurveyField: (field: keyof Survey, value: unknown) => void;
  pendingChanges: boolean;
  isSaving: boolean;
  saveError: string | null | undefined;
  onSave: () => void | Promise<void>;
  initialSection?: SettingsSectionId;
}

export const SettingsWorkspace: React.FC<SettingsWorkspaceProps> = ({
  survey,
  updateSurveyField,
  pendingChanges,
  isSaving,
  saveError,
  onSave,
  initialSection = 'theme',
}) => {
  const [section, setSection] = useState<SettingsSectionId>(initialSection);

  useEffect(() => {
    const hash = window.location.hash.replace('#', '') as SettingsSectionId;
    if (SECTIONS.some((item) => item.id === hash)) {
      setSection(hash);
    }
  }, []);

  useEffect(() => {
    const nextHash = `#${section}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${nextHash}`);
    }
  }, [section]);

  const active = useMemo(() => SECTIONS.find((item) => item.id === section) ?? SECTIONS[0], [section]);

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
      <nav className="lg:sticky lg:top-4 space-y-1 rounded-[28px] border border-border/70 bg-background p-3 shadow-[0_10px_36px_rgba(15,15,15,0.04)]">
        <div className="mb-3 flex items-center gap-2 px-2 pt-1">
          <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            Settings
          </p>
        </div>
        {SECTIONS.map((item) => {
          const Icon = item.icon;
          const selected = item.id === section;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={cn(
                'flex w-full items-start gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors',
                selected
                  ? 'bg-[#111111] text-white'
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
              )}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{item.label}</span>
                <span className={cn('mt-0.5 block text-xs', selected ? 'text-white/70' : 'text-muted-foreground')}>
                  {item.description}
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      <div className="space-y-8 min-w-0">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">{active.label}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{active.description}</p>
        </div>

        {section === 'theme' ? (
          <SurveyAppearanceCard
            appearance={survey.appearance}
            onAppearanceChange={(v) => updateSurveyField('appearance', v)}
          />
        ) : null}

        {section === 'branding' ? (
          <SurveyBrandingCard
            branding={survey.branding}
            onBrandingChange={(v) => updateSurveyField('branding', v)}
          />
        ) : null}

        {section === 'share' ? (
          <ShareMetadataCard
            shareMeta={survey.shareMeta}
            seo={survey.seo}
            onShareMetaChange={(v) => updateSurveyField('shareMeta', v)}
            onSeoChange={(v) => updateSurveyField('seo', v)}
          />
        ) : null}

        {section === 'security' ? (
          <FormSettingsCard
            settings={survey.settings}
            onSettingsChange={(v) => updateSurveyField('settings', v)}
            mode="security"
          />
        ) : null}

        {section === 'notifications' ? (
          <EmailNotificationsCard
            notifications={survey.notifications}
            onNotificationsChange={(v) => updateSurveyField('notifications', v)}
          />
        ) : null}

        {section === 'account' ? <AccountSecurityCard /> : null}

        {section === 'advanced' ? (
          <div className="space-y-8">
            <FormSettingsCard
              settings={survey.settings}
              onSettingsChange={(v) => updateSurveyField('settings', v)}
              mode="behavior"
            />
            <HiddenFieldsCard
              hiddenFields={survey.hiddenFields}
              onHiddenFieldsChange={(v) => updateSurveyField('hiddenFields', v)}
            />
            <ComputedFieldsCard
              computedFields={survey.computedFields}
              onComputedFieldsChange={(v) => updateSurveyField('computedFields', v)}
            />
            <AutomationRulesCard
              automationRules={survey.automationRules}
              onAutomationRulesChange={(v) => updateSurveyField('automationRules', v)}
            />
            <DataRetentionCard
              retention={survey.retention}
              onRetentionChange={(v) => updateSurveyField('retention', v)}
            />
            <DeliveryModesCard
              publicCode={survey.publicCode}
              delivery={survey.delivery}
              onDeliveryChange={(v) => updateSurveyField('delivery', v)}
            />
            <SurveyRecordingSettings
              survey={survey}
              onSurveyChange={updateSurveyField}
            />
          </div>
        ) : null}

        {section !== 'account' ? (
          <ManualSaveBar
            pendingChanges={Boolean(pendingChanges)}
            isSaving={isSaving}
            saveError={saveError}
            onSave={onSave}
            label="Save settings"
          />
        ) : null}
      </div>
    </div>
  );
};
