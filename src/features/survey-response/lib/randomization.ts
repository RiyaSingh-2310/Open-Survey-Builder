import type { Question, SurveySettings } from '@/types/survey';
import { buildSurveyPages } from './survey-flow';
import {
  applyQuestionOrder,
  buildRespondentQuestionOrder,
  usesSurveyQuestionRandomization,
} from './question-order';

/**
 * Deterministic, seeded randomization.
 *
 * The seed is the respondent's response id, so the same respondent always sees the same
 * order (refresh / Back / resume) while different respondents see different orders.
 * Only the display order changes: option ids, question ids and stored answers are never touched.
 */

const hashSeed = (seed: string): number => {
  // xmur3
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i += 1) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
};

export const createSeededRandom = (seed: string): (() => number) => {
  // mulberry32
  let state = hashSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * Fisher–Yates shuffle of the movable items only. Fixed items keep their exact index.
 */
export const shuffleWithFixed = <T>(
  items: T[],
  isFixed: (item: T, index: number) => boolean,
  random: () => number,
): T[] => {
  const movableIndexes: number[] = [];
  items.forEach((item, index) => {
    if (!isFixed(item, index)) movableIndexes.push(index);
  });

  const movable = movableIndexes.map((index) => items[index]);
  for (let i = movable.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [movable[i], movable[j]] = [movable[j], movable[i]];
  }

  const result = [...items];
  movableIndexes.forEach((slot, position) => {
    result[slot] = movable[position];
  });
  return result;
};

const OPTION_RANDOMIZABLE_TYPES = new Set<Question['type']>(['multipleChoice', 'checkboxes', 'ranking', 'matrix']);

export const canRandomizeOptions = (question: Question): boolean =>
  OPTION_RANDOMIZABLE_TYPES.has(question.type) && (question.options?.length ?? 0) > 1;

export const usesRandomization = (questions: Question[], settings?: SurveySettings | null): boolean =>
  usesSurveyQuestionRandomization(settings)
  || questions.some((question) => (
    (question.randomizeOptions === true && canRandomizeOptions(question))
    || Boolean(question.randomizationGroup?.trim())
  ));

/** Returns the question with its options in the seeded order (ids unchanged). */
export const applyOptionRandomization = (question: Question, seed: string): Question => {
  if (question.randomizeOptions !== true || !canRandomizeOptions(question)) {
    return question;
  }
  const random = createSeededRandom(`${seed}::options::${question.id}`);
  return {
    ...question,
    options: shuffleWithFixed(question.options, (option) => option.fixed === true, random),
  };
};

/**
 * Reorders questions that share a `randomizationGroup` on the same page among the slots those
 * questions occupy. Questions without a group, headings, page breaks and other structural blocks
 * keep their position.
 */
export const applyQuestionOrderRandomization = (questions: Question[], seed: string): Question[] => {
  const pages = buildSurveyPages(questions);
  const indexById = new Map(questions.map((question, index) => [question.id, index]));
  const result = [...questions];

  pages.forEach((page) => {
    const groups = new Map<string, number[]>();
    page.questionIds.forEach((id) => {
      const index = indexById.get(id)!;
      const group = questions[index].randomizationGroup?.trim();
      if (!group) return;
      groups.set(group, [...(groups.get(group) ?? []), index]);
    });

    groups.forEach((slots, group) => {
      if (slots.length < 2) return;
      const random = createSeededRandom(`${seed}::order::${page.index}::${group}`);
      const members = slots.map((slot) => questions[slot]);
      const shuffled = shuffleWithFixed(members, () => false, random);
      slots.forEach((slot, position) => {
        result[slot] = shuffled[position];
      });
    });
  });

  return result;
};

/** Questions in respondent display order, with randomized options. */
export const applyRandomization = (
  questions: Question[],
  seed: string | null | undefined,
  settings?: SurveySettings | null,
  persistedOrder?: string[] | null,
): Question[] => {
  if (!seed && !persistedOrder?.length) {
    return questions;
  }
  const surveyLevel = usesSurveyQuestionRandomization(settings);
  const ordered = persistedOrder?.length
    ? applyQuestionOrder(questions, persistedOrder)
    : surveyLevel && seed
      ? applyQuestionOrder(questions, buildRespondentQuestionOrder(questions, settings, seed))
      : applyQuestionOrderRandomization(questions, seed || 'preview');
  if (!seed) return ordered;
  return ordered.map((question) => applyOptionRandomization(question, seed));
};
