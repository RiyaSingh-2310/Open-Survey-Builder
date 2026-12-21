/**
 * Server-side mirror of the respondent survey-flow engine (src/features/survey-response/lib/survey-flow.ts).
 *
 * The server uses it to VERIFY termination: a client may only end a survey as "terminated" when a
 * termination rule really matches the submitted answers, and a survey that must terminate can never be
 * stored as a normally submitted response. Keep the semantics in sync with the frontend engine:
 *  - pages split at page-break blocks
 *  - rules are evaluated when leaving the rule's trigger page (latest page among its source questions)
 *  - only visible questions on pages of the walked path count
 *  - jumps only go forward
 */

type JsonRecord = Record<string, unknown>;
type AnswerMap = Record<string, unknown>;

export const isRecord = (value: unknown): value is JsonRecord => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);

export const DEFAULT_TERMINATION_TITLE = 'Thank you';
export const DEFAULT_TERMINATION_MESSAGE =
  'Thank you for your time. Based on your answers you are not eligible to continue this survey.';

export interface ServerTermination {
  questionId: string;
  actionId: string;
  title: string;
  message: string;
  /** Which end screen applies: plain screen-out, over quota or quality termination. */
  outcome: 'terminated' | 'over_quota' | 'quality';
  pageIndex: number;
}

export const getQuestions = (survey: { questions?: unknown }): JsonRecord[] => (
  Array.isArray(survey.questions) ? survey.questions.filter(isRecord) : []
);

export const asString = (value: unknown): string => (typeof value === 'string' ? value : '');

export const isPageBreak = (question: JsonRecord): boolean => (
  question.type === 'content' && (question.blockType === 'pageBreak' || question.contentType === 'pageBreak')
);

export const isSystemField = (question: JsonRecord): boolean => (
  question.type === 'hiddenField' || question.type === 'calculatedField'
);

export const answersToMap = (answers: unknown): AnswerMap => {
  const map: AnswerMap = {};
  if (!Array.isArray(answers)) {
    return map;
  }
  answers.forEach((answer) => {
    if (isRecord(answer) && typeof answer.questionId === 'string') {
      map[answer.questionId] = answer.value;
    }
  });
  return map;
};

export const isEmptyValue = (value: unknown): boolean => {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  if (typeof value === 'number' || typeof value === 'boolean') return false;
  if (Array.isArray(value)) return value.length === 0;
  if (isRecord(value)) {
    if (value.kind === 'ranking') return !Array.isArray(value.orderedOptionIds) || value.orderedOptionIds.length === 0;
    if (value.kind === 'matrix') return !isRecord(value.selections) || Object.keys(value.selections).length === 0;
    return false;
  }
  return false;
};

const toNumber = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

const matches = (actual: unknown, expected: unknown): boolean => {
  if (Array.isArray(actual)) {
    return Array.isArray(expected)
      ? expected.some((value) => actual.includes(value))
      : actual.includes(expected);
  }
  if (Array.isArray(expected)) {
    return expected.includes(actual);
  }
  return actual === expected;
};

const evaluateCondition = (condition: JsonRecord, answers: AnswerMap): boolean => {
  const actual = answers[asString(condition.questionId)];
  const values = Array.isArray(condition.values) ? condition.values : [];
  const first = values[0];

  switch (condition.operator) {
    case 'is':
      return matches(actual, first);
    case 'isNot':
      return !matches(actual, first);
    case 'isAnyOf':
      return matches(actual, values);
    case 'isNotAnyOf':
      return !matches(actual, values);
    case 'isEmpty':
      return isEmptyValue(actual);
    case 'isNotEmpty':
      return !isEmptyValue(actual);
    case 'greaterThan':
    case 'greaterThanOrEqual':
    case 'lessThan':
    case 'lessThanOrEqual': {
      const left = toNumber(actual);
      const right = toNumber(first);
      if (left === null || right === null) return false;
      if (condition.operator === 'greaterThan') return left > right;
      if (condition.operator === 'greaterThanOrEqual') return left >= right;
      if (condition.operator === 'lessThan') return left < right;
      return left <= right;
    }
    default:
      return matches(actual, first);
  }
};

const configuredConditions = (conditions: unknown): JsonRecord[] => (
  Array.isArray(conditions)
    ? conditions.filter((condition): condition is JsonRecord => isRecord(condition) && Boolean(condition.questionId))
    : []
);

const countConditions = (logic: JsonRecord): number => (
  configuredConditions(logic.conditions).length
  + (Array.isArray(logic.groups) ? logic.groups : []).reduce<number>(
    (total, group) => total + (isRecord(group) ? configuredConditions(group.conditions).length : 0),
    0,
  )
);

