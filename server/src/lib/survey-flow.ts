/**
 * Server-side mirror of the respondent survey-flow engine (src/features/survey-response/lib/survey-flow.ts).
 *
 * The server uses it to VERIFY termination: a client may only end a survey as "terminated" when a
 * termination rule really matches the submitted answers, and a survey that must terminate can never be
 * stored as a normally submitted response. Keep the semantics in sync with the frontend engine:
 *  - pages split at page-break blocks
 *  - rules are evaluated when leaving the rule's trigger question
 *  - only visible questions on the walked question path count
 *  - jumps only go forward
 *  - exclusive option branches reconverge after the last branch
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

/** Mirrors client enable/disable logic. Missing entries mean the question stays enabled. */
export const resolveEnabled = (questions: JsonRecord[], answers: AnswerMap): Map<string, boolean> => {
  const enabled = new Map<string, boolean>();
  questions.forEach((question) => enabled.set(asString(question.id), true));

  const enableTargets = new Set<string>();
  questions.forEach((question) => {
    if (!hasConditionRule(question.logic)) return;
    actionsOf(question.logic).forEach((action) => {
      if (action.type === 'enable_block' && typeof action.targetId === 'string') enableTargets.add(action.targetId);
    });
  });
  enableTargets.forEach((id) => {
    if (enabled.has(id)) enabled.set(id, false);
  });

  questions.forEach((question) => {
    if (!hasConditionRule(question.logic) || !ruleMatches(question.logic, answers)) return;
    actionsOf(question.logic).forEach((action) => {
      const targetId = asString(action.targetId);
      if (!targetId || !enabled.has(targetId)) return;
      if (action.type === 'disable_block') enabled.set(targetId, false);
      if (action.type === 'enable_block') enabled.set(targetId, true);
    });
  });

  return enabled;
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
  /** Answerable questions the respondent actually reached. */
  activeQuestionIds: Set<string>;
  visibility: Map<string, boolean>;
  enabled: Map<string, boolean>;
  pageByQuestion: Map<string, number>;
  questions: JsonRecord[];
  /** Answers of visible questions on the walked path (stale answers removed). */
  effective: AnswerMap;
}

const isContentBlock = (question: JsonRecord): boolean => question.type === 'content';

const isAnswerable = (question: JsonRecord): boolean => (
  !isSystemField(question) && !isContentBlock(question) && !isPageBreak(question)
);

const isShown = (question: JsonRecord, visibility: Map<string, boolean>): boolean => (
  !isSystemField(question) && !isPageBreak(question) && visibility.get(asString(question.id)) !== false
);

const optionJumpTarget = (question: JsonRecord, answers: AnswerMap): string | null => {
  const value = answers[asString(question.id)];
  if (typeof value !== 'string' || !value || !Array.isArray(question.options)) return null;
  const option = question.options.find((candidate) => (
    isRecord(candidate) && (candidate.id === value || candidate.text === value)
  ));
  if (!isRecord(option) || typeof option.jumpToQuestionId !== 'string') return null;
  const target = option.jumpToQuestionId.trim();
  return target || null;
};

const exclusiveJumpTargets = (question: JsonRecord): string[] => {
  const targets = new Set<string>();
  if (Array.isArray(question.options)) {
    question.options.forEach((option) => {
      if (isRecord(option) && typeof option.jumpToQuestionId === 'string' && option.jumpToQuestionId.trim()) {
        targets.add(option.jumpToQuestionId.trim());
      }
    });
  }
  if (isRuleActive(question.logic)) {
    actionsOf(question.logic).forEach((action) => {
      if (action.type === 'jump_to_block' && typeof action.targetId === 'string') {
        targets.add(action.targetId);
      }
    });
  }
  return [...targets];
};

const triggerQuestionId = (carrier: JsonRecord, logic: JsonRecord, order: Map<string, number>): string => {
  const sources = sourceIds(logic).filter((id) => order.has(id));
  if (sources.length === 0) return asString(carrier.id);
  return sources.reduce((latest, id) => ((order.get(id) ?? -1) > (order.get(latest) ?? -1) ? id : latest), sources[0]);
};

const scopedAnswers = (
  answers: AnswerMap,
  visibility: Map<string, boolean>,
  activeQuestionIds: Set<string>,
  byId: Map<string, JsonRecord>,
): AnswerMap => {
  const result: AnswerMap = {};
  Object.entries(answers).forEach(([key, value]) => {
    const questionId = key.endsWith(FOLLOW_UP_SUFFIX) ? key.slice(0, -FOLLOW_UP_SUFFIX.length) : key;
    const question = byId.get(questionId);
    if (!question) {
      result[key] = value;
      return;
    }
    if (visibility.get(questionId) === false) return;
    if (!isSystemField(question) && !activeQuestionIds.has(questionId)) return;
    result[key] = value;
  });
  return result;
};

