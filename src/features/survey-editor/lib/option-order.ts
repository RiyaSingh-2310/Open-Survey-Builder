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

/** One entry per non-empty line or tab-separated cell, trimmed (so a pasted spreadsheet row or column works). */
export const parseBulkLines = (text: string): string[] => (
  text
    .split(/\r?\n|\t/)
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

export interface BulkInsertTarget {
  id: BulkTargetId;
  /** Singular, lowercase: "option", "row", "column". */
  noun: string;
  /** Shown on the switch for questions with more than one list, e.g. "Rows". */
  label: string;
}


/** Dialog targets for a question: Rows + Columns for a matrix, a single list otherwise. */
export const getBulkInsertTargets = (isMatrix: boolean, isRanking = false): BulkInsertTarget[] => (
  isMatrix
    ? [
        { id: 'rows', noun: 'row', label: 'Rows' },
        { id: 'columns', noun: 'column', label: 'Columns' },
        { id: 'grid', noun: 'table', label: 'Paste table' },
      ]
    : [{ id: 'options', noun: isRanking ? 'item' : 'option', label: isRanking ? 'Items' : 'Options' }]
);

// ── Duplicates, validation and bulk plans ───────────────────────────────────

const labelKey = (text: string): string => text.trim().replace(/\s+/g, ' ').toLocaleLowerCase();

/** Ids of items that are blank or share their label with another item of the same list. */
export const findInvalidOptionIds = (options: QuestionOption[]): { blank: Set<string>; duplicate: Set<string> } => {
  const blank = new Set<string>();
  const duplicate = new Set<string>();
  const seen = new Map<string, string>();
  options.forEach((option) => {
    const key = labelKey(option.text ?? '');
    if (!key) {
      blank.add(option.id);
      return;
    }
    const first = seen.get(key);
    if (first) {
      duplicate.add(first);
      duplicate.add(option.id);
    } else {
      seen.set(key, option.id);
    }
  });
  return { blank, duplicate };
};

/** Inserts a copy (new id, same settings, "(copy)" label) right after the item. */
export const duplicateOption = (options: QuestionOption[], id: string): QuestionOption[] => {
  const index = options.findIndex((option) => option.id === id);
  if (index < 0) {
    return options;
  }
  const source = options[index];
  const existing = new Set(options.map((option) => labelKey(option.text ?? '')));
  let label = `${source.text} (copy)`;
  for (let n = 2; existing.has(labelKey(label)); n += 1) {
    label = `${source.text} (copy ${n})`;
  }
  const copy: QuestionOption = { ...source, id: newOptionId(), text: label };
  return [...options.slice(0, index + 1), copy, ...options.slice(index + 1)];
};

export type BulkMode = 'append' | 'replace';
/** `grid` = a pasted table: first line = column headers, first cell of the other lines = row labels. */
export type BulkTargetId = OptionListTarget | 'grid';

export interface BulkPlan {
  question: Question;
  added: number;
  removed: number;
  /** Entries ignored because the same label already exists (or appeared earlier in the pasted text). */
  duplicatesSkipped: number;
}

interface ListPlan {
  list: QuestionOption[];
  added: number;
  removed: number;
  duplicatesSkipped: number;
}

const planList = (existing: QuestionOption[], entries: string[], mode: BulkMode): ListPlan => {
  const seen = new Set<string>(mode === 'append' ? existing.map((option) => labelKey(option.text ?? '')) : []);
  const accepted: string[] = [];
  let duplicatesSkipped = 0;
  entries.forEach((entry) => {
    const key = labelKey(entry);
    if (!key) {
      return;
    }
    if (seen.has(key)) {
      duplicatesSkipped += 1;
      return;
    }
    seen.add(key);
    accepted.push(entry.trim());
  });

  if (mode === 'append') {
    return {
      list: [...existing, ...buildOptionsFromLines(accepted)],
      added: accepted.length,
      removed: 0,
      duplicatesSkipped,
    };
  }

  // Replace: keep id, settings and media of items whose label is unchanged, so answers / logic that point at them survive.
  const pool = [...existing];
  const list = accepted.map((text) => {
    const matchIndex = pool.findIndex((option) => labelKey(option.text ?? '') === labelKey(text));
    if (matchIndex >= 0) {
      const [match] = pool.splice(matchIndex, 1);
      return { ...match, text };
    }
    return { id: newOptionId(), text };
  });
  return { list, added: list.filter((item) => !existing.some((old) => old.id === item.id)).length, removed: pool.length, duplicatesSkipped };
};

/** Splits a pasted table into its column headers and row labels. */
export const parseGrid = (text: string): { columns: string[]; rows: string[] } => {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines.length === 0) {
    return { columns: [], rows: [] };
  }
  const header = lines[0].split('\t').map((cell) => cell.trim());
  // A spreadsheet copy usually starts with an empty corner cell above the row labels.
  const columns = (header.length > 1 && header[0] === '' ? header.slice(1) : header).filter(Boolean);
  const rows = lines.slice(1).map((line) => line.split('\t')[0].trim()).filter(Boolean);
  return { columns, rows };
};

/**
 * Applies pasted / typed text to a question and reports what would change. Used for the live summary in the
 * dialog and for the real update, so the two can never disagree.
 */
export const planBulkText = (
  question: Question,
  text: string,
  target: BulkTargetId,
  mode: BulkMode = 'append',
): BulkPlan => {
  if (target === 'grid' && question.type === 'matrix') {
    const { columns, rows } = parseGrid(text);
    const rowPlan = planList(question.options ?? [], rows, mode);
    const columnPlan = planList(question.matrixColumns ?? [], columns, mode);
    return {
      question: { ...question, options: rowPlan.list, matrixColumns: columnPlan.list },
      added: rowPlan.added + columnPlan.added,
      removed: rowPlan.removed + columnPlan.removed,
      duplicatesSkipped: rowPlan.duplicatesSkipped + columnPlan.duplicatesSkipped,
    };
  }

  const entries = parseBulkLines(text);
  if (question.type === 'matrix' && target === 'columns') {
    const plan = planList(question.matrixColumns ?? [], entries, mode);
    return { question: { ...question, matrixColumns: plan.list }, added: plan.added, removed: plan.removed, duplicatesSkipped: plan.duplicatesSkipped };
  }
  const plan = planList(question.options ?? [], entries, mode);
  return { question: { ...question, options: plan.list }, added: plan.added, removed: plan.removed, duplicatesSkipped: plan.duplicatesSkipped };
};
