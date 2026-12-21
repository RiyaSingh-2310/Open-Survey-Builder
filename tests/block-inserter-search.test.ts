import { describe, expect, it } from 'vitest';

import { EDITOR_BLOCKS, searchEditorBlocks } from '@/features/survey-editor/lib/editor-blocks';

const GROUPS = ['Input', 'Choice', 'Rating & Ranking', 'Advanced', 'Structure', 'Media'] as const;
const flat = (query: string) => searchEditorBlocks(query, [...GROUPS]).flatMap((entry) => entry.items.map((item) => item.id));

describe('block inserter search', () => {
  it('lists every block when the query is empty', () => {
    expect(flat('')).toHaveLength(EDITOR_BLOCKS.length);
  });

  it('puts the block whose own label matches first (regression: "Multiple choice" selected "Single choice")', () => {
    expect(flat('Multiple choice')[0]).toBe('checkboxes');
    expect(flat('Single choice')[0]).toBe('multipleChoice');
    expect(flat('Dropdown')[0]).toBe('dropdown');
    expect(flat('NPS')[0]).toBe('nps');
  });

  it('every block is reachable as the first result of its own label', () => {
    for (const block of EDITOR_BLOCKS) {
      expect(flat(block.label)[0], block.label).toBe(block.id);
    }
  });

  it('still finds blocks by keyword and returns nothing for gibberish', () => {
    expect(flat('radio')).toContain('multipleChoice');
    expect(flat('zzzzqqq')).toEqual([]);
  });
});
