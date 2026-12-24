import type {
  AnswerValue,
  FileUploadAnswerValue,
  MatrixAnswerValue,
  PaymentAnswerValue,
  Question,
  RankingAnswerValue,
  SignatureAnswerValue,
  UploadedFileValue,
  VerificationAnswerValue,
} from '@/types/survey';
import { validateDateRangeValue, validateDateValue, validateTimeValue } from '@/lib/date-time';
import { npsFollowUpKey, parseNpsScore } from '@/lib/nps';

const encodeArrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;

  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }

  return btoa(binary);
};

const buildOptionLabelMap = (question: Question): Map<string, string> =>
  new Map(question.options.map((option) => [option.id, option.text]));

const buildMatrixColumnLabelMap = (question: Question): Map<string, string> =>
  new Map((question.matrixColumns || []).map((option) => [option.id, option.text]));

export const isRankingAnswerValue = (value: AnswerValue | undefined): value is RankingAnswerValue =>
  typeof value === 'object' && value !== null && 'kind' in value && value.kind === 'ranking';

export const isMatrixAnswerValue = (value: AnswerValue | undefined): value is MatrixAnswerValue =>
  typeof value === 'object' && value !== null && 'kind' in value && value.kind === 'matrix';

export const isFileUploadAnswerValue = (value: AnswerValue | undefined): value is FileUploadAnswerValue =>
  typeof value === 'object' && value !== null && 'kind' in value && value.kind === 'fileUpload';

export const isSignatureAnswerValue = (value: AnswerValue | undefined): value is SignatureAnswerValue =>
  typeof value === 'object' && value !== null && 'kind' in value && value.kind === 'signature';

export const isVerificationAnswerValue = (value: AnswerValue | undefined): value is VerificationAnswerValue =>
  typeof value === 'object' && value !== null && 'kind' in value && value.kind === 'verification';

export const isPaymentAnswerValue = (value: AnswerValue | undefined): value is PaymentAnswerValue =>
  typeof value === 'object' && value !== null && 'kind' in value && value.kind === 'payment';

export const isAnswerValueEmpty = (value: AnswerValue | undefined): boolean => {
  if (value === undefined || value === null) {
    return true;
  }

  if (typeof value === 'string') {
    return value.trim() === '';
  }

  if (Array.isArray(value)) {
    return value.length === 0;
  }

  if (isRankingAnswerValue(value)) {
    return value.orderedOptionIds.length === 0;
  }

  if (isMatrixAnswerValue(value)) {
    return Object.keys(value.selections).length === 0;
  }

  if (isFileUploadAnswerValue(value)) {
    return value.files.length === 0;
  }

  if (isSignatureAnswerValue(value)) {
    return value.dataUrl.trim() === '';
  }

  if (isVerificationAnswerValue(value)) {
    return !value.verified;
  }

  if (isPaymentAnswerValue(value)) {
    return !value.confirmed;
  }

  return false;
};

