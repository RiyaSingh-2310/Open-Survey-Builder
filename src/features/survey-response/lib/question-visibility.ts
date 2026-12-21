import type { AnswerValue, LogicCondition, Question, QuestionLogic } from '@/types/survey';
import {
  evaluateConditionGroup,
  evaluateLegacyConditionalLogic,
  type ConditionGroup,
  type ConditionLeaf,
  type ExpressionRuntimeContext,
} from './expression-runtime';

const mapLogicOperator = (
  operator: LogicCondition['operator'],
): ConditionLeaf['operator'] => {
  switch (operator) {
    case 'is':
      return 'equals';
    case 'isNot':
      return 'notEquals';
    case 'isEmpty':
      return 'isNotAnswered';
    case 'isNotEmpty':
      return 'isAnswered';
    case 'isAnyOf':
      return 'equals';
    case 'isNotAnyOf':
      return 'notEquals';
    default:
      return 'equals';
  }
};

const mapLogicConditions = (logic: QuestionLogic): ConditionGroup => {
  const conditions: Array<ConditionLeaf | ConditionGroup> = (logic.conditions || []).map((condition) => {
    const leaf: ConditionLeaf = {
      field: condition.questionId.startsWith('question:')
        ? condition.questionId
        : `question:${condition.questionId}`,
      operator: mapLogicOperator(condition.operator),
      value: condition.operator === 'isAnyOf' || condition.operator === 'isNotAnyOf'
        ? condition.values
        : condition.values?.[0],
    };
    return leaf;
  });

  // Older editor builds persisted the AND/OR toggle as `conditionOperator`.
  const legacyMatch = (logic as QuestionLogic & { conditionOperator?: 'all' | 'any' }).conditionOperator;

  return {
    operator: (logic.match ?? legacyMatch) === 'any' ? 'any' : 'all',
    conditions,
  };
};

const isLogicEnabled = (logic?: QuestionLogic | null): logic is QuestionLogic => (
  Boolean(logic) && logic.enabled !== false && Array.isArray(logic.conditions) && logic.conditions.length > 0
);

export const buildVisibilityContext = (
  questions: Question[],
  answers: Record<string, AnswerValue>,
  extras?: Partial<ExpressionRuntimeContext>,
): ExpressionRuntimeContext => ({
  answers,
  questions,
  hiddenFields: extras?.hiddenFields || {},
  computedFields: extras?.computedFields || {},
  meta: extras?.meta || {},
});

/**
 * Resolves which questions should be visible given current answers.
 * Supports legacy conditionalLogic and advanced question.logic show/hide actions.
 */
export const resolveQuestionVisibility = (
  questions: Question[],
  answers: Record<string, AnswerValue>,
  extras?: Partial<ExpressionRuntimeContext>,
): Map<string, boolean> => {
  const context = buildVisibilityContext(questions, answers, extras);
  const visibility = new Map<string, boolean>();

  questions.forEach((question) => {
    const baseVisible = question.isVisible !== false;
    const legacyVisible = evaluateLegacyConditionalLogic(question.conditionalLogic, context);
    visibility.set(question.id, baseVisible && legacyVisible);
  });

  // Targets that are only revealed via show_block start hidden until shown.
  const showTargets = new Set<string>();
  questions.forEach((question) => {
    if (!isLogicEnabled(question.logic)) {
      return;
    }
    question.logic.actions?.forEach((action) => {
      if (action.type === 'show_block' && action.targetId) {
        showTargets.add(action.targetId);
      }
    });
  });

  showTargets.forEach((targetId) => {
    if (visibility.has(targetId)) {
      visibility.set(targetId, false);
    }
  });

  questions.forEach((question) => {
    if (!isLogicEnabled(question.logic)) {
      return;
    }

    const matched = evaluateConditionGroup(mapLogicConditions(question.logic), context);
    if (!matched) {
      return;
    }

    question.logic.actions?.forEach((action) => {
      if (!action.targetId || !visibility.has(action.targetId)) {
        return;
      }
      if (action.type === 'hide_block') {
        visibility.set(action.targetId, false);
      }
      if (action.type === 'show_block') {
        visibility.set(action.targetId, true);
      }
    });
  });

  return visibility;
};

export const isQuestionVisibleForAnswers = (
  question: Question,
  questions: Question[],
  answers: Record<string, AnswerValue>,
  extras?: Partial<ExpressionRuntimeContext>,
): boolean => {
  const visibility = resolveQuestionVisibility(questions, answers, extras);
  return visibility.get(question.id) !== false;
};
