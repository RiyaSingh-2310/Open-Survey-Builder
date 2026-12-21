import type {
  AnswerValue,
  LogicAction,
  LogicActionTerminate,
  LogicCondition,
  Question,
  QuestionLogic,
  TerminationOutcome,
} from '@/types/survey';
import { getNormalizedBlockType, isContentBlock } from '@/features/survey-editor/lib/editor-blocks';
import { isNpsFollowUpKey } from '@/lib/nps';
import type { ExpressionRuntimeContext } from './expression-runtime';
import { isSystemFieldBlock } from './hidden-fields';
import {
  buildVisibilityContext,
  countLogicConditions,
  doesLogicRuleMatch,
  isLogicRuleActive,
  resolveQuestionVisibility,
} from './question-visibility';

/**
 * Pure survey-flow engine shared by the respondent page, the editor validator and the tests.
 *
 *  - pages      : structural pages (split at page-break blocks, stable numbering)
 *  - rules      : navigation / termination rules stored in `question.logic`
 *  - path       : the sequence of pages a respondent will see for the current answers
 *
 * Navigation and termination rules are evaluated when the respondent LEAVES the rule's trigger page.
 * Jumps only go forward, so a path is strictly increasing and can never loop.
 */

export const DEFAULT_TERMINATION_TITLE = 'Thank you';
export const DEFAULT_TERMINATION_MESSAGE =
  'Thank you for your time. Based on your answers you are not eligible to continue this survey.';

export const normalizeTerminationOutcome = (value: unknown): TerminationOutcome => (
  value === 'over_quota' || value === 'quality' ? value : 'terminated'
);

const MAX_PATH_STEPS = 500;

export interface SurveyPage {
  /** 0-based position in the survey. */
  index: number;
  /** 1-based number shown in the editor ("Page 2"). */
  number: number;
  questionIds: string[];
}

export interface TerminationInfo {
  /** Question that carries the rule. */
  questionId: string;
  actionId: string;
  title: string;
  message: string;
  /** Which end screen to show (screen-out, over quota, quality). */
  outcome: TerminationOutcome;
  /** 0-based page the respondent was leaving. */
  pageIndex: number;
}

export interface NavigationPath {
  pages: SurveyPage[];
  /** Page indexes in the order the respondent sees them (renderable pages only). */
  path: number[];
  /** Set when a termination rule fires on the way; the path ends at that page. */
  termination: TerminationInfo | null;
  visibility: Map<string, boolean>;
}

export type NextStep =
  | { type: 'page'; pageIndex: number }
  | { type: 'end' }
  | { type: 'terminate'; termination: TerminationInfo };

export const isPageBreakBlock = (question: Question): boolean =>
  isContentBlock(question) && getNormalizedBlockType(question) === 'pageBreak';

export const buildSurveyPages = (questions: Question[]): SurveyPage[] => {
  const pages: SurveyPage[] = [{ index: 0, number: 1, questionIds: [] }];

  questions.forEach((question) => {
    if (isPageBreakBlock(question)) {
      const index = pages.length;
      pages.push({ index, number: index + 1, questionIds: [] });
      return;
    }
    pages[pages.length - 1].questionIds.push(question.id);
  });

  return pages;
};

export const getPageIndexByQuestionId = (pages: SurveyPage[]): Map<string, number> => {
  const map = new Map<string, number>();
  pages.forEach((page) => page.questionIds.forEach((id) => map.set(id, page.index)));
  return map;
};

const isRenderablePage = (
  page: SurveyPage,
  questionById: Map<string, Question>,
  visibility: Map<string, boolean>,
): boolean => page.questionIds.some((id) => {
  const question = questionById.get(id);
  return Boolean(question) && !isSystemFieldBlock(question!) && visibility.get(id) !== false;
});

export const getRuleSourceQuestionIds = (logic: QuestionLogic): string[] => {
  const ids = new Set<string>();
  const collect = (conditions: LogicCondition[] = []) => conditions.forEach((condition) => {
    if (condition.questionId) ids.add(condition.questionId);
  });
  collect(logic.conditions);
  (logic.groups || []).forEach((group) => collect(group.conditions));
  return [...ids];
};