export const validateNumericAnswer = (
  question: Question,
  value: AnswerValue | undefined,
): string | null => {
  if (question.inputType !== 'number') {
    return null;
  }

  if (value === undefined || isAnswerValueEmpty(value)) {
    return null;
  }

  if (typeof value !== 'string' && typeof value !== 'number') {
    return 'Enter a valid number.';
  }

  const raw = String(value).trim();
  if (!/^-?\d+(\.\d+)?$/.test(raw)) {
    return 'Enter a valid number.';
  }

  const numeric = Number(raw);
  if (!Number.isFinite(numeric)) {
    return 'Enter a valid number.';
  }

  const { minValue, maxValue } = question;
  if (typeof minValue === 'number' && typeof maxValue === 'number' && (numeric < minValue || numeric > maxValue)) {
    return `Enter a number between ${minValue} and ${maxValue}.`;
  }
  if (typeof minValue === 'number' && numeric < minValue) {
    return `Enter a number of at least ${minValue}.`;
  }
  if (typeof maxValue === 'number' && numeric > maxValue) {
    return `Enter a number no greater than ${maxValue}.`;
  }

  return null;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_ALLOWED_PATTERN = /^\+?[0-9\s().-]+$/;

/**
 * Validates length limits and the format of email / phone / URL / text answers.
 * Empty answers are not checked here (required-ness is handled separately).
 */
export const validateTextAnswer = (
  question: Question,
  value: AnswerValue | undefined,
): string | null => {
  if (question.type !== 'text' || question.inputType === 'number') {
    return null;
  }

  if (typeof value !== 'string' || value.trim() === '') {
    return null;
  }

  const text = value.trim();
  const { minLength, maxLength } = question;

  if (typeof minLength === 'number' && minLength > 0 && text.length < minLength) {
    return `Enter at least ${minLength} characters.`;
  }

  if (typeof maxLength === 'number' && maxLength > 0 && text.length > maxLength) {
    return `Enter no more than ${maxLength} characters.`;
  }

  switch (question.inputType) {
    case 'email':
      return EMAIL_PATTERN.test(text) ? null : 'Please enter a valid email address.';
    case 'tel': {
      const digits = text.replace(/\D/g, '');
      return PHONE_ALLOWED_PATTERN.test(text) && digits.length >= 7 && digits.length <= 15
        ? null
        : 'Please enter a valid phone number.';
    }
    case 'url':
      try {
        const parsed = new URL(text);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:'
          ? null
          : 'Enter a valid URL starting with http:// or https://.';
      } catch {
        return 'Enter a valid URL starting with http:// or https://.';
      }
    case 'date':
      return validateDateValue(text, { min: question.minDate, max: question.maxDate });
    case 'dateRange': {
      const [from, to] = text.split('/');
      return validateDateRangeValue({ from, to }, { min: question.minDate, max: question.maxDate });
    }
    case 'time':
      return validateTimeValue(text, { min: question.minTime, max: question.maxTime });
    default:
      return null;
  }
};

export const validateRequiredAnswer = (
  question: Question,
  value: AnswerValue | undefined,
): string | null => {
  if (question.type === 'nps') {
    const isEmpty = value === undefined || isAnswerValueEmpty(value);
    if (isEmpty) {
      return question.isRequired ? 'Please choose a score from 0 to 10.' : null;
    }
    return parseNpsScore(value) === null ? 'Please choose a score from 0 to 10.' : null;
  }

  if (question.isRequired) {
    if (value === undefined || isAnswerValueEmpty(value)) {
      if (question.type === 'recaptcha') {
        return 'Please complete the verification step.';
      }

      if (question.type === 'payment') {
        return 'Please confirm the payment step.';
      }

      return 'This field is required.';
    }

    if (question.type === 'matrix' && isMatrixAnswerValue(value)) {
      const totalRows = question.options.length;
      const answeredRows = Object.keys(value.selections).length;

      if (answeredRows < totalRows) {
        return 'Please answer each row.';
      }
    }

    if (question.type === 'ranking' && isRankingAnswerValue(value)) {
      if (value.orderedOptionIds.length < question.options.length) {
        return 'Please complete the ranking.';
      }
    }
  }

  return validateNumericAnswer(question, value) ?? validateTextAnswer(question, value);
};

export const getAnswerAnalyticsValues = (
  question: Question,
  value: AnswerValue | undefined,
): string[] => {
  if (value === undefined) {
    return [];
  }

  if (typeof value === 'string') {
    const choiceLike = question.type === 'multipleChoice'
      || question.type === 'checkboxes'
      || question.type.startsWith('likert');
    if (choiceLike) {
      const option = question.options.find((candidate) => candidate.id === value || candidate.text === value);
      const label = option?.text?.trim();
      return [label || value];
    }
    return [value];
  }

  if (Array.isArray(value)) {
    const choiceLike = question.type === 'checkboxes';
    if (choiceLike) {
      return value.map((entry) => {
        const option = question.options.find((candidate) => candidate.id === entry || candidate.text === entry);
        return option?.text?.trim() || String(entry);
      });
    }
    return value.map((entry) => String(entry));
  }

  if (isRankingAnswerValue(value)) {
    const optionMap = buildOptionLabelMap(question);
    const labels = value.orderedOptionIds.map((optionId, index) => `${index + 1}. ${optionMap.get(optionId) || optionId}`);
    return labels.length > 0 ? [labels.join(' > ')] : [];
  }

  if (isMatrixAnswerValue(value)) {
    const rowMap = buildOptionLabelMap(question);
    const columnMap = buildMatrixColumnLabelMap(question);

    return Object.entries(value.selections).map(([rowId, columnId]) => {
      const rowLabel = rowMap.get(rowId) || rowId;
      const columnLabel = columnMap.get(columnId) || columnId;
      return `${rowLabel}: ${columnLabel}`;
    });
  }

  if (isFileUploadAnswerValue(value)) {
    return value.files.length > 0
      ? value.files.map((file) => file.name)
      : [];
  }

  if (isSignatureAnswerValue(value)) {
    return ['Signed'];
  }

  if (isVerificationAnswerValue(value)) {
    return [value.verified ? 'Verified' : 'Not verified'];
  }

  if (isPaymentAnswerValue(value)) {
    return [value.confirmed ? 'Payment confirmed' : 'Payment pending'];
  }

  return [];
};

export const serializeFilesForAnswer = async (
  files: File[] | FileList,
  maxBytes = 2 * 1024 * 1024,
): Promise<FileUploadAnswerValue> => {
  const fileArray = Array.from(files);
  const serializedFiles: UploadedFileValue[] = [];

  for (const file of fileArray) {
    if (file.size > maxBytes) {
      throw new Error(`"${file.name}" exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB limit.`);
    }

    const base64 = encodeArrayBufferToBase64(await file.arrayBuffer());
    serializedFiles.push({
      name: file.name,
      type: file.type,
      size: file.size,
      lastModified: file.lastModified,
      dataUrl: `data:${file.type || 'application/octet-stream'};base64,${base64}`,
    });
  }

  return {
    kind: 'fileUpload',
    files: serializedFiles,
  };
};

export const getFirstValidationError = (
  questions: Question[],
  answers: Record<string, AnswerValue>,
): { questionId: string; message: string } | null => {
  for (const question of questions) {
    const error = validateRequiredAnswer(question, answers[question.id]);
    if (error) {
      return {
        questionId: question.id,
        message: error,
      };
    }

    if (
      question.type === 'nps'
      && question.npsFollowUp?.enabled
      && question.npsFollowUp.required
      && parseNpsScore(answers[question.id]) !== null
    ) {
      const followUp = answers[npsFollowUpKey(question.id)];
      if (followUp === undefined || isAnswerValueEmpty(followUp)) {
        return {
          questionId: question.id,
          message: 'Please tell us why you chose this score.',
        };
      }
    }
  }

  return null;
};
