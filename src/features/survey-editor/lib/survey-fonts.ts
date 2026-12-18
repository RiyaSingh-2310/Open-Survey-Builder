export interface SurveyFontOption {
  id: string;
  label: string;
  /** CSS font-family value stored in appearance.fonts */
  stack: string;
  /** Google Fonts family name; omit for system fonts */
  googleFamily?: string;
}

export const SURVEY_FONT_OPTIONS: SurveyFontOption[] = [
  { id: 'inter', label: 'Inter', stack: '"Inter", system-ui, sans-serif', googleFamily: 'Inter' },
  { id: 'roboto', label: 'Roboto', stack: '"Roboto", system-ui, sans-serif', googleFamily: 'Roboto' },
  { id: 'open-sans', label: 'Open Sans', stack: '"Open Sans", system-ui, sans-serif', googleFamily: 'Open Sans' },
  { id: 'lato', label: 'Lato', stack: '"Lato", system-ui, sans-serif', googleFamily: 'Lato' },
  { id: 'poppins', label: 'Poppins', stack: '"Poppins", system-ui, sans-serif', googleFamily: 'Poppins' },
  { id: 'montserrat', label: 'Montserrat', stack: '"Montserrat", system-ui, sans-serif', googleFamily: 'Montserrat' },
  { id: 'nunito', label: 'Nunito', stack: '"Nunito", system-ui, sans-serif', googleFamily: 'Nunito' },
  { id: 'source-sans-3', label: 'Source Sans 3', stack: '"Source Sans 3", system-ui, sans-serif', googleFamily: 'Source Sans 3' },
  { id: 'dm-sans', label: 'DM Sans', stack: '"DM Sans", system-ui, sans-serif', googleFamily: 'DM Sans' },
  { id: 'merriweather', label: 'Merriweather', stack: '"Merriweather", Georgia, serif', googleFamily: 'Merriweather' },
  { id: 'playfair', label: 'Playfair Display', stack: '"Playfair Display", Georgia, serif', googleFamily: 'Playfair Display' },
  { id: 'georgia', label: 'Georgia', stack: 'Georgia, "Times New Roman", serif' },
  { id: 'arial', label: 'Arial', stack: 'Arial, Helvetica, sans-serif' },
];

const loadedFamilies = new Set<string>();

export const resolveFontOption = (stack?: string): SurveyFontOption | undefined => {
  if (!stack) return undefined;
  const normalized = stack.toLowerCase();
  return SURVEY_FONT_OPTIONS.find((option) => (
    option.stack.toLowerCase() === normalized
    || normalized.includes(option.label.toLowerCase())
    || (option.googleFamily && normalized.includes(option.googleFamily.toLowerCase()))
  ));
};

export const ensureSurveyFontsLoaded = (...stacks: Array<string | undefined>) => {
  if (typeof document === 'undefined') return;

  const families = stacks
    .map((stack) => resolveFontOption(stack)?.googleFamily)
    .filter((family): family is string => Boolean(family))
    .filter((family) => !loadedFamilies.has(family));

  if (families.length === 0) return;

  families.forEach((family) => loadedFamilies.add(family));

  const familyQuery = [...loadedFamilies]
    .map((family) => `family=${encodeURIComponent(family).replace(/%20/g, '+')}:wght@400;500;600;700`)
    .join('&');

  const href = `https://fonts.googleapis.com/css2?${familyQuery}&display=swap`;
  let link = document.getElementById('osb-survey-fonts') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.id = 'osb-survey-fonts';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }
  link.href = href;
};