/** 0-based page on which the rule is evaluated (the latest page among its source questions). */
export const getRuleTriggerPage = (
  carrier: Question,
  logic: QuestionLogic,
  pageByQuestion: Map<string, number>,
): number => {
  const sourcePages = getRuleSourceQuestionIds(logic)
    .map((id) => pageByQuestion.get(id))
    .filter((page): page is number => typeof page === 'number');
  if (sourcePages.length > 0) {
    return Math.max(...sourcePages);
  }
  return pageByQuestion.get(carrier.id) ?? 0;
};

interface NavigationRule {
  carrier: Question;
  logic: QuestionLogic;
  triggerPage: number;
}

const collectNavigationRules = (
  questions: Question[],
  pageByQuestion: Map<string, number>,
  predicate: (action: LogicAction) => boolean,
): NavigationRule[] => questions
  .filter((question) => isLogicRuleActive(question.logic) && question.logic!.actions?.some(predicate))
  .map((question) => ({
    carrier: question,
    logic: question.logic!,
    triggerPage: getRuleTriggerPage(question, question.logic!, pageByQuestion),
  }));

const isTerminateAction = (action: LogicAction): action is LogicActionTerminate => action.type === 'terminate_survey';
const isJumpAction = (action: LogicAction): boolean => action.type === 'jump_to_page' || action.type === 'jump_to_block';

/** Answers of visible questions that live on the pages the respondent has been through. */
export const getEffectiveAnswers = (
  answers: Record<string, AnswerValue>,
  visibility: Map<string, boolean>,
  pageByQuestion: Map<string, number>,
  activePages?: Set<number>,
): Record<string, AnswerValue> => {
  const effective: Record<string, AnswerValue> = {};

  Object.entries(answers).forEach(([key, value]) => {
    const questionId = isNpsFollowUpKey(key) ? key.slice(0, -'::followup'.length) : key;
    if (!pageByQuestion.has(questionId)) {
      effective[key] = value;
      return;
    }
    if (visibility.get(questionId) === false) {
      return;
    }
    if (activePages && !activePages.has(pageByQuestion.get(questionId)!)) {
      return;
    }
    effective[key] = value;
  });

  return effective;
};

const toTermination = (rule: NavigationRule, action: LogicActionTerminate, pageIndex: number): TerminationInfo => ({
  questionId: rule.carrier.id,
  actionId: action.id,
  title: action.title?.trim() || DEFAULT_TERMINATION_TITLE,
  message: action.message?.trim() || DEFAULT_TERMINATION_MESSAGE,
  outcome: normalizeTerminationOutcome(action.outcome),
  pageIndex,
});

/**
 * First termination rule that matches the given answers (survey order), or null.
 * `leavingPage` limits the check to rules whose trigger page is that page or an earlier one.
 */
export const findTermination = (
  questions: Question[],
  answers: Record<string, AnswerValue>,
  options: {
    leavingPage?: number;
    extras?: Partial<ExpressionRuntimeContext>;
    /** Answers are already filtered to the active questions. */
    effectiveAnswers?: Record<string, AnswerValue>;
  } = {},
): TerminationInfo | null => {
  const pages = buildSurveyPages(questions);
  const pageByQuestion = getPageIndexByQuestionId(pages);
  const rules = collectNavigationRules(questions, pageByQuestion, isTerminateAction);
  const effective = options.effectiveAnswers ?? answers;
  const context = buildVisibilityContext(questions, effective, options.extras);

  for (const rule of rules) {
    if (options.leavingPage !== undefined && rule.triggerPage > options.leavingPage) {
      continue;
    }
    if (!doesLogicRuleMatch(rule.logic, context)) {
      continue;
    }
    const action = rule.logic.actions.find(isTerminateAction);
    if (action) {
      return toTermination(rule, action, options.leavingPage ?? rule.triggerPage);
    }
  }

  return null;
};

const resolveJumpTarget = (
  action: LogicAction,
  currentPage: number,
  pages: SurveyPage[],
  pageByQuestion: Map<string, number>,
): number | null => {
  let target: number | undefined;

  if (action.type === 'jump_to_page') {
    target = Number.isFinite(action.page) ? Math.trunc(action.page) - 1 : undefined;
  } else if (action.type === 'jump_to_block') {
    target = pageByQuestion.get(action.targetId);
  }

  if (target === undefined || target <= currentPage || target >= pages.length) {
    return null;
  }
  return target;
};

