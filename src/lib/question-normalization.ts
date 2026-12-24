import { inferBlockTypeFromQuestion } from '@/features/survey-editor/lib/editor-blocks';
import { buildNpsOptions } from '@/lib/nps';
import {
  LIKERT_10_LABELS,
  LIKERT_5_LABELS,
  LIKERT_7_LABELS,
  type Question,
  type QuestionOption,
  type QuestionType,
} from '@/types/survey';

const isRecord = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);

export const getDefaultLikertLabels = (type: QuestionType | string): string[] => {
  if (type === 'likert5') {
    return [...LIKERT_5_LABELS];
  }
  if (type === 'likert7') {
    return [...LIKERT_7_LABELS];
  }
  if (type === 'likert10') {
    return [...LIKERT_10_LABELS];
  }
  return [];
};

export const buildLikertOptions = (
  type: QuestionType | string,
  questionId = 'question',
): QuestionOption[] => (
  getDefaultLikertLabels(type).map((label, index) => ({
    id: `likert-${questionId}-${index}`,
    text: label,
  }))
);

export const normalizeQuestionOption = (
  option: unknown,
  index: number,
  prefix = 'option',
): QuestionOption => {
  if (typeof option === 'string' || typeof option === 'number' || typeof option === 'boolean') {
    const text = String(option);
    return {
      id: `${prefix}-${index + 1}`,
      text,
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
      id,
      text,
      ...(isRecord(option.media) ? { media: option.media as unknown as QuestionOption['media'] } : {}),
      ...(typeof option.value === 'string' ? { value: option.value } : {}),
      ...(option.fixed === true ? { fixed: true } : {}),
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

export const normalizeQuestionOptions = (
  options: unknown,
  prefix = 'option',
): QuestionOption[] => {
  if (!Array.isArray(options)) {
    return [];
  }

  return options.map((option, index) => normalizeQuestionOption(option, index, prefix));
};

const normalizeMatrixColumns = (raw: Record<string, unknown>): QuestionOption[] => {
  if (Array.isArray(raw.matrixColumns)) {
    return normalizeQuestionOptions(raw.matrixColumns, 'column');
  }
  if (Array.isArray(raw.columns)) {
    return normalizeQuestionOptions(raw.columns, 'column');
  }
  return [];
};

const normalizeMatrixRows = (raw: Record<string, unknown>, options: QuestionOption[]): QuestionOption[] => {
  if (options.length > 0) {
    return options;
  }
  if (Array.isArray(raw.rows)) {
    return normalizeQuestionOptions(raw.rows, 'row');
  }
  return [];
};

export const normalizeQuestion = (rawQuestion: unknown): Question => {
  const raw = isRecord(rawQuestion) ? rawQuestion : {};
  const type = (typeof raw.type === 'string' ? raw.type : 'text') as QuestionType;
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id : crypto.randomUUID();
  let options = normalizeQuestionOptions(raw.options, 'option');

  if ((type === 'likert5' || type === 'likert7' || type === 'likert10') && options.length === 0) {
    options = buildLikertOptions(type, id);
  }

  if (type === 'nps' && options.length === 0) {
    options = buildNpsOptions();
  }

  if (type === 'matrix') {
    options = normalizeMatrixRows(raw, options);
  }

  const matrixColumns = type === 'matrix' ? normalizeMatrixColumns(raw) : undefined;
  const inputType = typeof raw.inputType === 'string' ? (raw.inputType as Question['inputType']) : undefined;
  const contentKind = typeof raw.contentKind === 'string' ? (raw.contentKind as Question['contentKind']) : undefined;
  const blockType = typeof raw.blockType === 'string'
    ? (raw.blockType as Question['blockType'])
    : inferBlockTypeFromQuestion({ type, inputType, contentKind });

  return {
    id,
    type,
    text: typeof raw.text === 'string' ? raw.text : '',
    description: typeof raw.description === 'string' ? raw.description : undefined,
    isRequired: Boolean(raw.isRequired),
    options,
    blockType,
    ...(matrixColumns && matrixColumns.length > 0 ? { matrixColumns } : {}),
    ...(typeof raw.maxSelections === 'number' ? { maxSelections: raw.maxSelections } : {}),
    ...(typeof raw.minLength === 'number' ? { minLength: raw.minLength } : {}),
    ...(typeof raw.maxLength === 'number' ? { maxLength: raw.maxLength } : {}),
    ...(typeof raw.minValue === 'number' ? { minValue: raw.minValue } : {}),
    ...(typeof raw.maxValue === 'number' ? { maxValue: raw.maxValue } : {}),
    ...(typeof raw.minDate === 'string' && raw.minDate ? { minDate: raw.minDate } : {}),
    ...(typeof raw.maxDate === 'string' && raw.maxDate ? { maxDate: raw.maxDate } : {}),
    ...(typeof raw.minTime === 'string' && raw.minTime ? { minTime: raw.minTime } : {}),
    ...(typeof raw.maxTime === 'string' && raw.maxTime ? { maxTime: raw.maxTime } : {}),
    ...(isRecord(raw.media) ? { media: raw.media as unknown as Question['media'] } : {}),
    ...(typeof raw.figmaPrototypeUrl === 'string' ? { figmaPrototypeUrl: raw.figmaPrototypeUrl } : {}),
    ...(typeof raw.figmaScreenshot === 'string' ? { figmaScreenshot: raw.figmaScreenshot } : {}),
    ...(isRecord(raw.conditionalLogic) ? { conditionalLogic: raw.conditionalLogic as unknown as Question['conditionalLogic'] } : {}),
    ...(typeof raw.customLikertLabels === 'boolean' ? { customLikertLabels: raw.customLikertLabels } : {}),
    ...(raw.isVisible !== undefined ? { isVisible: Boolean(raw.isVisible) } : { isVisible: true }),
    ...(inputType ? { inputType } : {}),
    ...(typeof raw.placeholder === 'string' ? { placeholder: raw.placeholder } : {}),
    ...(typeof raw.badgeType === 'string' ? { badgeType: raw.badgeType as Question['badgeType'] } : {}),
    ...(typeof raw.allowOther === 'boolean' ? { allowOther: raw.allowOther } : {}),
    ...(typeof raw.scale === 'number' ? { scale: raw.scale } : {}),
    ...(typeof raw.scaleStart === 'number' ? { scaleStart: raw.scaleStart } : {}),
    ...(typeof raw.scaleEnd === 'number' ? { scaleEnd: raw.scaleEnd } : {}),
    ...(typeof raw.scaleLeftLabel === 'string' ? { scaleLeftLabel: raw.scaleLeftLabel } : {}),
    ...(typeof raw.scaleCenterLabel === 'string' ? { scaleCenterLabel: raw.scaleCenterLabel } : {}),
    ...(typeof raw.scaleRightLabel === 'string' ? { scaleRightLabel: raw.scaleRightLabel } : {}),
    ...(typeof raw.mediaUrl === 'string' ? { mediaUrl: raw.mediaUrl } : {}),
    ...(typeof raw.embedUrl === 'string' ? { embedUrl: raw.embedUrl } : {}),
    ...(contentKind ? { contentKind } : {}),
    ...(typeof raw.fieldKey === 'string' ? { fieldKey: raw.fieldKey } : {}),
    ...(typeof raw.fieldDefaultValue === 'string' ? { fieldDefaultValue: raw.fieldDefaultValue } : {}),
    ...(typeof raw.fieldName === 'string' ? { fieldName: raw.fieldName } : {}),
    ...(typeof raw.fieldValueType === 'string' ? { fieldValueType: raw.fieldValueType as Question['fieldValueType'] } : {}),
    ...(raw.fieldInitialValue !== undefined ? { fieldInitialValue: raw.fieldInitialValue as Question['fieldInitialValue'] } : {}),
    ...(isRecord(raw.logic) ? { logic: raw.logic as unknown as Question['logic'] } : {}),
    ...(typeof raw.randomizeOptions === 'boolean' ? { randomizeOptions: raw.randomizeOptions } : {}),
    ...(typeof raw.randomizationGroup === 'string' && raw.randomizationGroup.trim()
      ? { randomizationGroup: raw.randomizationGroup.trim() }
      : {}),
    ...(isRecord(raw.npsFollowUp) ? { npsFollowUp: raw.npsFollowUp as Question['npsFollowUp'] } : {}),
    ...(typeof raw.recordingEnabled === 'boolean' ? { recordingEnabled: raw.recordingEnabled } : {}),
    ...(typeof raw.recordingRequired === 'boolean' ? { recordingRequired: raw.recordingRequired } : {}),
  };
};

export const normalizeQuestions = (questions: unknown): Question[] => {
  if (!Array.isArray(questions)) {
    return [];
  }

  return questions.map((question) => normalizeQuestion(question));
};

export const ensureQuestionOptionsForDisplay = (question: Question): Question => {
  if (
    (question.type === 'likert5' || question.type === 'likert7' || question.type === 'likert10') &&
    (!question.options || question.options.length === 0)
  ) {
    return {
      ...question,
      options: buildLikertOptions(question.type, question.id),
    };
  }

  return {
    ...question,
    options: normalizeQuestionOptions(question.options, 'option'),
    ...(question.type === 'matrix'
      ? {
          matrixColumns: normalizeQuestionOptions(question.matrixColumns, 'column'),
        }
      : {}),
  };
};
