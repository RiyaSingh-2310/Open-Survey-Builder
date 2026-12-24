import type { Question, SurveySettings } from '@/types/survey';
import { createSeededRandom, shuffleWithFixed } from './randomization';

export type QuestionRandomizationMode = 'original' | 'all' | 'groups';
export type QuestionGroupOrder = 'fixed' | 'randomized' | 'excluded';

export interface QuestionRandomizationGroup {
  id: string;
  name: string;
  order: QuestionGroupOrder;
  questionIds: string[];
}

export interface QuestionRandomizationSettings {
  mode: QuestionRandomizationMode;
  excludedQuestionIds?: string[];
  groups?: QuestionRandomizationGroup[];
}

const STRUCTURAL_TYPES = new Set(['content']);

export const isStructuralQuestion = (question: Pick<Question, 'type' | 'blockType' | 'contentKind'>): boolean => (
  question.type === 'content'
  || question.blockType === 'content'
  || question.blockType === 'pageBreak'
  || question.contentKind === 'pageBreak'
  || STRUCTURAL_TYPES.has(question.type)
);

export const readQuestionRandomization = (
  settings: SurveySettings | null | undefined,
): QuestionRandomizationSettings => {
  const raw = settings?.questionRandomization;
  const mode = raw?.mode === 'all' || raw?.mode === 'groups' ? raw.mode : 'original';
  return {
    mode,
    excludedQuestionIds: Array.isArray(raw?.excludedQuestionIds)
      ? raw.excludedQuestionIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
      : [],
    groups: Array.isArray(raw?.groups) ? raw.groups : [],
  };
};

export const usesSurveyQuestionRandomization = (settings: SurveySettings | null | undefined): boolean => {
  const config = readQuestionRandomization(settings);
  if (config.mode === 'all') return true;
  if (config.mode === 'groups') {
    return (config.groups ?? []).some((group) => group.order === 'randomized' && group.questionIds.length > 1);
  }
  return false;
};

const logicSources = (question: Question): string[] => {
  const ids: string[] = [];
  const logic = question.logic;
  if (!logic || logic.enabled === false) return ids;
  for (const condition of logic.conditions ?? []) {
    if (condition.questionId) ids.push(condition.questionId.replace(/^question:/, ''));
  }
  for (const group of logic.groups ?? []) {
    for (const condition of group.conditions ?? []) {
      if (condition.questionId) ids.push(condition.questionId.replace(/^question:/, ''));
    }
  }
  return ids;
};

/** Prerequisite edges: source must stay before dependent. */
export const collectOrderConstraints = (questions: Question[]): Array<[string, string]> => {
  const ids = new Set(questions.map((question) => question.id));
  const edges: Array<[string, string]> = [];
  const add = (source: string, dependent: string) => {
    if (source && dependent && source !== dependent && ids.has(source) && ids.has(dependent)) {
      edges.push([source, dependent]);
    }
  };

  questions.forEach((question) => {
    (question.options ?? []).forEach((option) => {
      if (option.jumpToQuestionId) add(question.id, option.jumpToQuestionId);
    });
    const logic = question.logic;
    if (logic && logic.enabled !== false) {
      for (const action of logic.actions ?? []) {
        if (action.type === 'jump_to_block' && action.targetId) add(question.id, action.targetId);
      }
      logicSources(question).forEach((source) => add(source, question.id));
    }
  });

  return edges;
};

const exclusiveBranchKeys = (questions: Question[]): Map<string, string> => {
  const keys = new Map<string, string>();
  questions.forEach((question) => keys.set(question.id, 'shared'));

  const indexById = new Map(questions.map((question, index) => [question.id, index]));

  questions.forEach((question) => {
    const targets = [...new Set(
      (question.options ?? [])
        .map((option) => option.jumpToQuestionId?.trim())
        .filter((id): id is string => Boolean(id && indexById.has(id))),
    )].sort((a, b) => (indexById.get(a) ?? 0) - (indexById.get(b) ?? 0));

    if (targets.length < 2) return;

    const starts = targets.map((id) => indexById.get(id)!);
    const span = starts.length >= 2 ? starts[1] - starts[0] : 1;
    const equalSpans = span >= 1 && starts.every((value, position) => (
      position === 0 || value - starts[position - 1] === span
    ));
    const joinIndex = equalSpans
      ? Math.min(questions.length, starts[starts.length - 1] + span)
      : Math.min(questions.length, starts[starts.length - 1] + 1);

    targets.forEach((targetId, position) => {
      const start = starts[position];
      const end = position < starts.length - 1 ? starts[position + 1] : joinIndex;
      for (let index = start; index < end; index += 1) {
        keys.set(questions[index].id, `branch:${question.id}:${targetId}`);
      }
    });
  });

  return keys;
};

const repairOrder = (ids: string[], edges: Array<[string, string]>): string[] => {
  const result = [...ids];
  const relevant = edges.filter(([source, dependent]) => result.includes(source) && result.includes(dependent));
  let changed = true;
  let guard = 0;
  while (changed && guard < result.length * result.length + 2) {
    changed = false;
    guard += 1;
    for (const [source, dependent] of relevant) {
      const sourceIndex = result.indexOf(source);
      const dependentIndex = result.indexOf(dependent);
      if (sourceIndex > dependentIndex) {
        result.splice(sourceIndex, 1);
        result.splice(dependentIndex, 0, source);
        changed = true;
      }
    }
  }
  return result;
};

const shuffleIds = (ids: string[], seed: string, edges: Array<[string, string]>): string[] => {
  if (ids.length < 2) return ids;
  const random = createSeededRandom(seed);
  const shuffled = shuffleWithFixed(ids, () => false, random);
  return repairOrder(shuffled, edges);
};