interface FlowState {
  questions: Question[];
  pages: SurveyPage[];
  pageByQuestion: Map<string, number>;
  questionById: Map<string, Question>;
  visibility: Map<string, boolean>;
  terminateRules: NavigationRule[];
  jumpRules: NavigationRule[];
  extras?: Partial<ExpressionRuntimeContext>;
}

const buildFlowState = (
  questions: Question[],
  answers: Record<string, AnswerValue>,
  extras?: Partial<ExpressionRuntimeContext>,
): FlowState => {
  const pages = buildSurveyPages(questions);
  const pageByQuestion = getPageIndexByQuestionId(pages);
  return {
    questions,
    pages,
    pageByQuestion,
    questionById: new Map(questions.map((question) => [question.id, question])),
    visibility: resolveQuestionVisibility(questions, answers, extras),
    terminateRules: collectNavigationRules(questions, pageByQuestion, isTerminateAction),
    jumpRules: collectNavigationRules(questions, pageByQuestion, isJumpAction),
    extras,
  };
};

const firstRenderablePageFrom = (state: FlowState, from: number): number | null => {
  for (let index = Math.max(from, 0); index < state.pages.length; index += 1) {
    if (isRenderablePage(state.pages[index], state.questionById, state.visibility)) {
      return index;
    }
  }
  return null;
};

const stepFrom = (
  state: FlowState,
  answers: Record<string, AnswerValue>,
  currentPage: number,
  activePages: Set<number>,
): NextStep => {
  const effective = getEffectiveAnswers(answers, state.visibility, state.pageByQuestion, activePages);
  const context = buildVisibilityContext(state.questions, effective, state.extras);

  for (const rule of state.terminateRules) {
    if (rule.triggerPage > currentPage || !activePages.has(rule.triggerPage)) {
      continue;
    }
    if (doesLogicRuleMatch(rule.logic, context)) {
      const action = rule.logic.actions.find(isTerminateAction)!;
      return { type: 'terminate', termination: toTermination(rule, action, currentPage) };
    }
  }

  let destination = currentPage + 1;
  for (const rule of state.jumpRules) {
    if (rule.triggerPage !== currentPage) {
      continue;
    }
    if (!doesLogicRuleMatch(rule.logic, context)) {
      continue;
    }
    const target = rule.logic.actions
      .filter(isJumpAction)
      .map((action) => resolveJumpTarget(action, currentPage, state.pages, state.pageByQuestion))
      .find((candidate): candidate is number => candidate !== null);
    if (target !== undefined) {
      destination = target;
      break;
    }
  }

  const next = firstRenderablePageFrom(state, destination);
  return next === null ? { type: 'end' } : { type: 'page', pageIndex: next };
};

/** What happens when the respondent leaves `currentPage` (Next / Submit) with the given answers. */
export const resolveNextPage = (
  questions: Question[],
  answers: Record<string, AnswerValue>,
  currentPage: number,
  extras?: Partial<ExpressionRuntimeContext>,
): NextStep => {
  const state = buildFlowState(questions, answers, extras);
  const { path } = computeNavigationPath(questions, answers, extras);
  const activePages = new Set(path.filter((page) => page <= currentPage));
  activePages.add(currentPage);
  return stepFrom(state, answers, currentPage, activePages);
};

/**
 * The pages this respondent will see for the current answers, in order.
 * Stops early when a termination rule fires.
 */
export const computeNavigationPath = (
  questions: Question[],
  answers: Record<string, AnswerValue>,
  extras?: Partial<ExpressionRuntimeContext>,
): NavigationPath => {
  const state = buildFlowState(questions, answers, extras);
  const first = firstRenderablePageFrom(state, 0);
  const path: number[] = [];
  let termination: TerminationInfo | null = null;

  if (first !== null) {
    const activePages = new Set<number>();
    let current: number = first;

    for (let step = 0; step < MAX_PATH_STEPS; step += 1) {
      path.push(current);
      activePages.add(current);

      const next = stepFrom(state, answers, current, activePages);
      if (next.type === 'terminate') {
        termination = next.termination;
        break;
      }
      if (next.type === 'end' || activePages.has(next.pageIndex) || next.pageIndex <= current) {
        break;
      }
      current = next.pageIndex;
    }
  }

  return { pages: state.pages, path, termination, visibility: state.visibility };
};

