import React, { useEffect, useRef } from 'react';

import type { Survey } from '@/types/survey';
import { scrollWithinEditor } from '../lib/editor-scroll';
import { SurveyAppearanceCard } from './SurveyAppearanceCard';
import { SurveyBrandingCard } from './SurveyBrandingCard';
import { ShareMetadataCard } from './ShareMetadataCard';
import { FormSettingsCard } from './FormSettingsCard';
import { QuestionRandomizationCard } from './QuestionRandomizationCard';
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
  | 'advanced'
  | 'account';

interface SettingsWorkspaceProps {
  survey: Survey;
  updateSurveyField: (field: keyof Survey, value: unknown) => void;
  pendingChanges: boolean;
  isSaving: boolean;
  saveError: string | null | undefined;
  onSave: () => void | Promise<void>;
  scrollToSection?: SettingsSectionId | null;
}

const SECTION_IDS: SettingsSectionId[] = [
  'theme',
  'branding',
  'share',
  'security',
  'notifications',
  'advanced',
  'account',
];

export const SettingsWorkspace: React.FC<SettingsWorkspaceProps> = ({
  survey,
  updateSurveyField,
  pendingChanges,
  isSaving,
  saveError,
  onSave,
  scrollToSection = null,
}) => {
  const sectionRefs = useRef<Partial<Record<SettingsSectionId, HTMLElement | null>>>({});
  const didScrollRef = useRef(false);

  useEffect(() => {
    didScrollRef.current = false;
  }, [scrollToSection]);

  useEffect(() => {
    const hash = window.location.hash.replace('#', '') as SettingsSectionId | 'account-profile';
    const target = scrollToSection
      || (hash === 'account-profile' ? 'account' : SECTION_IDS.includes(hash as SettingsSectionId) ? hash as SettingsSectionId : null);

    if (!target || didScrollRef.current) return;

    const frame = window.requestAnimationFrame(() => {
      const node = sectionRefs.current[target];
      if (!node) return;
      didScrollRef.current = true;
      let focusNode: HTMLElement = node;
      if (target === 'account') {
        focusNode = document.getElementById('account-profile') ?? node;
      }
      scrollWithinEditor(focusNode);
      if (target === 'account') {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#account`);
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [scrollToSection]);

  const setSectionRef = (id: SettingsSectionId) => (node: HTMLElement | null) => {
    sectionRefs.current[id] = node;
  };

  return (
    <div className="space-y-8">
      <section id="settings-theme" ref={setSectionRef('theme')} className="scroll-mt-6">
        <SurveyAppearanceCard
          appearance={survey.appearance}
          onAppearanceChange={(v) => updateSurveyField('appearance', v)}
        />
      </section>

      <section id="settings-branding" ref={setSectionRef('branding')} className="scroll-mt-6">
        <SurveyBrandingCard
          branding={survey.branding}
          onBrandingChange={(v) => updateSurveyField('branding', v)}
        />
      </section>

      <section id="settings-share" ref={setSectionRef('share')} className="scroll-mt-6">
        <ShareMetadataCard
          shareMeta={survey.shareMeta}
          seo={survey.seo}
          onShareMetaChange={(v) => updateSurveyField('shareMeta', v)}
          onSeoChange={(v) => updateSurveyField('seo', v)}
        />
      </section>

      <section id="settings-security" ref={setSectionRef('security')} className="scroll-mt-6">
        <FormSettingsCard
          settings={survey.settings}
          onSettingsChange={(v) => updateSurveyField('settings', v)}
          mode="security"
        />
      </section>

      <section id="settings-notifications" ref={setSectionRef('notifications')} className="scroll-mt-6">
        <EmailNotificationsCard
          notifications={survey.notifications}
          onNotificationsChange={(v) => updateSurveyField('notifications', v)}
        />
      </section>

      <section id="settings-advanced" ref={setSectionRef('advanced')} className="scroll-mt-6 space-y-8">
        <FormSettingsCard
          settings={survey.settings}
          onSettingsChange={(v) => updateSurveyField('settings', v)}
          mode="advanced"
        />
        <QuestionRandomizationCard
          questions={survey.questions}
          settings={survey.settings}
          onSettingsChange={(v) => updateSurveyField('settings', v)}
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
      </section>

      <ManualSaveBar
        pendingChanges={Boolean(pendingChanges)}
        isSaving={isSaving}
        saveError={saveError}
        onSave={onSave}
        label="Save settings"
      />

      <section id="settings-account" ref={setSectionRef('account')} className="scroll-mt-6">
        <AccountSecurityCard />
      </section>
    </div>
  );
};
