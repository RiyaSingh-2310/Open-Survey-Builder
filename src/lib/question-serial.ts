import type { Question } from '@/types/survey';
import { isContentBlock } from '@/features/survey-editor/lib/editor-blocks';

/**
 * Questions that receive a respondent-facing serial number.
 * Content/layout blocks and system fields are excluded.
 * Manually hidden blocks are excluded so numbering stays consecutive for visible items.
 */
export const isNumberedSurveyQuestion = (question: Question): boolean => {
  if (isContentBlock(question)) return false;
  if (question.type === 'hiddenField' || question.type === 'calculatedField') return false;
  if (question.isVisible === false) return false;
  return true;
};

/**
 * 1-based display ordinal for a question among numbered questions in order.
 * Returns null when the question should not show a serial number.
 */
export const getQuestionSerialNumber = (
  orderedQuestions: Question[],
  questionId: string,
): number | null => {
  let serial = 0;
  for (const question of orderedQuestions) {
    if (!isNumberedSurveyQuestion(question)) continue;
    serial += 1;
    if (question.id === questionId) return serial;
  }
  return null;
};

/**
 * Build a map of questionId → serial number for efficient rendering.
 */
export const buildQuestionSerialMap = (
  orderedQuestions: Question[],
): Map<string, number> => {
  const map = new Map<string, number>();
  let serial = 0;
  for (const question of orderedQuestions) {
    if (!isNumberedSurveyQuestion(question)) continue;
    serial += 1;
    map.set(question.id, serial);
  }
  return map;
};
