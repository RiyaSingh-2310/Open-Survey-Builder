import { arrayMove } from '@dnd-kit/sortable';

import type { Question, QuestionOption } from '@/types/survey';

/** Which list of a question a bulk insert / reorder applies to. Matrix questions have two lists. */
export type OptionListTarget = 'options' | 'rows' | 'columns';

export const newOptionId = (): string => (
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `option-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
);

/** Moves the item with `activeId` to the position of `overId`. Returns the same array when nothing moves. */
export const reorderOptions = (
  options: QuestionOption[],
  activeId: string,
  overId: string,
): QuestionOption[] => {
  const from = options.findIndex((option) => option.id === activeId);
  const to = options.findIndex((option) => option.id === overId);
  if (from < 0 || to < 0 || from === to) {
    return options;
  }
  return arrayMove(options, from, to);
};

/**
 * Fisher–Yates shuffle of the complete list. Ids, text and every other field are untouched, only the order
 * changes. With two or more items the result is guaranteed to differ from the input order, so clicking
 * "randomize" always visibly does something.
 */
export const shuffleOptions = (
  options: QuestionOption[],
  random: () => number = Math.random,
): QuestionOption[] => {
  if (options.length < 2) {
    return options;
  }

  const sameOrder = (a: QuestionOption[], b: QuestionOption[]) => a.every((item, index) => item === b[index]);

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const next = [...options];
    for (let i = next.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    if (!sameOrder(next, options)) {
      return next;
    }
  }

  // Extremely unlikely (or a degenerate random source): rotate by one so the order still changes.
  return [...options.slice(1), options[0]];
};

/** One entry per non-empty line, trimmed. */
export const parseBulkLines = (text: string): string[] => (
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
);

export const buildOptionsFromLines = (lines: string[]): QuestionOption[] => (
  lines.map((text) => ({ id: newOptionId(), text }))
);

/** Appends `incoming` to the options (or, for a matrix, the rows / columns) of a question. */
export const applyBulkInsert = (
  question: Question,
  incoming: QuestionOption[],
  target: OptionListTarget = 'options',
): Question => {
  if (incoming.length === 0) {
    return question;
  }
  if (question.type === 'matrix' && target === 'columns') {
    return { ...question, matrixColumns: [...(question.matrixColumns ?? []), ...incoming] };
  }
  return { ...question, options: [...(question.options ?? []), ...incoming] };
};

/** Replaces the order of the options (or matrix rows / columns) of a question. */
export const setOptionOrder = (
  question: Question,
  next: QuestionOption[],
  target: OptionListTarget = 'options',
): Question => (
  question.type === 'matrix' && target === 'columns'
    ? { ...question, matrixColumns: next }
    : { ...question, options: next }
);
