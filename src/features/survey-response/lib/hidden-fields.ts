import type { HiddenFieldDefinition, Question } from '@/types/survey';

export const resolveHiddenFieldValues = (
  hiddenFields: HiddenFieldDefinition[] = [],
  searchParams: URLSearchParams,
) => hiddenFields.reduce<Record<string, string>>((acc, field) => {
  const key = field.key?.trim();

  if (!key) {
    return acc;
  }

  const queryValue = searchParams.get(key);
  const shouldUseQuery = field.allowQueryOverride && typeof queryValue === 'string' && queryValue.length > 0;
  const resolvedValue = shouldUseQuery ? queryValue : field.defaultValue?.trim();

  if (resolvedValue) {
    acc[key] = resolvedValue;
  }

  return acc;
}, {});

/** Hidden / calculated blocks hold data only and must never be shown to respondents. */
export const isSystemFieldBlock = (question: Pick<Question, 'type'>): boolean =>
  question.type === 'hiddenField' || question.type === 'calculatedField';

/**
 * Resolves the value of every Hidden field block: `?<fieldKey>=value` in the page URL wins,
 * otherwise the block's default value is used. Empty values are omitted.
 */
export const resolveHiddenFieldBlockValues = (
  questions: Question[] = [],
  searchParams: URLSearchParams,
): Record<string, string> => questions.reduce<Record<string, string>>((acc, question) => {
  if (question.type !== 'hiddenField') {
    return acc;
  }

  const key = question.fieldKey?.trim();
  if (!key) {
    return acc;
  }

  const queryValue = searchParams.get(key);
  const value = queryValue && queryValue.length > 0 ? queryValue : question.fieldDefaultValue?.trim();
  if (value) {
    acc[key] = value;
  }

  return acc;
}, {});

export const buildHiddenFieldMetadata = (hiddenFieldValues: Record<string, string>) => (
  Object.keys(hiddenFieldValues).length > 0
    ? {
      hiddenFields: hiddenFieldValues,
    }
    : {}
);
