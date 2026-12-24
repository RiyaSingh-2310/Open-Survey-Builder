import type { CSSProperties } from 'react';

import type { SurveyAppearance } from '@/types/survey';
import { mergeSurveyAppearance } from '@/features/survey-editor/lib/survey-appearance';
import { ensureSurveyFontsLoaded } from '@/features/survey-editor/lib/survey-fonts';

export interface PublicSurveyProgressState {
  currentPage: number;
  totalPages: number;
  unit?: 'page' | 'question';
}

export const getPublicSurveyThemeStyles = (appearance?: SurveyAppearance): CSSProperties => {
  const merged = mergeSurveyAppearance(appearance);
  ensureSurveyFontsLoaded(merged.fonts?.heading, merged.fonts?.body);

  const outline = merged.layout?.outline ?? 'subtle';
  const cardStyle = merged.layout?.cardStyle ?? 'elevated';
  // Outlined cards always show a border; minimal/elevated respect outline intensity.
  const borderWidth = cardStyle === 'outlined'
    ? (outline === 'strong' ? '2px' : '1.5px')
    : outline === 'none'
      ? '0px'
      : outline === 'strong'
        ? '2px'
        : '1px';
  const shadow = cardStyle === 'elevated'
    ? '0 24px 90px rgba(15,15,15,0.12)'
    : cardStyle === 'outlined'
      ? 'none'
      : 'none';
  const radius = cardStyle === 'minimal' ? '12px' : cardStyle === 'outlined' ? '24px' : '32px';
  const spacing = merged.layout?.questionSpacing ?? 'comfortable';
  const contentGap = spacing === 'compact' ? '0.75rem' : spacing === 'relaxed' ? '2.25rem' : '1.5rem';
  const contentPadding = spacing === 'compact' ? '1.25rem' : spacing === 'relaxed' ? '2.75rem' : '2rem';

  return {
    '--survey-background': merged.colors?.background,
    '--survey-card-background': merged.colors?.cardBackground,
    '--survey-text': merged.colors?.text,
    '--survey-primary': merged.colors?.primary,
    '--survey-primary-foreground': merged.colors?.primaryForeground,
    '--survey-border': merged.colors?.border,
    '--survey-progress': merged.colors?.progress,
    '--survey-font-heading': merged.fonts?.heading,
    '--survey-font-body': merged.fonts?.body,
    '--survey-card-border-width': borderWidth,
    '--survey-card-shadow': shadow,
    '--survey-card-radius': radius,
    '--survey-content-gap': contentGap,
    '--survey-content-padding': contentPadding,
    backgroundColor: 'var(--survey-background)',
    color: 'var(--survey-text)',
    fontFamily: 'var(--survey-font-body)',
  } as CSSProperties;
};

export const getPublicSurveyWidthClass = (appearance?: SurveyAppearance) => {
  const width = mergeSurveyAppearance(appearance).layout?.width;

  switch (width) {
    case 'narrow':
    case 'compact':
      return 'max-w-3xl';
    case 'wide':
      return 'max-w-6xl';
    case 'full':
      return 'max-w-none';
    case 'standard':
    default:
      return 'max-w-5xl';
  }
};

export const shouldShowProductBranding = (appearance?: SurveyAppearance) => (
  mergeSurveyAppearance(appearance).layout?.showProductBranding !== false
);

export const getProgressState = (
  appearance: SurveyAppearance | undefined,
  progress?: PublicSurveyProgressState,
) => {
  const progressSettings = mergeSurveyAppearance(appearance).progressBar;

  if (!progress || progress.totalPages < 1) {
    return null;
  }
  if (progress.unit !== 'question' && (!progressSettings?.enabled || progress.totalPages <= 1)) {
    return null;
  }
  if (progress.unit === 'question' && progressSettings?.enabled === false) {
    return null;
  }

  const currentPage = Math.max(1, Math.min(progress.currentPage, progress.totalPages));
  const value = Math.round((currentPage / progress.totalPages) * 100);
  const unitLabel = progress.unit === 'question' ? 'Question' : 'Page';

  return {
    position: progressSettings?.position ?? 'top',
    currentPage,
    totalPages: progress.totalPages,
    value,
    summaryLabel: `${unitLabel} ${currentPage} of ${progress.totalPages}`,
    valueLabel: `${value}% complete`,
  };
};