/** The page to show before `currentPage` on the current path, or null on the first page. */
export const getPreviousPage = (path: number[], currentPage: number): number | null => {
  const position = path.indexOf(currentPage);
  if (position > 0) {
    return path[position - 1];
  }
  if (position === 0 || path.length === 0) {
    return null;
  }
  const earlier = path.filter((page) => page < currentPage);
  return earlier.length > 0 ? earlier[earlier.length - 1] : null;
};

/** If `currentPage` is not on the path any more, the closest valid page. */
export const clampToPath = (path: number[], currentPage: number): number => {
  if (path.length === 0 || path.includes(currentPage)) {
    return currentPage;
  }
  const earlier = path.filter((page) => page < currentPage);
  return earlier.length > 0 ? earlier[earlier.length - 1] : path[0];
};

export interface NavigationProgress {
  currentStep: number;
  totalSteps: number;
}

export const getPathProgress = (path: number[], currentPage: number): NavigationProgress => {
  const position = path.indexOf(currentPage);
  return {
    currentStep: position >= 0 ? position + 1 : 1,
    totalSteps: Math.max(path.length, 1),
  };
};

/**
 * Questions the respondent must answer / is allowed to submit:
 * visible, on a page of the path, and not a system block.
 */
export const getActiveQuestions = (
  questions: Question[],
  navigation: Pick<NavigationPath, 'pages' | 'path' | 'visibility'>,
): Question[] => {
  const activeIds = new Set<string>();
  navigation.path.forEach((pageIndex) => {
    navigation.pages[pageIndex]?.questionIds.forEach((id) => activeIds.add(id));
  });

  return questions.filter((question) => (
    activeIds.has(question.id)
    && !isSystemFieldBlock(question)
    && !isPageBreakBlock(question)
    && navigation.visibility.get(question.id) !== false
  ));
};

/** Drops answers for hidden questions and for pages the respondent never saw. */
export const getSubmittableAnswers = (
  questions: Question[],
  answers: Record<string, AnswerValue>,
  navigation: Pick<NavigationPath, 'pages' | 'path' | 'visibility'>,
): Record<string, AnswerValue> => {
  const knownIds = new Set(questions.map((question) => question.id));
  const activeIds = new Set(getActiveQuestions(questions, navigation).map((question) => question.id));
  const systemIds = new Set(questions.filter(isSystemFieldBlock).map((question) => question.id));
  const result: Record<string, AnswerValue> = {};

  Object.entries(answers).forEach(([key, value]) => {
    const questionId = isNpsFollowUpKey(key) ? key.slice(0, -'::followup'.length) : key;
    if (!knownIds.has(questionId) || systemIds.has(questionId) || activeIds.has(questionId)) {
      result[key] = value;
    }
  });

  return result;
};

// ── Editor validation ────────────────────────────────────────────────────────

export interface LogicIssue {
  questionId: string;
  severity: 'error' | 'warning';
  message: string;
  actionId?: string;
  conditionId?: string;
}

const NUMERIC_OPERATORS = new Set(['greaterThan', 'greaterThanOrEqual', 'lessThan', 'lessThanOrEqual']);
const VALUELESS_OPERATORS = new Set(['isEmpty', 'isNotEmpty']);

const isNumericSource = (question?: Question): boolean => Boolean(question) && (
  question!.type === 'nps' || (question!.type === 'text' && question!.inputType === 'number')
);

