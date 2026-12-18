import type { SurveyAppearance, SurveyBranding, SurveyBrandingAsset } from '@/types/survey';

export const DEFAULT_SURVEY_APPEARANCE: SurveyAppearance = {
  themeMode: 'custom',
  colors: {
    background: '#f6f5f3',
    cardBackground: '#ffffff',
    text: '#1b1b18',
    primary: '#171717',
    primaryForeground: '#ffffff',
    border: '#e5e2dc',
    progress: '#171717',
  },
  fonts: {
    heading: '"Inter", system-ui, sans-serif',
    body: '"Inter", system-ui, sans-serif',
    source: 'google',
  },
  layout: {
    width: 'standard',
    cardStyle: 'elevated',
    questionSpacing: 'comfortable',
    outline: 'subtle',
    showProductBranding: true,
  },
  inputs: {
    style: 'rounded',
    borderWidth: 1,
  },
  buttons: {
    style: 'pill',
    shadow: true,
  },
  progressBar: {
    enabled: true,
    position: 'top',
  },
  customCss: '',
};

const normalizeCardStyle = (value?: string) => {
  if (value === 'sharp' || value === 'flat' || value === 'minimal') return 'minimal' as const;
  if (value === 'outline' || value === 'outlined') return 'outlined' as const;
  if (value === 'soft' || value === 'elevated') return 'elevated' as const;
  return 'elevated' as const;
};

const normalizeSpacing = (value?: string) => {
  if (value === 'spacious' || value === 'relaxed') return 'relaxed' as const;
  if (value === 'compact') return 'compact' as const;
  return 'comfortable' as const;
};

const normalizeWidth = (value?: string) => {
  if (value === 'compact' || value === 'narrow') return 'narrow' as const;
  if (value === 'wide') return 'wide' as const;
  if (value === 'full') return 'full' as const;
  return 'standard' as const;
};

export const mergeSurveyAppearance = (
  appearance?: SurveyAppearance,
): SurveyAppearance => {
  const mergedLayout = {
    ...DEFAULT_SURVEY_APPEARANCE.layout,
    ...appearance?.layout,
  };

  return {
    ...DEFAULT_SURVEY_APPEARANCE,
    ...appearance,
    colors: {
      ...DEFAULT_SURVEY_APPEARANCE.colors,
      ...appearance?.colors,
    },
    fonts: {
      ...DEFAULT_SURVEY_APPEARANCE.fonts,
      ...appearance?.fonts,
    },
    layout: {
      ...mergedLayout,
      width: normalizeWidth(mergedLayout.width),
      cardStyle: normalizeCardStyle(mergedLayout.cardStyle),
      questionSpacing: normalizeSpacing(mergedLayout.questionSpacing),
      outline: mergedLayout.outline ?? 'subtle',
    },
    inputs: {
      ...DEFAULT_SURVEY_APPEARANCE.inputs,
      ...appearance?.inputs,
    },
    buttons: {
      ...DEFAULT_SURVEY_APPEARANCE.buttons,
      ...appearance?.buttons,
    },
    progressBar: {
      ...DEFAULT_SURVEY_APPEARANCE.progressBar,
      ...appearance?.progressBar,
    },
  };
};

export const normalizeBrandingAsset = (
  value?: string | SurveyBrandingAsset | null,
): SurveyBrandingAsset | undefined => {
  if (!value) return undefined;
  if (typeof value === 'string') {
    return value.trim() ? { url: value.trim() } : undefined;
  }
  if (typeof value.url === 'string' && value.url.trim()) {
    return {
      url: value.url.trim(),
      ...(value.alt ? { alt: value.alt } : {}),
      ...(typeof value.width === 'number' ? { width: value.width } : {}),
      ...(value.height ? { height: value.height } : {}),
    };
  }
  return undefined;
};

export const mergeSurveyBranding = (
  branding?: SurveyBranding,
): SurveyBranding => ({
  logo: normalizeBrandingAsset(branding?.logo),
  coverImage: normalizeBrandingAsset(branding?.coverImage),
});