/**
 * Walks the survey one answerable question at a time so server validation matches the respondent flow.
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
  const enabled = resolveEnabled(questions, answers);
  const order = new Map(questions.map((question, index) => [asString(question.id), index]));

  const firstShownFrom = (fromIndex: number): JsonRecord | null => {
    for (let index = Math.max(fromIndex, 0); index < questions.length; index += 1) {
      const question = questions[index];
      if (isAnswerable(question) && isShown(question, visibility)) return question;
    }
    return null;
  };

  const sortedTargetIndexes = (targets: Set<string>): number[] => (
    [...targets]
      .map((id) => order.get(id))
      .filter((index): index is number => typeof index === 'number')
      .sort((left, right) => left - right)
  );

  const exclusiveBranchJoinIndex = (targets: Set<string>): number => {
    const indexes = sortedTargetIndexes(targets);
    if (indexes.length === 0) return questions.length;
    const lastStart = indexes[indexes.length - 1];
    for (let index = lastStart + 1; index < questions.length; index += 1) {
      if (isPageBreak(questions[index])) return index;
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

  const isInsideTakenBranch = (nextIndex: number, takenId: string, targets: Set<string>, joinIndex: number): boolean => {
    const takenStart = order.get(takenId);
    if (takenStart === undefined) return false;
    const indexes = sortedTargetIndexes(targets);
    const position = indexes.indexOf(takenStart);
    const takenEnd = position >= 0 && position < indexes.length - 1
      ? indexes[position + 1]
      : joinIndex;
    return nextIndex >= takenStart && nextIndex < takenEnd;
  };

  const terminateRules = questions.filter((question) => (
    isRuleActive(question.logic) && actionsOf(question.logic as JsonRecord).some((action) => action.type === 'terminate_survey')
  ));
  const jumpRules = questions.filter((question) => (
    isRuleActive(question.logic)
    && actionsOf(question.logic as JsonRecord).some((action) => (
      action.type === 'jump_to_page' || action.type === 'jump_to_block' || action.type === 'jump_to_submit'
    ))
  ));

  let current = firstShownFrom(0);
  const activeQuestionIds = new Set<string>();
  const activePages = new Set<number>();
  const branchSkips: Array<{ targets: Set<string>; taken: string }> = [];
  let termination: ServerTermination | null = null;

  for (let step = 0; current && step < 500; step += 1) {
    const hereId = asString(current.id);
    if (activeQuestionIds.has(hereId)) break;
    activeQuestionIds.add(hereId);
    const page = pageByQuestion.get(hereId);
    if (typeof page === 'number') activePages.add(page);
    const scoped = scopedAnswers(answers, visibility, activeQuestionIds, byId);

    for (const carrier of terminateRules) {
      const logic = carrier.logic as JsonRecord;
      if (triggerQuestionId(carrier, logic, order) !== hereId) continue;
      if (!ruleMatches(logic, scoped)) continue;
      const action = actionsOf(logic).find((candidate) => candidate.type === 'terminate_survey')!;
      termination = {
        questionId: asString(carrier.id),
        actionId: asString(action.id),
        title: asString(action.title).trim() || DEFAULT_TERMINATION_TITLE,
        message: asString(action.message).trim() || DEFAULT_TERMINATION_MESSAGE,
        outcome: action.outcome === 'over_quota' || action.outcome === 'quality' ? action.outcome : 'terminated',
        pageIndex: page ?? 0,
      };
      break;
    }
    if (termination) break;

    let destinationId = optionJumpTarget(current, scoped);
    let skipToSubmit = false;
    for (const carrier of jumpRules) {
      const logic = carrier.logic as JsonRecord;
      if (triggerQuestionId(carrier, logic, order) !== hereId || !ruleMatches(logic, scoped)) continue;
      const jumpAction = actionsOf(logic).find((action) => (
        action.type === 'jump_to_page' || action.type === 'jump_to_block' || action.type === 'jump_to_submit'
      ));
      if (!jumpAction) continue;
      if (jumpAction.type === 'jump_to_submit') {
        skipToSubmit = true;
        break;
      }
      if (jumpAction.type === 'jump_to_block') {
        const targetId = asString(jumpAction.targetId);
        if ((order.get(targetId) ?? -1) > (order.get(hereId) ?? -1)) destinationId = targetId;
      } else if (typeof jumpAction.page === 'number') {
        const pageIndex = Math.trunc(jumpAction.page) - 1;
        const targetPage = pages[pageIndex];
        const target = targetPage?.questionIds
          .map((id) => byId.get(id))
          .find((question) => question && isAnswerable(question));
        const targetId = target ? asString(target.id) : '';
        if (targetId && (order.get(targetId) ?? -1) > (order.get(hereId) ?? -1)) destinationId = targetId;
      }
      if (destinationId) break;
    }
    if (skipToSubmit) break;

    const exclusive = exclusiveJumpTargets(current);
    if (destinationId && exclusive.length > 1) {
      branchSkips.push({ targets: new Set(exclusive), taken: destinationId });
    }

    let next: JsonRecord | null = null;
    if (destinationId) {
      next = firstShownFrom(order.get(destinationId) ?? questions.length);
    } else {
      next = firstShownFrom((order.get(hereId) ?? 0) + 1);
      while (next) {
        const nextIndex = order.get(asString(next.id)) ?? -1;
        const skip = branchSkips.find((branch) => {
          const joinIndex = exclusiveBranchJoinIndex(branch.targets);
          const indexes = sortedTargetIndexes(branch.targets);
          const zoneStart = indexes[0] ?? joinIndex;
          if (nextIndex < zoneStart || nextIndex >= joinIndex) return false;
          return !isInsideTakenBranch(nextIndex, branch.taken, branch.targets, joinIndex);
        });
        if (!skip) break;
        next = firstShownFrom(exclusiveBranchJoinIndex(skip.targets));
      }
    }

    if (!next || (order.get(asString(next.id)) ?? 0) <= (order.get(hereId) ?? 0)) break;
    current = next;
  }

  return {
    termination,
    activePages,
    activeQuestionIds,
    visibility,
    enabled,
    pageByQuestion,
    questions,
    effective: scopedAnswers(answers, visibility, activeQuestionIds, byId),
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
