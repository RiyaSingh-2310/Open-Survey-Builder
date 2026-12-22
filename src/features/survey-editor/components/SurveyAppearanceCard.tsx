import React from 'react';
import { Palette } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { SurveyAppearance } from '@/types/survey';
import { mergeSurveyAppearance } from '../lib/survey-appearance';
import { FontSelect } from './FontSelect';
import { ensureSurveyFontsLoaded } from '../lib/survey-fonts';
import { getPublicSurveyThemeStyles } from '@/features/survey-response/lib/public-survey-theme';

interface SurveyAppearanceCardProps {
  appearance?: SurveyAppearance;
  onAppearanceChange: (appearance: SurveyAppearance) => void;
}

const widthOptions = [
  { value: 'narrow', label: 'Compact' },
  { value: 'standard', label: 'Standard' },
  { value: 'wide', label: 'Wide' },
  { value: 'full', label: 'Full Width' },
] as const;
const cardStyles = [
  { value: 'minimal', label: 'Minimal' },
  { value: 'outlined', label: 'Outlined' },
  { value: 'elevated', label: 'Elevated' },
] as const;
const spacingOptions = [
  { value: 'compact', label: 'Compact' },
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'relaxed', label: 'Spacious' },
] as const;
const outlineOptions = [
  { value: 'none', label: 'None' },
  { value: 'subtle', label: 'Subtle' },
  { value: 'strong', label: 'Strong' },
] as const;
const progressPositions = ['top', 'bottom'] as const;