export const ruleMatches = (logic: JsonRecord, answers: AnswerMap): boolean => {
  if (countConditions(logic) === 0) return true;

  const results: boolean[] = configuredConditions(logic.conditions).map((condition) => evaluateCondition(condition, answers));
  (Array.isArray(logic.groups) ? logic.groups : []).forEach((group) => {
    if (!isRecord(group)) return;
    const groupConditions = configuredConditions(group.conditions);
    if (groupConditions.length === 0) return;
    const groupResults = groupConditions.map((condition) => evaluateCondition(condition, answers));
    results.push(group.match === 'any' ? groupResults.some(Boolean) : groupResults.every(Boolean));
  });

  return logic.match === 'any' ? results.some(Boolean) : results.every(Boolean);
};

const isRuleActive = (logic: unknown): logic is JsonRecord => isRecord(logic) && logic.enabled !== false;
export const hasConditionRule = (logic: unknown): logic is JsonRecord => (
  isRuleActive(logic) && countConditions(logic) > 0
);

export const actionsOf = (logic: JsonRecord): JsonRecord[] => (
  Array.isArray(logic.actions) ? logic.actions.filter(isRecord) : []
);

const resolveVisibility = (questions: JsonRecord[], answers: AnswerMap): Map<string, boolean> => {
  const visibility = new Map<string, boolean>();

  questions.forEach((question) => {
    let visible = question.isVisible !== false;
    const legacy = question.conditionalLogic;
    if (visible && isRecord(legacy) && legacy.dependsOn) {
      const actual = answers[asString(legacy.dependsOn)];
      switch (legacy.operator) {
        case 'equals': visible = matches(actual, legacy.value); break;
        case 'notEquals': visible = !matches(actual, legacy.value); break;
        case 'isAnswered': visible = !isEmptyValue(actual); break;
        case 'isNotAnswered': visible = isEmptyValue(actual); break;
        default: break;
      }
    }
    visibility.set(asString(question.id), visible);
  });

  const showTargets = new Set<string>();
  questions.forEach((question) => {
    if (!hasConditionRule(question.logic)) return;
    actionsOf(question.logic).forEach((action) => {
      if (action.type === 'show_block' && typeof action.targetId === 'string') {
        showTargets.add(action.targetId);
      }
    });
  });
  showTargets.forEach((id) => {
    if (visibility.has(id)) visibility.set(id, false);
  });

  questions.forEach((question) => {
    if (!hasConditionRule(question.logic) || !ruleMatches(question.logic, answers)) return;
    actionsOf(question.logic).forEach((action) => {
      const targetId = asString(action.targetId);
      if (!targetId || !visibility.has(targetId)) return;
      if (action.type === 'hide_block') visibility.set(targetId, false);
      if (action.type === 'show_block') visibility.set(targetId, true);
    });
  });

  return visibility;
};

interface Page { index: number; questionIds: string[] }

const buildPages = (questions: JsonRecord[]): Page[] => {
  const pages: Page[] = [{ index: 0, questionIds: [] }];
  questions.forEach((question) => {
    if (isPageBreak(question)) {
      pages.push({ index: pages.length, questionIds: [] });
      return;
    }
    pages[pages.length - 1].questionIds.push(asString(question.id));
  });
  return pages;
};

const sourceIds = (logic: JsonRecord): string[] => {
  const ids = new Set<string>();
  configuredConditions(logic.conditions).forEach((condition) => ids.add(asString(condition.questionId)));
  (Array.isArray(logic.groups) ? logic.groups : []).forEach((group) => {
    if (isRecord(group)) {
      configuredConditions(group.conditions).forEach((condition) => ids.add(asString(condition.questionId)));
    }
  });
  return [...ids];
};

export const FOLLOW_UP_SUFFIX = '::followup';

const effectiveAnswers = (
  answers: AnswerMap,
  visibility: Map<string, boolean>,
  pageByQuestion: Map<string, number>,
  activePages: Set<number>,
): AnswerMap => {
  const result: AnswerMap = {};
  Object.entries(answers).forEach(([key, value]) => {
    const questionId = key.endsWith(FOLLOW_UP_SUFFIX) ? key.slice(0, -FOLLOW_UP_SUFFIX.length) : key;
    if (!pageByQuestion.has(questionId)) {
      result[key] = value;
      return;
    }
    if (visibility.get(questionId) === false) return;
    if (!activePages.has(pageByQuestion.get(questionId)!)) return;
    result[key] = value;
  });
  return result;
};

export interface SurveyWalk {
  /** First termination rule that fires on the walked path, or null. */
  termination: ServerTermination | null;
  /** Pages (0-based) the respondent walked through for these answers. */
  activePages: Set<number>;
  visibility: Map<string, boolean>;
  pageByQuestion: Map<string, number>;
  questions: JsonRecord[];
  /** Answers of visible questions on walked pages (stale answers removed). */
  effective: AnswerMap;
}