/** Validates every rule of the survey; used by the editor panel and the tests. */
export const validateLogicConfiguration = (questions: Question[]): LogicIssue[] => {
  const issues: LogicIssue[] = [];
  const pages = buildSurveyPages(questions);
  const pageByQuestion = getPageIndexByQuestionId(pages);
  const questionById = new Map(questions.map((question) => [question.id, question]));

  questions.forEach((question) => {
    const logic = question.logic;
    if (!logic || logic.enabled === false) {
      return;
    }

    const conditions = [
      ...(logic.conditions || []),
      ...(logic.groups || []).flatMap((group) => group.conditions || []),
    ];
    const hasConditions = countLogicConditions(logic) > 0;
    const triggerPage = getRuleTriggerPage(question, logic, pageByQuestion);

    conditions.forEach((condition) => {
      if (!condition.questionId) {
        issues.push({
          questionId: question.id,
          conditionId: condition.id,
          severity: 'error',
          message: 'Choose the question this condition checks.',
        });
        return;
      }
      const source = questionById.get(condition.questionId);
      if (!source) {
        issues.push({
          questionId: question.id,
          conditionId: condition.id,
          severity: 'error',
          message: 'This condition refers to a question that no longer exists.',
        });
        return;
      }
      if (!VALUELESS_OPERATORS.has(condition.operator) && (condition.values || []).filter((value) => value !== '').length === 0) {
        issues.push({
          questionId: question.id,
          conditionId: condition.id,
          severity: 'error',
          message: 'Choose a value for this condition.',
        });
      }
      if (NUMERIC_OPERATORS.has(condition.operator) && !isNumericSource(source)) {
        issues.push({
          questionId: question.id,
          conditionId: condition.id,
          severity: 'warning',
          message: 'Greater / less than only works with numbers (Number or NPS questions).',
        });
      }
      if (NUMERIC_OPERATORS.has(condition.operator) && condition.values?.[0] !== undefined
        && condition.values[0] !== '' && !Number.isFinite(Number(condition.values[0]))) {
        issues.push({
          questionId: question.id,
          conditionId: condition.id,
          severity: 'error',
          message: 'Enter a number for this condition.',
        });
      }
    });

    (logic.actions || []).forEach((action) => {
      switch (action.type) {
        case 'show_block':
        case 'hide_block':
          if (!action.targetId || !questionById.has(action.targetId)) {
            issues.push({
              questionId: question.id,
              actionId: action.id,
              severity: 'error',
              message: 'Choose a target block.',
            });
          }
          if (!hasConditions) {
            issues.push({
              questionId: question.id,
              actionId: action.id,
              severity: 'warning',
              message: 'Without conditions this action never runs. Add a condition.',
            });
          }
          break;
        case 'jump_to_page': {
          const target = Math.trunc(action.page) - 1;
          if (!Number.isFinite(action.page) || target < 0 || target >= pages.length) {
            issues.push({
              questionId: question.id,
              actionId: action.id,
              severity: 'error',
              message: `Choose a page between 1 and ${pages.length}.`,
            });
          } else if (target <= triggerPage) {
            issues.push({
              questionId: question.id,
              actionId: action.id,
              severity: 'error',
              message: `Skip logic can only move forward. Choose a page after page ${triggerPage + 1}.`,
            });
          }
          break;
        }
        case 'jump_to_block': {
          const targetPage = action.targetId ? pageByQuestion.get(action.targetId) : undefined;
          if (!action.targetId || targetPage === undefined) {
            issues.push({
              questionId: question.id,
              actionId: action.id,
              severity: 'error',
              message: 'Choose a question to skip to.',
            });
          } else if (targetPage <= triggerPage) {
            issues.push({
              questionId: question.id,
              actionId: action.id,
              severity: 'error',
              message: `Choose a question on a later page than page ${triggerPage + 1}. Skip logic can only move forward.`,
            });
          }
          break;
        }
        default:
          break;
      }

      // Older editor builds saved jump / terminate rules that never ran. Without conditions such a
      // rule now applies to every respondent, so surface it instead of changing it silently.
      if (
        !hasConditions
        && (action.type === 'jump_to_page' || action.type === 'jump_to_block' || action.type === 'terminate_survey')
      ) {
        issues.push({
          questionId: question.id,
          actionId: action.id,
          severity: 'warning',
          message: action.type === 'terminate_survey'
            ? 'No conditions: every respondent who reaches this page will be screened out.'
            : 'No conditions: every respondent who reaches this page will skip ahead.',
        });
      }
    });
  });

  return issues;
};

export const getLogicIssuesForQuestion = (issues: LogicIssue[], questionId: string): LogicIssue[] =>
  issues.filter((issue) => issue.questionId === questionId);

/** Answers that count for rule evaluation: visible questions on the pages of the current path. */
export const getPathAnswers = (
  questions: Question[],
  answers: Record<string, AnswerValue>,
  navigation: Pick<NavigationPath, 'pages' | 'path' | 'visibility'>,
): Record<string, AnswerValue> => getEffectiveAnswers(
  answers,
  navigation.visibility,
  getPageIndexByQuestionId(navigation.pages),
  new Set(navigation.path),
);