const groupLookup = (config: QuestionRandomizationSettings) => {
  const byQuestion = new Map<string, QuestionRandomizationGroup>();
  (config.groups ?? []).forEach((group) => {
    group.questionIds.forEach((id) => {
      if (!byQuestion.has(id)) byQuestion.set(id, group);
    });
  });
  return byQuestion;
};

/**
 * Returns answerable question ids in the respondent's display order.
 * Structural blocks are omitted here and reinserted by applyQuestionOrder.
 */
export const buildRespondentQuestionOrder = (
  questions: Question[],
  settings: SurveySettings | null | undefined,
  seed: string,
): string[] => {
  const config = readQuestionRandomization(settings);
  const answerable = questions.filter((question) => !isStructuralQuestion(question));
  const originalIds = answerable.map((question) => question.id);
  if (config.mode === 'original' || !seed) return originalIds;

  const excluded = new Set(config.excludedQuestionIds ?? []);
  const groups = groupLookup(config);
  const branchKeys = exclusiveBranchKeys(questions);
  const edges = collectOrderConstraints(questions);

  const movable = (question: Question): boolean => {
    if (excluded.has(question.id)) return false;
    if (config.mode === 'all') return true;
    const group = groups.get(question.id);
    return group?.order === 'randomized';
  };

  // Shuffle within each contiguous run of movable questions that share a branch key.
  // Fixed questions, excluded questions, and branch boundaries stay in place.
  const result = [...answerable];
  let index = 0;
  while (index < result.length) {
    if (!movable(result[index])) {
      index += 1;
      continue;
    }
    const branch = branchKeys.get(result[index].id) ?? 'shared';
    const groupId = config.mode === 'groups' ? groups.get(result[index].id)?.id ?? '' : 'all';
    let end = index + 1;
    while (
      end < result.length
      && movable(result[end])
      && (branchKeys.get(result[end].id) ?? 'shared') === branch
      && (config.mode === 'all' || (groups.get(result[end].id)?.id ?? '') === groupId)
    ) {
      end += 1;
    }

    const slice = result.slice(index, end);
    // Keep a branch entry question first so jump destinations remain the start of that branch.
    const entryFixed = branch.startsWith('branch:') && slice.length > 1;
    const head = entryFixed ? slice.slice(0, 1) : [];
    const tail = entryFixed ? slice.slice(1) : slice;
    const shuffledTail = shuffleIds(tail.map((question) => question.id), `${seed}::${branch}::${groupId}::${index}`, edges);
    const byId = new Map(slice.map((question) => [question.id, question]));
    const nextSlice = [...head, ...shuffledTail.map((id) => byId.get(id)!)];
    nextSlice.forEach((question, offset) => {
      result[index + offset] = question;
    });
    index = end;
  }

  return repairOrder(result.map((question) => question.id), edges);
};

export const applyQuestionOrder = (
  questions: Question[],
  order: string[] | null | undefined,
): Question[] => {
  if (!order || order.length === 0) return questions;
  const byId = new Map(questions.map((question) => [question.id, question]));
  const used = new Set<string>();
  const orderedAnswerable: Question[] = [];
  order.forEach((id) => {
    const question = byId.get(id);
    if (question && !isStructuralQuestion(question) && !used.has(id)) {
      orderedAnswerable.push(question);
      used.add(id);
    }
  });
  questions.forEach((question) => {
    if (!isStructuralQuestion(question) && !used.has(question.id)) {
      orderedAnswerable.push(question);
      used.add(question.id);
    }
  });

  let cursor = 0;
  return questions.map((question) => {
    if (isStructuralQuestion(question)) return question;
    const next = orderedAnswerable[cursor];
    cursor += 1;
    return next ?? question;
  });
};

export const validateQuestionRandomization = (
  questions: Question[],
  settings: SurveySettings | null | undefined,
): string[] => {
  const config = readQuestionRandomization(settings);
  const issues: string[] = [];
  if (config.mode === 'original') return issues;

  const ids = new Set(questions.map((question) => question.id));
  const seen = new Set<string>();

  (config.excludedQuestionIds ?? []).forEach((id) => {
    if (!ids.has(id)) issues.push('A question excluded from randomization no longer exists.');
  });

  if (config.mode === 'groups') {
    if (!config.groups || config.groups.length === 0) {
      issues.push('Add at least one question group before publishing randomized groups.');
    }
    (config.groups ?? []).forEach((group) => {
      if (!group.id || !group.name?.trim()) {
        issues.push('Each randomization group needs a name.');
      }
      if (group.order !== 'fixed' && group.order !== 'randomized' && group.order !== 'excluded') {
        issues.push(`Group "${group.name || group.id}" has an invalid order setting.`);
      }
      if (!group.questionIds.length) {
        issues.push(`Group "${group.name || group.id}" has no questions.`);
      }
      group.questionIds.forEach((id) => {
        if (!ids.has(id)) issues.push(`Group "${group.name || group.id}" includes a question that no longer exists.`);
        if (seen.has(id)) issues.push('A question can belong to only one randomization group.');
        seen.add(id);
      });
    });
  }

  const branchKeys = exclusiveBranchKeys(questions);
  if (config.mode === 'groups') {
    (config.groups ?? []).forEach((group) => {
      if (group.order !== 'randomized') return;
      const keys = new Set(
        group.questionIds
          .map((id) => branchKeys.get(id) ?? 'shared')
          .filter((key) => key !== 'shared'),
      );
      if (keys.size > 1) {
        issues.push(`Group "${group.name}" mixes questions from different jump-logic branches.`);
      }
    });
  }

  return [...new Set(issues)];
};
