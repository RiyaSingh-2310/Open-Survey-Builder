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
  resolveQuestionEnabled,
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
  /** Answerable question ids in the order this respondent actually sees them. */
  questionPath: string[];
  /** Set when a termination rule fires on the way; the path ends at that page. */
  termination: TerminationInfo | null;
  visibility: Map<string, boolean>;
}

export interface QuestionNavigation {
  pages: SurveyPage[];
  /** Answerable question ids in visit order. */
  path: string[];
  termination: TerminationInfo | null;
  visibility: Map<string, boolean>;
  /** False when enable/disable logic currently turns the question off. */
  enabled: Map<string, boolean>;
  /** Content / media blocks shown with each answerable question. */
  accompanying: Map<string, string[]>;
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
const isJumpAction = (action: LogicAction): boolean => (
  action.type === 'jump_to_page' || action.type === 'jump_to_block' || action.type === 'jump_to_submit'
);

const JUMP_TO_SUBMIT = '__submit__';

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
  } else if (action.type === 'jump_to_submit') {
    return pages.length;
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

  if (destination >= state.pages.length) {
    return { type: 'end' };
  }

  const next = firstRenderablePageFrom(state, destination);
  return next === null ? { type: 'end' } : { type: 'page', pageIndex: next };
};

export const isAnswerableQuestion = (question: Question): boolean => (
  !isSystemFieldBlock(question)
  && !isContentBlock(question)
  && !isPageBreakBlock(question)
);

const questionOrderIndex = (questions: Question[]): Map<string, number> => {
  const map = new Map<string, number>();
  questions.forEach((question, index) => map.set(question.id, index));
  return map;
};

const isShownBlock = (question: Question, visibility: Map<string, boolean>): boolean => (
  !isSystemFieldBlock(question)
  && !isPageBreakBlock(question)
  && visibility.get(question.id) !== false
);

const collectExclusiveJumpTargets = (question: Question): string[] => {
  const targets = new Set<string>();
  (question.options || []).forEach((option) => {
    if (option.jumpToQuestionId) targets.add(option.jumpToQuestionId);
  });
  if (isLogicRuleActive(question.logic)) {
    (question.logic!.actions || []).forEach((action) => {
      if (action.type === 'jump_to_block' && action.targetId) {
        targets.add(action.targetId);
      }
    });
  }
  return [...targets];
};

const optionJumpTarget = (question: Question, answers: Record<string, AnswerValue>): string | null => {
  const value = answers[question.id];
  if (typeof value !== 'string' || !value) return null;
  const option = (question.options || []).find((candidate) => candidate.id === value || candidate.text === value);
  const target = option?.jumpToQuestionId?.trim();
  return target || null;
};

const firstShownAnswerableFrom = (
  questions: Question[],
  visibility: Map<string, boolean>,
  fromIndex: number,
): Question | null => {
  for (let index = Math.max(fromIndex, 0); index < questions.length; index += 1) {
    const question = questions[index];
    if (isAnswerableQuestion(question) && isShownBlock(question, visibility)) {
      return question;
    }
  }
  return null;
};

const sortedTargetIndexes = (order: Map<string, number>, targets: Set<string>): number[] => (
  [...targets]
    .map((id) => order.get(id))
    .filter((index): index is number => typeof index === 'number')
    .sort((left, right) => left - right)
);

/**
 * Exclusive option jumps create contiguous branches. The shared tail starts after the last branch:
 * a page break, an equal-length inferred last branch, or the question after the last destination.
 */
const exclusiveBranchJoinIndex = (
  questions: Question[],
  order: Map<string, number>,
  targets: Set<string>,
): number => {
  const indexes = sortedTargetIndexes(order, targets);
  if (indexes.length === 0) return questions.length;
  const lastStart = indexes[indexes.length - 1];
  for (let index = lastStart + 1; index < questions.length; index += 1) {
    if (isPageBreakBlock(questions[index])) return index;
  }
  if (indexes.length >= 2) {
    const span = indexes[1] - indexes[0];
    const equalSpans = span >= 1 && indexes.every((value, position) => (
      position === 0 || value - indexes[position - 1] === span
    ));
    if (equalSpans) return Math.min(questions.length, lastStart + span);
  }
  return Math.min(questions.length, lastStart + 1);
};