/**
 * Walks the survey for the given answers: which pages the respondent passes through, which questions are
 * visible, and whether a termination rule fires on the way.
 */
export const walkSurvey = (
  survey: { questions?: unknown },
  answersInput: unknown,
): SurveyWalk => {
  const questions = getQuestions(survey);
  const answers = Array.isArray(answersInput) ? answersToMap(answersInput) : (isRecord(answersInput) ? answersInput : {});
  const pages = buildPages(questions);
  const pageByQuestion = new Map<string, number>();
  pages.forEach((page) => page.questionIds.forEach((id) => pageByQuestion.set(id, page.index)));
  const byId = new Map(questions.map((question) => [asString(question.id), question]));
  const visibility = resolveVisibility(questions, answers);

  interface Rule { carrier: JsonRecord; logic: JsonRecord; trigger: number }
  const rules: Rule[] = questions
    .filter((question) => isRuleActive(question.logic))
    .map((question) => {
      const logic = question.logic as JsonRecord;
      const sourcePages = sourceIds(logic)
        .map((id) => pageByQuestion.get(id))
        .filter((page): page is number => typeof page === 'number');
      return {
        carrier: question,
        logic,
        trigger: sourcePages.length > 0 ? Math.max(...sourcePages) : (pageByQuestion.get(asString(question.id)) ?? 0),
      };
    });

  const terminateRules = rules.filter((rule) => actionsOf(rule.logic).some((action) => action.type === 'terminate_survey'));
  const jumpRules = rules.filter((rule) => actionsOf(rule.logic).some(
    (action) => action.type === 'jump_to_page' || action.type === 'jump_to_block',
  ));

  const renderable = (page: Page) => page.questionIds.some((id) => {
    const question = byId.get(id);
    return Boolean(question) && !isSystemField(question!) && visibility.get(id) !== false;
  });
  const firstRenderableFrom = (from: number): number | null => {
    for (let index = Math.max(from, 0); index < pages.length; index += 1) {
      if (renderable(pages[index])) return index;
    }
    return null;
  };

  let current = firstRenderableFrom(0);
  const activePages = new Set<number>();
  let termination: ServerTermination | null = null;

  for (let step = 0; current !== null && step < 500; step += 1) {
    const here: number = current;
    activePages.add(here);
    const scoped = effectiveAnswers(answers, visibility, pageByQuestion, activePages);

    for (const rule of terminateRules) {
      if (rule.trigger > here || !activePages.has(rule.trigger)) continue;
      if (ruleMatches(rule.logic, scoped)) {
        const action = actionsOf(rule.logic).find((candidate) => candidate.type === 'terminate_survey')!;
        termination = {
          questionId: asString(rule.carrier.id),
          actionId: asString(action.id),
          title: asString(action.title).trim() || DEFAULT_TERMINATION_TITLE,
          message: asString(action.message).trim() || DEFAULT_TERMINATION_MESSAGE,
          outcome: action.outcome === 'over_quota' || action.outcome === 'quality' ? action.outcome : 'terminated',
          pageIndex: here,
        };
        break;
      }
    }
    if (termination) break;

    let destination = here + 1;
    for (const rule of jumpRules) {
      if (rule.trigger !== here || !ruleMatches(rule.logic, scoped)) continue;
      const target = actionsOf(rule.logic)
        .map((action) => {
          let page: number | undefined;
          if (action.type === 'jump_to_page' && typeof action.page === 'number') page = Math.trunc(action.page) - 1;
          if (action.type === 'jump_to_block') page = pageByQuestion.get(asString(action.targetId));
          return page !== undefined && page > here && page < pages.length ? page : null;
        })
        .find((candidate): candidate is number => candidate !== null);
      if (target !== undefined) {
        destination = target;
        break;
      }
    }

    const next = firstRenderableFrom(destination);
    if (next === null || next <= here || activePages.has(next)) break;
    current = next;
  }

  return {
    termination,
    activePages,
    visibility,
    pageByQuestion,
    questions,
    effective: effectiveAnswers(answers, visibility, pageByQuestion, activePages),
  };
};

/**
 * Walks the survey for the given answers and returns the first termination that fires, or null.
 */
export const findServerTermination = (
  survey: { questions?: unknown },
  answersInput: unknown,
): ServerTermination | null => walkSurvey(survey, answersInput).termination;

/** True when any terminate rule exists (cheap pre-check). */
export const surveyHasTerminationRule = (survey: { questions?: unknown }): boolean => (
  getQuestions(survey).some((question) => (
    isRuleActive(question.logic) && actionsOf(question.logic).some((action) => action.type === 'terminate_survey')
  ))
);
