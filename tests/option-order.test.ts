import { describe, expect, it } from 'vitest';

import {
  applyBulkInsert,
  buildOptionsFromLines,
  parseBulkLines,
  reorderOptions,
  setOptionOrder,
  shuffleOptions,
} from '../src/features/survey-editor/lib/option-order';
import type { Question, QuestionOption } from '../src/types/survey';

const opts = (...texts: string[]): QuestionOption[] => texts.map((text, index) => ({ id: `o${index + 1}`, text }));

const matrix = (): Question => ({
  id: 'm1',
  type: 'matrix',
  text: 'Rate',
  isRequired: false,
  options: opts('Row A', 'Row B'),
  matrixColumns: [{ id: 'c1', text: 'Poor' }, { id: 'c2', text: 'Great' }],
});

describe('reorderOptions', () => {
  it('moves an item to the position of the target and keeps ids and text', () => {
    const result = reorderOptions(opts('A', 'B', 'C', 'D'), 'o1', 'o3');
    expect(result.map((o) => o.text)).toEqual(['B', 'C', 'A', 'D']);
    expect(result.map((o) => o.id)).toEqual(['o2', 'o3', 'o1', 'o4']);
  });

  it('returns the same array for a no-op or unknown ids', () => {
    const list = opts('A', 'B');
    expect(reorderOptions(list, 'o1', 'o1')).toBe(list);
    expect(reorderOptions(list, 'zzz', 'o1')).toBe(list);
  });
});

describe('shuffleOptions', () => {
  it('keeps every option exactly once and always changes the order', () => {
    const list = opts('A', 'B', 'C', 'D', 'E');
    for (let run = 0; run < 50; run += 1) {
      const shuffled = shuffleOptions(list);
      expect([...shuffled].sort((a, b) => a.id.localeCompare(b.id))).toEqual(list);
      expect(shuffled.map((o) => o.id)).not.toEqual(list.map((o) => o.id));
    }
  });

  it('still changes the order with a degenerate random source and for two items', () => {
    expect(shuffleOptions(opts('A', 'B', 'C'), () => 0.999).map((o) => o.id)).not.toEqual(['o1', 'o2', 'o3']);
    expect(shuffleOptions(opts('A', 'B')).map((o) => o.id)).toEqual(['o2', 'o1']);
  });

  it('leaves empty and single-item lists alone and does not mutate the input', () => {
    const one = opts('A');
    expect(shuffleOptions(one)).toBe(one);
    expect(shuffleOptions([])).toEqual([]);
    const list = opts('A', 'B', 'C');
    const copy = [...list];
    shuffleOptions(list);
    expect(list).toEqual(copy);
  });
});

describe('bulk insert helpers', () => {
  it('parses one entry per non-empty line (LF and CRLF)', () => {
    expect(parseBulkLines('  A \r\n\r\nB\n   \nC')).toEqual(['A', 'B', 'C']);
  });

  it('builds options with unique ids', () => {
    const built = buildOptionsFromLines(['A', 'B', 'C']);
    expect(built.map((o) => o.text)).toEqual(['A', 'B', 'C']);
    expect(new Set(built.map((o) => o.id)).size).toBe(3);
  });

  it('appends to the options of a normal question', () => {
    const question = { id: 'q', type: 'multipleChoice', text: '', isRequired: false, options: opts('A') } as Question;
    const updated = applyBulkInsert(question, opts('X', 'Y'));
    expect(updated.options.map((o) => o.text)).toEqual(['A', 'X', 'Y']);
  });

  it('appends matrix rows to options and matrix columns to matrixColumns', () => {
    const rows = applyBulkInsert(matrix(), [{ id: 'r9', text: 'Row C' }], 'rows');
    expect(rows.options.map((o) => o.text)).toEqual(['Row A', 'Row B', 'Row C']);
    expect(rows.matrixColumns).toHaveLength(2);

    const columns = applyBulkInsert(matrix(), [{ id: 'c9', text: 'OK' }], 'columns');
    expect(columns.matrixColumns?.map((o) => o.text)).toEqual(['Poor', 'Great', 'OK']);
    expect(columns.options).toHaveLength(2);
  });

  it('creates matrixColumns when a matrix has none yet', () => {
    const question = { ...matrix(), matrixColumns: undefined };
    expect(applyBulkInsert(question, [{ id: 'c1', text: 'A' }], 'columns').matrixColumns).toEqual([{ id: 'c1', text: 'A' }]);
  });

  it('does nothing for an empty insert', () => {
    const question = matrix();
    expect(applyBulkInsert(question, [], 'rows')).toBe(question);
  });
});

describe('setOptionOrder', () => {
  it('writes matrix columns separately from rows', () => {
    const question = matrix();
    const reversed = [...(question.matrixColumns ?? [])].reverse();
    const updated = setOptionOrder(question, reversed, 'columns');
    expect(updated.matrixColumns?.map((c) => c.id)).toEqual(['c2', 'c1']);
    expect(updated.options.map((o) => o.id)).toEqual(['o1', 'o2']);
    expect(setOptionOrder(question, [...question.options].reverse(), 'rows').options.map((o) => o.id)).toEqual(['o2', 'o1']);
  });
});