const isInsideTakenBranch = (
  nextIndex: number,
  takenId: string,
  order: Map<string, number>,
  targets: Set<string>,
  joinIndex: number,
): boolean => {
  const takenStart = order.get(takenId);
  if (takenStart === undefined) return false;
  const indexes = sortedTargetIndexes(order, targets);
  const position = indexes.indexOf(takenStart);
  const takenEnd = position >= 0 && position < indexes.length - 1
    ? indexes[position + 1]
    : joinIndex;
  return nextIndex >= takenStart && nextIndex < takenEnd;
};

const accompanyingBlocksFor = (
  questions: Question[],
  visibility: Map<string, boolean>,
  questionId: string,
): string[] => {
  const index = questions.findIndex((question) => question.id === questionId);
  if (index < 0) return [];
  const ids: string[] = [];
  for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
    const question = questions[cursor];
    if (isPageBreakBlock(question) || isSystemFieldBlock(question)) continue;
    if (isAnswerableQuestion(question)) break;
    if (isShownBlock(question, visibility)) ids.unshift(question.id);
  }
  return ids;
};

const laterQuestionId = (
  order: Map<string, number>,
  currentId: string,
  targetId: string | undefined,
): string | null => {
  if (!targetId) return null;
  const current = order.get(currentId);
  const target = order.get(targetId);
  if (current === undefined || target === undefined || target <= current) return null;
  return targetId;
};

/**
 * Walks the survey one answerable question at a time.
 * Jumps fire when the respondent leaves the trigger question, not when they leave a whole page.
 */
