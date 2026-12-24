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
    case 'greaterThan':
    case 'greaterThanOrEqual':
    case 'lessThan':
    case 'lessThanOrEqual':
      return operator;
    default:
      return 'equals';
  }
};

const mapLogicCondition = (condition: LogicCondition): ConditionLeaf => ({
  field: condition.questionId.startsWith('question:')
    ? condition.questionId
    : `question:${condition.questionId}`,
  operator: mapLogicOperator(condition.operator),
  value: condition.operator === 'isAnyOf' || condition.operator === 'isNotAnyOf'
    ? condition.values
    : condition.values?.[0],
});

/** Conditions that are fully configured (a source question is chosen). */
const hasSource = (condition: LogicCondition): boolean => Boolean(condition.questionId);

export const mapLogicConditions = (logic: QuestionLogic): ConditionGroup => {
  const conditions: Array<ConditionLeaf | ConditionGroup> = [
    ...(logic.conditions || []).filter(hasSource).map(mapLogicCondition),
    // Nested groups, each with its own AND / OR.
    ...(logic.groups || [])
      .map((group) => ({
        operator: (group.match === 'any' ? 'any' : 'all') as 'all' | 'any',
        conditions: (group.conditions || []).filter(hasSource).map(mapLogicCondition),
      }))
      .filter((group) => group.conditions.length > 0),
  ];

  // Older editor builds persisted the AND/OR toggle as `conditionOperator`.
  const legacyMatch = (logic as QuestionLogic & { conditionOperator?: 'all' | 'any' }).conditionOperator;

  return {
    operator: (logic.match ?? legacyMatch) === 'any' ? 'any' : 'all',
    conditions,
  };
};

/** Number of configured conditions (flat + grouped) in a rule. */
export const countLogicConditions = (logic?: QuestionLogic | null): number => {
  if (!logic) {
    return 0;
  }
  const flat = (logic.conditions || []).filter(hasSource).length;
  const grouped = (logic.groups || []).reduce(
    (total, group) => total + (group.conditions || []).filter(hasSource).length,
    0,
  );
  return flat + grouped;
};

/** A rule that can drive show / hide / disable-completion: enabled and has at least one condition. */
export const isLogicEnabled = (logic?: QuestionLogic | null): logic is QuestionLogic => (
  Boolean(logic) && logic.enabled !== false && countLogicConditions(logic) > 0
);

/** Navigation / termination rules also apply when they have no conditions ("always"). */
export const isLogicRuleActive = (logic?: QuestionLogic | null): logic is QuestionLogic => (
  Boolean(logic) && logic.enabled !== false
);

/** True when the rule's conditions currently match (an empty rule always matches). */
export const doesLogicRuleMatch = (
  logic: QuestionLogic,
  context: ExpressionRuntimeContext,
): boolean => (
  countLogicConditions(logic) === 0 || evaluateConditionGroup(mapLogicConditions(logic), context)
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
      if (action.type !== 'hide_block' && action.type !== 'show_block') {
        return;
      }
      if (!action.targetId || !visibility.has(action.targetId)) {
        return;
      }
      visibility.set(action.targetId, action.type === 'show_block');
    });
  });

  return visibility;
};

/**
 * Resolves which questions stay interactive.
 * Targets of enable_block start disabled until a matching rule enables them.
 * disable_block turns a question off while its rule matches.
 */
export const resolveQuestionEnabled = (
  questions: Question[],
  answers: Record<string, AnswerValue>,
  extras?: Partial<ExpressionRuntimeContext>,
): Map<string, boolean> => {
  const context = buildVisibilityContext(questions, answers, extras);
  const enabled = new Map<string, boolean>();
  questions.forEach((question) => enabled.set(question.id, true));

  const enableTargets = new Set<string>();
  questions.forEach((question) => {
    if (!isLogicEnabled(question.logic)) return;
    question.logic.actions?.forEach((action) => {
      if (action.type === 'enable_block' && action.targetId) enableTargets.add(action.targetId);
    });
  });
  enableTargets.forEach((targetId) => {
    if (enabled.has(targetId)) enabled.set(targetId, false);
  });

  questions.forEach((question) => {
    if (!isLogicEnabled(question.logic)) return;
    if (!evaluateConditionGroup(mapLogicConditions(question.logic), context)) return;
    question.logic.actions?.forEach((action) => {
      if (action.type !== 'disable_block' && action.type !== 'enable_block') return;
      if (!action.targetId || !enabled.has(action.targetId)) return;
      enabled.set(action.targetId, action.type === 'enable_block');
    });
  });

  return enabled;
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

/**
 * True when any enabled rule whose conditions currently match carries a
 * `disable_completion` action (e.g. "consent is No"). The respondent page uses this
 * to block the final Submit.
 */
export const isCompletionDisabledForAnswers = (
  questions: Question[],
  answers: Record<string, AnswerValue>,
  extras?: Partial<ExpressionRuntimeContext>,
): boolean => {
  const context = buildVisibilityContext(questions, answers, extras);
  return questions.some((question) => {
    if (!isLogicEnabled(question.logic)) {
      return false;
    }
    if (!question.logic.actions?.some((action) => action.type === 'disable_completion')) {
      return false;
    }
    return evaluateConditionGroup(mapLogicConditions(question.logic), context);
  });
};

/**
 * Ids of questions that an enabled, currently matching `require_answer` logic action makes mandatory
 * (e.g. "Route is Normal → require answer on Middle question").
 */
export const getLogicRequiredQuestionIds = (
  questions: Question[],
  answers: Record<string, AnswerValue>,
  extras?: Partial<ExpressionRuntimeContext>,
): Set<string> => {
  const required = new Set<string>();
  const context = buildVisibilityContext(questions, answers, extras);
  questions.forEach((question) => {
    if (!isLogicEnabled(question.logic)) {
      return;
    }
    const requireActions = question.logic.actions?.filter((action) => action.type === 'require_answer') ?? [];
    if (requireActions.length === 0 || !evaluateConditionGroup(mapLogicConditions(question.logic), context)) {
      return;
    }
    requireActions.forEach((action) => {
      if ('targetId' in action && action.targetId) {
        required.add(action.targetId);
      }
    });
  });
  return required;
};

/** Marks logic-required questions as required so the standard validators apply to them. */
export const applyLogicRequirements = (
  visibleQuestions: Question[],
  allQuestions: Question[],
  answers: Record<string, AnswerValue>,
  extras?: Partial<ExpressionRuntimeContext>,
): Question[] => {
  const required = getLogicRequiredQuestionIds(allQuestions, answers, extras);
  if (required.size === 0) {
    return visibleQuestions;
  }
  return visibleQuestions.map((question) => (
    required.has(question.id) && !question.isRequired ? { ...question, isRequired: true } : question
  ));
};

/** Disabled questions stay visible but are not required and their answers are not submitted. */
export const applyQuestionEnabledState = (
  questions: Question[],
  allQuestions: Question[],
  answers: Record<string, AnswerValue>,
  extras?: Partial<ExpressionRuntimeContext>,
): Question[] => {
  const enabled = resolveQuestionEnabled(allQuestions, answers, extras);
  return questions.map((question) => (
    enabled.get(question.id) === false ? { ...question, isRequired: false } : question
  ));
};
