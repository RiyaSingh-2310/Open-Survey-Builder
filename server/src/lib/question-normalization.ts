const LIKERT_5_LABELS = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'];
const LIKERT_7_LABELS = [
  'Strongly disagree',
  'Disagree',
  'Somewhat disagree',
  'Neutral',
  'Somewhat agree',
  'Agree',
  'Strongly agree',
];
const LIKERT_10_LABELS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];

const isRecord = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);

const getDefaultLikertLabels = (type: string): string[] => {
  if (type === 'likert5') return [...LIKERT_5_LABELS];
  if (type === 'likert7') return [...LIKERT_7_LABELS];
  if (type === 'likert10') return [...LIKERT_10_LABELS];
  return [];
};

const normalizeOption = (
  option: unknown,
  index: number,
  prefix: string,
): Record<string, unknown> => {
  if (typeof option === 'string' || typeof option === 'number' || typeof option === 'boolean') {
    return {
      id: `${prefix}-${index + 1}`,
      text: String(option),
    };
  }

  if (isRecord(option)) {
    const id = typeof option.id === 'string' && option.id.trim()
      ? option.id
      : typeof option.value === 'string' && option.value.trim()
        ? option.value
        : `${prefix}-${index + 1}`;
    const text = typeof option.text === 'string'
      ? option.text
      : typeof option.label === 'string'
        ? option.label
        : typeof option.value === 'string'
          ? option.value
          : `Option ${index + 1}`;

    return {
      ...option,
      id,
      text,
      ...(typeof option.jumpToQuestionId === 'string' && option.jumpToQuestionId.trim()
        ? { jumpToQuestionId: option.jumpToQuestionId.trim() }
        : {}),
    };
  }

  return {
    id: `${prefix}-${index + 1}`,
    text: `Option ${index + 1}`,
  };
};

const normalizeOptions = (options: unknown, prefix: string): Record<string, unknown>[] => {
  if (!Array.isArray(options)) {
    return [];
  }

  return options.map((option, index) => normalizeOption(option, index, prefix));
};

const buildLikertOptions = (type: string, questionId: string): Record<string, unknown>[] => (
  getDefaultLikertLabels(type).map((label, index) => ({
    id: `likert-${questionId}-${index}`,
    text: label,
  }))
);

export const normalizeSurveyQuestion = (rawQuestion: unknown): Record<string, unknown> => {
  const raw = isRecord(rawQuestion) ? { ...rawQuestion } : {};
  const type = typeof raw.type === 'string' ? raw.type : 'text';
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id : `question-${Date.now()}`;

  let options = normalizeOptions(raw.options, 'option');

  if ((type === 'likert5' || type === 'likert7' || type === 'likert10') && options.length === 0) {
    options = buildLikertOptions(type, id);
  }

  if (type === 'matrix') {
    if (options.length === 0 && Array.isArray(raw.rows)) {
      options = normalizeOptions(raw.rows, 'row');
    }

    if (!Array.isArray(raw.matrixColumns) || raw.matrixColumns.length === 0) {
      if (Array.isArray(raw.columns)) {
        raw.matrixColumns = normalizeOptions(raw.columns, 'column');
      }
    } else {
      raw.matrixColumns = normalizeOptions(raw.matrixColumns, 'column');
    }
  }

  raw.id = id;
  raw.type = type;
  raw.options = options;

  return raw;
};

export const normalizeSurveyQuestions = (questions: unknown): Record<string, unknown>[] => {
  if (!Array.isArray(questions)) {
    return [];
  }

  return questions.map((question) => normalizeSurveyQuestion(question));
};
