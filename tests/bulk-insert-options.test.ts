import { describe, expect, it } from 'vitest';

import type { Question, QuestionOption } from '@/types/survey';

/**
 * Mirrors Editor.handleBulkInsert append semantics used after pinning a question id.
 */
const appendBulkOptions = (
  question: Question,
  incoming: QuestionOption[],
): Question => ({
  ...question,
  options: [...(question.options ?? []), ...incoming],
});

const parseBulkLines = (text: string): string[] =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

describe('bulk insert options', () => {
  it('trims lines and ignores empties', () => {
    expect(parseBulkLines('  A  \n\nB\n  \nC  ')).toEqual(['A', 'B', 'C']);
  });

  it('appends to existing options without replacing them', () => {
    const question = {
      id: 'q1',
      type: 'multipleChoice',
      text: 'Pick one',
      options: [
        { id: 'o1', text: 'Existing' },
      ],
      isRequired: false,
    } as Question;

    const inserted: QuestionOption[] = [
      { id: 'n1', text: 'Option A' },
      { id: 'n2', text: 'Option B' },
      { id: 'n3', text: 'Option C' },
      { id: 'n4', text: 'Option D' },
    ];

    const updated = appendBulkOptions(question, inserted);
    expect(updated.options).toHaveLength(5);
    expect(updated.options[0].text).toBe('Existing');
    expect(updated.options.slice(1).map((o) => o.text)).toEqual([
      'Option A',
      'Option B',
      'Option C',
      'Option D',
    ]);
  });

  it('works when options was previously undefined', () => {
    const question = {
      id: 'q1',
      type: 'checkboxes',
      text: 'Pick many',
      isRequired: false,
    } as Question;

    const updated = appendBulkOptions(question, [{ id: 'n1', text: 'Only' }]);
    expect(updated.options).toEqual([{ id: 'n1', text: 'Only' }]);
  });
});
