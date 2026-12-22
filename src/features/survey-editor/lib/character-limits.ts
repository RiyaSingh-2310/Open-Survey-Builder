/**
 * Validates one character-limit box. Empty = no limit. Returns the number (or undefined for empty) when valid, or an
 * error message. `min`/`max` are the allowed bounds for this box, `other` is the opposite limit when it is set.
 */
export const parseCharacterLimit = (
  raw: string,
  kind: 'min' | 'max',
  other: number | undefined,
): { value: number | undefined; error?: undefined } | { value?: undefined; error: string } => {
  const text = raw.trim();
  if (text === '') {
    return { value: undefined };
  }
  if (!/^\d+$/.test(text)) {
    return { error: 'Use a whole number.' };
  }
  const parsed = Number(text);
  if (!Number.isSafeInteger(parsed) || parsed > 100000) {
    return { error: 'Use a number up to 100000.' };
  }
  if (kind === 'max' && parsed < 1) {
    return { error: 'Maximum must be at least 1.' };
  }
  if (kind === 'min' && other !== undefined && parsed > other) {
    return { error: 'Minimum cannot be more than the maximum.' };
  }
  if (kind === 'max' && other !== undefined && parsed < other) {
    return { error: 'Maximum cannot be less than the minimum.' };
  }
  return { value: parsed };
};

