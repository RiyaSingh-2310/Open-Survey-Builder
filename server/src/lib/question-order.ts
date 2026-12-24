type JsonRecord = Record<string, unknown>;

export type QuestionRandomizationMode = 'original' | 'all' | 'groups';

const isRecord = (value: unknown): value is JsonRecord => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);

const asString = (value: unknown): string => (typeof value === 'string' ? value : '');

const hashSeed = (seed: string): number => {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i += 1) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
};

const createSeededRandom = (seed: string): (() => number) => {
  let state = hashSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const shuffle = <T,>(items: T[], random: () => number): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

const isStructural = (question: JsonRecord): boolean => (
  question.type === 'content'
  || question.blockType === 'content'
  || question.blockType === 'pageBreak'
  || question.contentKind === 'pageBreak'
);

const readConfig = (settings: unknown) => {
  const raw = isRecord(settings) && isRecord(settings.questionRandomization)
    ? settings.questionRandomization
    : {};
  const mode = raw.mode === 'all' || raw.mode === 'groups' ? raw.mode : 'original';
  const groups = Array.isArray(raw.groups) ? raw.groups.filter(isRecord).map((group) => ({
    id: asString(group.id),
    name: asString(group.name),
    order: group.order === 'randomized' || group.order === 'excluded' ? group.order : 'fixed',
    questionIds: Array.isArray(group.questionIds)
      ? group.questionIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
      : [],
  })) : [];
  const excludedQuestionIds = Array.isArray(raw.excludedQuestionIds)
    ? raw.excludedQuestionIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
    : [];
  return { mode, groups, excludedQuestionIds };
};

const questionsOf = (input: unknown): JsonRecord[] => (
  Array.isArray(input) ? input.filter(isRecord) : []
);

const collectEdges = (questions: JsonRecord[]): Array<[string, string]> => {
  const ids = new Set(questions.map((question) => asString(question.id)).filter(Boolean));
  const edges: Array<[string, string]> = [];
  const add = (source: string, dependent: string) => {
    if (source && dependent && source !== dependent && ids.has(source) && ids.has(dependent)) {
      edges.push([source, dependent]);
    }
  };

  questions.forEach((question) => {
    const id = asString(question.id);
    const options = Array.isArray(question.options) ? question.options : [];
    options.forEach((option) => {
      if (isRecord(option)) add(id, asString(option.jumpToQuestionId));
    });
    if (!isRecord(question.logic) || question.logic.enabled === false) return;
    const actions = Array.isArray(question.logic.actions) ? question.logic.actions : [];
    actions.forEach((action) => {
      if (isRecord(action) && action.type === 'jump_to_block') add(id, asString(action.targetId));
    });
    const conditions = [
      ...(Array.isArray(question.logic.conditions) ? question.logic.conditions : []),
      ...(Array.isArray(question.logic.groups)
        ? question.logic.groups.flatMap((group) => (
          isRecord(group) && Array.isArray(group.conditions) ? group.conditions : []
        ))
        : []),
    ];
    conditions.forEach((condition) => {
      if (isRecord(condition)) add(asString(condition.questionId).replace(/^question:/, ''), id);
    });
  });

  return edges;
};

const branchKeys = (questions: JsonRecord[]): Map<string, string> => {
  const keys = new Map<string, string>();
  questions.forEach((question) => keys.set(asString(question.id), 'shared'));
  const indexById = new Map(questions.map((question, index) => [asString(question.id), index]));

  questions.forEach((question) => {
    const options = Array.isArray(question.options) ? question.options : [];
    const targets = [...new Set(options.flatMap((option) => {
      if (!isRecord(option)) return [];
      const target = asString(option.jumpToQuestionId).trim();
      return target && indexById.has(target) ? [target] : [];
    }))].sort((a, b) => (indexById.get(a) ?? 0) - (indexById.get(b) ?? 0));
    if (targets.length < 2) return;

    const starts = targets.map((id) => indexById.get(id)!);
    const span = starts[1] - starts[0];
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
        keys.set(asString(questions[index].id), `branch:${asString(question.id)}:${targetId}`);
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

export const buildRespondentQuestionOrder = (
  questionsInput: unknown,
  settings: unknown,
  seed: string,
): string[] => {
  const questions = questionsOf(questionsInput);
  const answerable = questions.filter((question) => !isStructural(question) && asString(question.id));
  const originalIds = answerable.map((question) => asString(question.id));
  const config = readConfig(settings);
  if (config.mode === 'original' || !seed) return originalIds;

  const excluded = new Set(config.excludedQuestionIds);
  const groupByQuestion = new Map<string, { id: string; order: string }>();
  config.groups.forEach((group) => {
    group.questionIds.forEach((id) => {
      if (!groupByQuestion.has(id)) groupByQuestion.set(id, { id: group.id, order: group.order });
    });
  });
  const keys = branchKeys(questions);
  const edges = collectEdges(questions);
  const movable = (id: string) => {
    if (excluded.has(id)) return false;
    if (config.mode === 'all') return true;
    return groupByQuestion.get(id)?.order === 'randomized';
  };

  const result = [...originalIds];
  let index = 0;
  while (index < result.length) {
    if (!movable(result[index])) {
      index += 1;
      continue;
    }
    const branch = keys.get(result[index]) ?? 'shared';
    const groupId = config.mode === 'groups' ? groupByQuestion.get(result[index])?.id ?? '' : 'all';
    let end = index + 1;
    while (
      end < result.length
      && movable(result[end])
      && (keys.get(result[end]) ?? 'shared') === branch
      && (config.mode === 'all' || (groupByQuestion.get(result[end])?.id ?? '') === groupId)
    ) {
      end += 1;
    }
    const slice = result.slice(index, end);
    const entryFixed = branch.startsWith('branch:') && slice.length > 1;
    const head = entryFixed ? slice.slice(0, 1) : [];
    const tail = entryFixed ? slice.slice(1) : slice;
    const shuffledTail = repairOrder(
      shuffle(tail, createSeededRandom(`${seed}::${branch}::${groupId}::${index}`)),
      edges,
    );
    [...head, ...shuffledTail].forEach((id, offset) => {
      result[index + offset] = id;
    });
    index = end;
  }

  return repairOrder(result, edges);
};

export const validateQuestionRandomization = (questionsInput: unknown, settings: unknown): string[] => {
  const questions = questionsOf(questionsInput);
  const config = readConfig(settings);
  if (config.mode === 'original') return [];
  const ids = new Set(questions.map((question) => asString(question.id)).filter(Boolean));
  const issues: string[] = [];
  const seen = new Set<string>();

  config.excludedQuestionIds.forEach((id) => {
    if (!ids.has(id)) issues.push('A question excluded from randomization no longer exists.');
  });

  if (config.mode === 'groups') {
    if (config.groups.length === 0) {
      issues.push('Add at least one question group before publishing randomized groups.');
    }
    config.groups.forEach((group) => {
      if (!group.id || !group.name.trim()) issues.push('Each randomization group needs a name.');
      if (!group.questionIds.length) issues.push(`Group "${group.name || group.id}" has no questions.`);
      group.questionIds.forEach((id) => {
        if (!ids.has(id)) issues.push(`Group "${group.name || group.id}" includes a question that no longer exists.`);
        if (seen.has(id)) issues.push('A question can belong to only one randomization group.');
        seen.add(id);
      });
    });
  }

  const keys = branchKeys(questions);
  if (config.mode === 'groups') {
    config.groups.forEach((group) => {
      if (group.order !== 'randomized') return;
      const branchSet = new Set(
        group.questionIds.map((id) => keys.get(id) ?? 'shared').filter((key) => key !== 'shared'),
      );
      if (branchSet.size > 1) {
        issues.push(`Group "${group.name}" mixes questions from different jump-logic branches.`);
      }
    });
  }

  return [...new Set(issues)];
};

export const preserveQuestionOrderMetadata = (
  existingMetadata: unknown,
  incomingMetadata: unknown,
): Record<string, unknown> => {
  const existing = isRecord(existingMetadata) ? existingMetadata : {};
  const incoming = isRecord(incomingMetadata) ? { ...incomingMetadata } : {};
  if (Array.isArray(existing.questionOrder)) {
    incoming.questionOrder = existing.questionOrder;
  }
  if (typeof existing.randomizationSeed === 'string') {
    incoming.randomizationSeed = existing.randomizationSeed;
  }
  return incoming;
};