export const SurveyAppearanceCard: React.FC<SurveyAppearanceCardProps> = ({
  appearance,
  onAppearanceChange,
}) => {
  const mergedAppearance = mergeSurveyAppearance(appearance);

  const updateAppearance = (updates: Partial<SurveyAppearance>) => {
    onAppearanceChange({
      ...mergedAppearance,
      ...updates,
    });
  };

  const updateColors = (updates: Partial<NonNullable<SurveyAppearance['colors']>>) => {
    updateAppearance({
      colors: {
        ...mergedAppearance.colors,
        ...updates,
      },
    });
  };

  const updateFonts = (updates: Partial<NonNullable<SurveyAppearance['fonts']>>) => {
    const nextFonts = {
      ...mergedAppearance.fonts,
      ...updates,
      source: 'google' as const,
    };
    ensureSurveyFontsLoaded(nextFonts.heading, nextFonts.body);
    updateAppearance({ fonts: nextFonts });
  };

  React.useEffect(() => {
    ensureSurveyFontsLoaded(mergedAppearance.fonts?.heading, mergedAppearance.fonts?.body);
  }, [mergedAppearance.fonts?.heading, mergedAppearance.fonts?.body]);

  const updateLayout = (updates: Partial<NonNullable<SurveyAppearance['layout']>>) => {
    updateAppearance({
      layout: {
        ...mergedAppearance.layout,
        ...updates,
      },
    });
  };

  const updateProgress = (updates: Partial<NonNullable<SurveyAppearance['progressBar']>>) => {
    updateAppearance({
      progressBar: {
        ...mergedAppearance.progressBar,
        ...updates,
      },
    });
  };

  const progressEnabled = Boolean(mergedAppearance.progressBar?.enabled);

  return (
    <section
      className="rounded-[34px] border border-foreground/25 bg-background shadow-[0_14px_50px_rgba(15,15,15,0.05)] ring-1 ring-foreground/10"
      data-testid="settings-highlight-theme"
      data-highlighted="true"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-t-[34px] border-b border-border/60 bg-muted/[0.18] px-6 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border/70 bg-background">
            <Palette className="h-4 w-4 text-foreground/70" />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-foreground">
              <mark className="rounded-md bg-amber-200/80 px-1.5 py-0.5 text-foreground">Form Theme</mark>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Colors, typography, layout width, and progress behavior for the public shell.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-0 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)] lg:divide-x lg:divide-border/60">
        <div className="space-y-8 px-6 py-8 sm:px-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="survey-bg-color" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Background Color
              </Label>
              <Input
                id="survey-bg-color"
                type="color"
                value={mergedAppearance.colors?.background}
                onChange={(e) => updateColors({ background: e.target.value })}
                className="h-11 rounded-xl border-border/70 bg-muted/[0.08] px-2"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="survey-card-color" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Card Color
              </Label>
              <Input
                id="survey-card-color"
                type="color"
                value={mergedAppearance.colors?.cardBackground}
                onChange={(e) => updateColors({ cardBackground: e.target.value })}
                className="h-11 rounded-xl border-border/70 bg-muted/[0.08] px-2"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="survey-text-color" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Text Color
              </Label>
              <Input
                id="survey-text-color"
                type="color"
                value={mergedAppearance.colors?.text}
                onChange={(e) => updateColors({ text: e.target.value })}
                className="h-11 rounded-xl border-border/70 bg-muted/[0.08] px-2"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="survey-primary-color" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Primary Color
              </Label>
              <Input
                id="survey-primary-color"
                type="color"
                value={mergedAppearance.colors?.primary}
                onChange={(e) => updateColors({ primary: e.target.value, progress: e.target.value })}
                className="h-11 rounded-xl border-border/70 bg-muted/[0.08] px-2"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div
              className="-m-3 rounded-2xl border border-foreground/25 bg-amber-50/60 p-3 ring-1 ring-foreground/10"
              data-testid="settings-highlight-headings"
              data-highlighted="true"
            >
              <FontSelect
                id="survey-heading-font"
                label="Heading Font"
                value={mergedAppearance.fonts?.heading}
                onChange={(heading) => updateFonts({ heading })}
              />
            </div>
            <FontSelect
              id="survey-body-font"
              label="Body Font"
              value={mergedAppearance.fonts?.body}
              onChange={(body) => updateFonts({ body })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="survey-width" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Width
              </Label>
              <select
                id="survey-width"
                value={mergedAppearance.layout?.width}
                onChange={(e) => updateLayout({ width: e.target.value as typeof widthOptions[number]['value'] })}
                className="osb-select flex h-11 w-full rounded-xl border border-border/70 bg-muted/[0.08] px-3 pr-10 text-sm outline-none focus:border-foreground/25"
              >
                {widthOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="survey-card-style" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Card Style
              </Label>
              <select
                id="survey-card-style"
                value={mergedAppearance.layout?.cardStyle}
                onChange={(e) => updateLayout({ cardStyle: e.target.value as typeof cardStyles[number]['value'] })}
                className="osb-select flex h-11 w-full rounded-xl border border-border/70 bg-muted/[0.08] px-3 pr-10 text-sm outline-none focus:border-foreground/25"
              >
                {cardStyles.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="survey-outline" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Outline
              </Label>
              <select
                id="survey-outline"
                value={mergedAppearance.layout?.outline ?? 'subtle'}
                onChange={(e) => updateLayout({ outline: e.target.value as typeof outlineOptions[number]['value'] })}
                className="osb-select flex h-11 w-full rounded-xl border border-border/70 bg-muted/[0.08] px-3 pr-10 text-sm outline-none focus:border-foreground/25"
              >
                {outlineOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="survey-spacing" className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Spacing
              </Label>
              <select
                id="survey-spacing"
                value={mergedAppearance.layout?.questionSpacing}
                onChange={(e) => updateLayout({ questionSpacing: e.target.value as typeof spacingOptions[number]['value'] })}
                className="osb-select flex h-11 w-full rounded-xl border border-border/70 bg-muted/[0.08] px-3 pr-10 text-sm outline-none focus:border-foreground/25"
              >
                {spacingOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-border/70 bg-muted/[0.08] px-4 py-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-foreground">Progress Bar</p>
                  <p className="text-xs text-muted-foreground">Show respondents where they are in the form.</p>
                </div>
                <Switch
                  aria-label="Progress bar"
                  checked={mergedAppearance.progressBar?.enabled}
                  onCheckedChange={(checked) => updateProgress({ enabled: checked })}
                />
              </div>
            </div>

            <div className={cn('space-y-1.5', !progressEnabled && 'opacity-50')}>
              <Label
                htmlFor="survey-progress-position"
                className={cn(
                  'text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground',
                  !progressEnabled && 'cursor-not-allowed',
                )}
              >
                Progress Position
              </Label>
              <select
                id="survey-progress-position"
                value={mergedAppearance.progressBar?.position ?? 'top'}
                disabled={!progressEnabled}
                aria-disabled={!progressEnabled}
                onChange={(e) => updateProgress({ position: e.target.value as typeof progressPositions[number] })}
                className={cn(
                  'osb-select flex h-11 w-full rounded-xl border border-border/70 bg-muted/[0.08] px-3 pr-10 text-sm outline-none focus:border-foreground/25',
                  !progressEnabled && 'cursor-not-allowed pointer-events-none',
                )}
              >
                {progressPositions.map((option) => (
                  <option key={option} value={option}>
                    {option === 'top' ? 'Top' : 'Bottom'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-border/70 bg-muted/[0.08] px-4 py-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-foreground">Product Branding</p>
                <p className="text-xs text-muted-foreground">Show the platform attribution in the public footer.</p>
              </div>
              <Switch
                aria-label="Product branding"
                checked={mergedAppearance.layout?.showProductBranding}
                onCheckedChange={(checked) => updateLayout({ showProductBranding: checked })}
              />
            </div>
          </div>
        </div>

        <div className="rounded-b-[34px] bg-muted/[0.05] px-6 py-8 sm:px-8 lg:rounded-none lg:rounded-br-[34px]">
          <div className="lg:sticky lg:top-6 lg:self-start">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Preview
            </p>
            {(() => {
              const themeStyles = getPublicSurveyThemeStyles(mergedAppearance);
              const width = mergedAppearance.layout?.width ?? 'standard';
              const previewWidth = width === 'narrow'
                ? '62%'
                : width === 'wide'
                  ? '92%'
                  : width === 'full'
                    ? '100%'
                    : '78%';
              const widthLabel = widthOptions.find((o) => o.value === width)?.label ?? 'Standard';
              const cardLabel = cardStyles.find((o) => o.value === mergedAppearance.layout?.cardStyle)?.label
                ?? 'Elevated';
              const spacingLabel = spacingOptions.find((o) => o.value === mergedAppearance.layout?.questionSpacing)?.label
                ?? 'Comfortable';

              const progressAtTop = (mergedAppearance.progressBar?.position ?? 'top') === 'top';
              const showProductBranding = mergedAppearance.layout?.showProductBranding !== false;

              const progressBlock = progressEnabled ? (
                <div className="w-full space-y-2" data-progress-position={progressAtTop ? 'top' : 'bottom'}>
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ opacity: 0.72 }}>
                    <span>Page 2 of 4</span>
                    <span>52% complete</span>
                  </div>
                  <div className="h-2 rounded-full" style={{ background: 'var(--survey-border)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: '52%',
                        background: 'var(--survey-progress)',
                      }}
                    />
                  </div>
                </div>
              ) : null;

              const continueButton = (
                <div
                  className="inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold"
                  style={{
                    background: 'var(--survey-primary)',
                    color: 'var(--survey-primary-foreground)',
                    boxShadow: mergedAppearance.buttons?.shadow
                      ? '0 18px 36px rgba(15,15,15,0.14)'
                      : 'none',
                  }}
                >
                  Continue
                </div>
              );

              return (
                <div
                  className="mt-4 overflow-hidden rounded-[28px] border border-border/60 p-4"
                  style={{
                    ...themeStyles,
                    background: 'var(--survey-background)',
                  }}
                >
                  <div className="mx-auto space-y-3 transition-all" style={{ width: previewWidth }}>
                    <div
                      className="overflow-hidden transition-all"
                      style={{
                        background: 'var(--survey-card-background)',
                        borderColor: 'var(--survey-border)',
                        borderStyle: 'solid',
                        borderWidth: 'var(--survey-card-border-width)',
                        borderRadius: 'var(--survey-card-radius)',
                        boxShadow: 'var(--survey-card-shadow)',
                        padding: 'var(--survey-content-padding)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--survey-content-gap)',
                        color: 'var(--survey-text)',
                        fontFamily: 'var(--survey-font-body)',
                      }}
                    >
                      <div
                        className="text-2xl leading-tight sm:text-3xl"
                        style={{ fontFamily: 'var(--survey-font-heading)' }}
                      >
                        A more intentional public form
                      </div>
                      <p className="text-sm leading-6" style={{ opacity: 0.75 }}>
                        {widthLabel} · {cardLabel} · {spacingLabel} spacing
                        {progressEnabled ? ` · Progress ${progressAtTop ? 'top' : 'bottom'}` : ''}
                      </p>
                      {/* Progress sits directly above/below the Continue CTA */}
                      {progressEnabled && progressAtTop ? progressBlock : null}
                      {continueButton}
                      {progressEnabled && !progressAtTop ? progressBlock : null}
                    </div>
                    {showProductBranding ? (
                      <p className="pt-1 text-center text-[10px] font-bold uppercase tracking-widest" style={{ opacity: 0.42 }}>
                        Built with Survey-Builder
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </section>
  );
};