export const computeQuestionPath = (
  questions: Question[],
  answers: Record<string, AnswerValue>,
  extras?: Partial<ExpressionRuntimeContext>,
): QuestionNavigation => {
  const pages = buildSurveyPages(questions);
  const pageByQuestion = getPageIndexByQuestionId(pages);
  const visibility = resolveQuestionVisibility(questions, answers, extras);
  const enabled = resolveQuestionEnabled(questions, answers, extras);
  const order = questionOrderIndex(questions);
  const byId = new Map(questions.map((question) => [question.id, question]));
  const first = firstShownAnswerableFrom(questions, visibility, 0);
  const path: string[] = [];
  const accompanying = new Map<string, string[]>();
  let termination: TerminationInfo | null = null;
  const visited = new Set<string>();
  const branchSkips: Array<{ sourceId: string; targets: Set<string>; taken: string }> = [];

  let current = first;
  for (let step = 0; current && step < MAX_PATH_STEPS; step += 1) {
    if (visited.has(current.id)) break;
    path.push(current.id);
    visited.add(current.id);
    accompanying.set(current.id, accompanyingBlocksFor(questions, visibility, current.id));

    const activeIds = new Set(path);
    const effective = getEffectiveAnswers(
      answers,
      visibility,
      pageByQuestion,
      new Set([...activeIds].map((id) => pageByQuestion.get(id)).filter((page): page is number => typeof page === 'number')),
    );
    // Keep only answers for questions already visited so later stale answers cannot drive logic.
    Object.keys(effective).forEach((key) => {
      const questionId = isNpsFollowUpKey(key) ? key.slice(0, -'::followup'.length) : key;
      if (byId.has(questionId) && !activeIds.has(questionId) && !isSystemFieldBlock(byId.get(questionId)!)) {
        delete effective[key];
      }
    });
    const context = buildVisibilityContext(questions, effective, extras);

    const terminateRules = questions.filter((question) => (
      isLogicRuleActive(question.logic) && question.logic!.actions?.some(isTerminateAction)
    ));
    for (const carrier of terminateRules) {
      const logic = carrier.logic!;
      const triggerId = (() => {
        const sources = getRuleSourceQuestionIds(logic);
        if (sources.length === 0) return carrier.id;
        return sources.reduce((latest, id) => (
          (order.get(id) ?? -1) > (order.get(latest) ?? -1) ? id : latest
        ), sources[0]);
      })();
      if (triggerId !== current.id) continue;
      if (!doesLogicRuleMatch(logic, context)) continue;
      const action = logic.actions.find(isTerminateAction);
      if (action) {
        termination = toTermination(
          { carrier, logic, triggerPage: pageByQuestion.get(carrier.id) ?? 0 },
          action,
          pageByQuestion.get(current.id) ?? 0,
        );
        break;
      }
    }
    if (termination) break;

    let destinationId: string | null = optionJumpTarget(current, effective);
    const jumpRules = questions.filter((question) => (
      isLogicRuleActive(question.logic) && question.logic!.actions?.some(isJumpAction)
    ));
    for (const carrier of jumpRules) {
      const logic = carrier.logic!;
      const sources = getRuleSourceQuestionIds(logic);
      const triggerId = sources.length === 0
        ? carrier.id
        : sources.reduce((latest, id) => (
          (order.get(id) ?? -1) > (order.get(latest) ?? -1) ? id : latest
        ), sources[0]);
      if (triggerId !== current.id || !doesLogicRuleMatch(logic, context)) continue;
      const jumpAction = logic.actions.find(isJumpAction);
      if (!jumpAction) continue;
      if (jumpAction.type === 'jump_to_submit') {
        destinationId = JUMP_TO_SUBMIT;
      } else if (jumpAction.type === 'jump_to_block') {
        destinationId = laterQuestionId(order, current.id, jumpAction.targetId);
      } else if (jumpAction.type === 'jump_to_page') {
        const pageIndex = Number.isFinite(jumpAction.page) ? Math.trunc(jumpAction.page) - 1 : -1;
        const page = pages[pageIndex];
        const target = page?.questionIds
          .map((id) => byId.get(id))
          .find((question) => question && isAnswerableQuestion(question));
        destinationId = laterQuestionId(order, current.id, target?.id);
      }
      if (destinationId) break;
    }

    const exclusiveTargets = collectExclusiveJumpTargets(current);
    if (destinationId && exclusiveTargets.length > 1) {
      branchSkips.push({
        sourceId: current.id,
        targets: new Set(exclusiveTargets),
        taken: destinationId,
      });
    }

    let next: Question | null = null;
    if (destinationId === JUMP_TO_SUBMIT) {
      break;
    }
    if (destinationId) {
      const destIndex = order.get(destinationId) ?? -1;
      next = firstShownAnswerableFrom(questions, visibility, destIndex);
    } else {
      const currentIndex = order.get(current.id) ?? 0;
      next = firstShownAnswerableFrom(questions, visibility, currentIndex + 1);
      while (next) {
        const nextIndex = order.get(next.id) ?? -1;
        const skip = branchSkips.find((branch) => {
          const joinIndex = exclusiveBranchJoinIndex(questions, order, branch.targets);
          const indexes = sortedTargetIndexes(order, branch.targets);
          const zoneStart = indexes[0] ?? joinIndex;
          if (nextIndex < zoneStart || nextIndex >= joinIndex) return false;
          return !isInsideTakenBranch(nextIndex, branch.taken, order, branch.targets, joinIndex);
        });
        if (!skip) break;
        next = firstShownAnswerableFrom(
          questions,
          visibility,
          exclusiveBranchJoinIndex(questions, order, skip.targets),
        );
      }
    }

    if (!next || (order.get(next.id) ?? 0) <= (order.get(current.id) ?? 0)) {
      break;
    }
    current = next;
  }

  return { pages, path, termination, visibility, enabled, accompanying };
};

export const resolveNextQuestion = (
  questions: Question[],
  answers: Record<string, AnswerValue>,
  currentQuestionId: string,
  extras?: Partial<ExpressionRuntimeContext>,
): { type: 'question'; questionId: string } | { type: 'end' } | { type: 'terminate'; termination: TerminationInfo } => {
  const navigation = computeQuestionPath(questions, answers, extras);
  if (navigation.termination) {
    const triggerOnPath = navigation.path[navigation.path.length - 1];
    if (triggerOnPath === currentQuestionId || navigation.path.includes(currentQuestionId)) {
      const position = navigation.path.indexOf(currentQuestionId);
      if (position === navigation.path.length - 1) {
        return { type: 'terminate', termination: navigation.termination };
      }
    }
  }
  const position = navigation.path.indexOf(currentQuestionId);
  if (position < 0) {
    return navigation.path[0]
      ? { type: 'question', questionId: navigation.path[0] }
      : { type: 'end' };
  }
  const nextId = navigation.path[position + 1];
  return nextId ? { type: 'question', questionId: nextId } : { type: 'end' };
};

export const getPreviousQuestion = (path: string[], currentQuestionId: string): string | null => {
  const position = path.indexOf(currentQuestionId);
  return position > 0 ? path[position - 1] : null;
};

