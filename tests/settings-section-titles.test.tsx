import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ComputedFieldsCard } from '@/features/survey-editor/components/ComputedFieldsCard';
import { DataRetentionCard } from '@/features/survey-editor/components/DataRetentionCard';
import { DeliveryModesCard } from '@/features/survey-editor/components/DeliveryModesCard';
import { EmailNotificationsCard } from '@/features/survey-editor/components/EmailNotificationsCard';
import { FormSettingsCard } from '@/features/survey-editor/components/FormSettingsCard';
import { HiddenFieldsCard } from '@/features/survey-editor/components/HiddenFieldsCard';
import { SettingsSectionTitle } from '@/features/survey-editor/components/SettingsSectionTitle';
import { ShareMetadataCard } from '@/features/survey-editor/components/ShareMetadataCard';
import { SurveyAppearanceCard } from '@/features/survey-editor/components/SurveyAppearanceCard';
import { SurveyBrandingCard } from '@/features/survey-editor/components/SurveyBrandingCard';

const TITLE_CLASS = 'text-sm font-semibold uppercase tracking-[0.12em] text-foreground';

describe('settings section titles', () => {
  it('uses the shared title style', () => {
    const html = renderToStaticMarkup(<SettingsSectionTitle>Form Theme</SettingsSectionTitle>);
    expect(html).toContain(TITLE_CLASS);
    expect(html).toContain('Form Theme');
    expect(html).not.toContain('<mark');
  });

  it('renders every settings card title with the shared style and no heading-font highlight', () => {
    const cards = [
      renderToStaticMarkup(<SurveyAppearanceCard onAppearanceChange={() => {}} />),
      renderToStaticMarkup(<SurveyBrandingCard onBrandingChange={() => {}} />),
      renderToStaticMarkup(<ShareMetadataCard onShareMetaChange={() => {}} onSeoChange={() => {}} />),
      renderToStaticMarkup(<FormSettingsCard onSettingsChange={() => {}} mode="security" />),
      renderToStaticMarkup(<FormSettingsCard onSettingsChange={() => {}} mode="advanced" />),
      renderToStaticMarkup(<EmailNotificationsCard onNotificationsChange={() => {}} />),
      renderToStaticMarkup(<HiddenFieldsCard onHiddenFieldsChange={() => {}} />),
      renderToStaticMarkup(<ComputedFieldsCard onComputedFieldsChange={() => {}} />),
      renderToStaticMarkup(<DataRetentionCard onRetentionChange={() => {}} />),
      renderToStaticMarkup(<DeliveryModesCard onDeliveryChange={() => {}} />),
    ];

    const titles = [
      'Form Theme',
      'Branding',
      'Share Metadata',
      'Security &amp; Access',
      'Advanced',
      'Email Notifications',
      'Hidden Fields',
      'Computed Fields',
      'Data Retention',
      'Delivery Modes',
    ];

    titles.forEach((title) => {
      const match = cards.find((html) => html.includes(title));
      expect(match, title).toBeTruthy();
      expect(match).toContain(TITLE_CLASS);
    });

    const theme = cards[0];
    expect(theme).toContain('Heading Font');
    expect(theme).toContain('Body Font');
    expect(theme).not.toContain('settings-highlight-headings');
    expect(theme).not.toContain('bg-amber-50');
    expect(theme).not.toContain('<mark');
  });
});