export const getQuestionProgress = (path: string[], currentQuestionId: string) => {
  const position = path.indexOf(currentQuestionId);
  return {
    currentStep: position >= 0 ? position + 1 : 1,
    totalSteps: Math.max(path.length, 1),
  };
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

  if (first !== null) {
    const activePages = new Set<number>();
    let current: number = first;

    for (let step = 0; step < MAX_PATH_STEPS; step += 1) {
      path.push(current);
      activePages.add(current);

      const next = stepFrom(state, answers, current, activePages);
      if (next.type === 'terminate' || next.type === 'end' || activePages.has(next.pageIndex) || next.pageIndex <= current) {
        break;
      }
      current = next.pageIndex;
    }
  }

  const questionNavigation = computeQuestionPath(questions, answers, extras);
  const derivedPages: number[] = [];
  questionNavigation.path.forEach((questionId) => {
    const page = state.pageByQuestion.get(questionId);
    if (typeof page === 'number' && derivedPages[derivedPages.length - 1] !== page) {
      derivedPages.push(page);
    }
  });

  return {
    pages: state.pages,
    path: derivedPages.length > 0 ? derivedPages : path,
    questionPath: questionNavigation.path,
    termination: questionNavigation.termination,
    visibility: questionNavigation.visibility,
  };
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
  navigation: Pick<NavigationPath, 'pages' | 'path' | 'visibility'> & { questionPath?: string[] },
): Question[] => {
  const activeIds = new Set<string>();
  if (navigation.questionPath && navigation.questionPath.length > 0) {
    navigation.questionPath.forEach((id) => activeIds.add(id));
  } else {
    navigation.path.forEach((pageIndex) => {
      navigation.pages[pageIndex]?.questionIds.forEach((id) => activeIds.add(id));
    });
  }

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
  navigation: Pick<NavigationPath, 'pages' | 'path' | 'visibility'> & { questionPath?: string[]; enabled?: Map<string, boolean> },
): Record<string, AnswerValue> => {
  const knownIds = new Set(questions.map((question) => question.id));
  const activeIds = new Set(getActiveQuestions(questions, navigation).map((question) => question.id));
  const enabled = 'enabled' in navigation && navigation.enabled instanceof Map
    ? navigation.enabled
    : resolveQuestionEnabled(questions, answers);
  const systemIds = new Set(questions.filter(isSystemFieldBlock).map((question) => question.id));
  const result: Record<string, AnswerValue> = {};

  Object.entries(answers).forEach(([key, value]) => {
    const questionId = isNpsFollowUpKey(key) ? key.slice(0, -'::followup'.length) : key;
    if (enabled.get(questionId) === false) return;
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
    (question.options || []).forEach((option) => {
      const targetId = option.jumpToQuestionId?.trim();
      if (!targetId) return;
      const targetIndex = questions.findIndex((candidate) => candidate.id === targetId);
      const sourceIndex = questions.findIndex((candidate) => candidate.id === question.id);
      if (targetIndex < 0) {
        issues.push({
          questionId: question.id,
          severity: 'error',
          message: `Option "${option.text || option.id}" jumps to a question that no longer exists.`,
        });
      } else if (targetIndex <= sourceIndex) {
        issues.push({
          questionId: question.id,
          severity: 'error',
          message: `Option "${option.text || option.id}" can only jump to a later question.`,
        });
      }
    });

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
        case 'enable_block':
        case 'disable_block':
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
          const targetIndex = action.targetId
            ? questions.findIndex((candidate) => candidate.id === action.targetId)
            : -1;
          const triggerIndex = questions.findIndex((candidate) => candidate.id === question.id);
          if (!action.targetId || targetIndex < 0) {
            issues.push({
              questionId: question.id,
              actionId: action.id,
              severity: 'error',
              message: 'Choose a question to skip to.',
            });
          } else if (targetIndex <= triggerIndex) {
            issues.push({
              questionId: question.id,
              actionId: action.id,
              severity: 'error',
              message: 'Skip logic can only move forward. Choose a later question.',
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
        && (action.type === 'jump_to_page' || action.type === 'jump_to_block' || action.type === 'jump_to_submit' || action.type === 'terminate_survey')
      ) {
        issues.push({
          questionId: question.id,
          actionId: action.id,
          severity: 'warning',
          message: action.type === 'terminate_survey'
            ? 'No conditions: every respondent who reaches this page will be screened out.'
            : action.type === 'jump_to_submit'
              ? 'No conditions: every respondent who reaches this question will skip to submit.'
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
