import { describe, expect, it } from 'vitest';
import {
  applyOptionRandomization,
  applyQuestionOrderRandomization,
  applyRandomization,
  createSeededRandom,
  shuffleWithFixed,
} from '../src/features/survey-response/lib/randomization';
import { buildSurveyPages } from '../src/features/survey-response/lib/survey-flow';
import type { Question } from '../src/types/survey';
import { choice, pageBreak, text } from './phase2-helpers';

const ids = (questions: Question[]) => questions.map((question) => question.id);

describe('Phase 2 – randomization', () => {
  it('seeded random is deterministic per seed and differs between seeds', () => {
    const a = createSeededRandom('abc');
    const b = createSeededRandom('abc');
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(createSeededRandom('abc')()).not.toBe(createSeededRandom('abd')());
  });

  it('shuffleWithFixed keeps fixed positions and all items', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'other'];
    for (let seed = 0; seed < 25; seed += 1) {
      const result = shuffleWithFixed(items, (item) => item === 'other' || item === 'a', createSeededRandom(String(seed)));
      expect(result[0]).toBe('a');
      expect(result[5]).toBe('other');
      expect([...result].sort()).toEqual([...items].sort());
    }
  });

  it('randomizes options, preserves ids, honours "keep position" and is stable per seed', () => {
    const question = choice('q', ['a', 'b', 'c', 'd', 'e', 'f'], { randomizeOptions: true });
    question.options[5] = { ...question.options[5], fixed: true };
    const first = applyOptionRandomization(question, 'resp-1');
    const again = applyOptionRandomization(question, 'resp-1');
    expect(first.options.map((option) => option.id)).toEqual(again.options.map((option) => option.id));
    expect(first.options[5].id).toBe('f');
    expect([...first.options.map((option) => option.id)].sort()).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
    first.options.forEach((option) => expect(option.text).toBe(option.id));

    const orders = new Set(
      Array.from({ length: 30 }, (_, i) => applyOptionRandomization(question, `resp-${i}`).options.map((o) => o.id).join('')),
    );
    expect(orders.size).toBeGreaterThan(5);
  });

  it('does nothing when randomizeOptions is off', () => {
    const question = choice('q', ['a', 'b', 'c']);
    expect(applyOptionRandomization(question, 'x')).toBe(question);
  });

  it('shuffles grouped questions within a page, keeping headings and ungrouped questions in place', () => {
    const questions: Question[] = [
      { ...text('h1'), type: 'content', blockType: 'heading' } as Question,
      text('g1', { randomizationGroup: 'A' }),
      text('fixed'),
      text('g2', { randomizationGroup: 'A' }),
      text('g3', { randomizationGroup: 'A' }),
      pageBreak('pb'),
      text('other1', { randomizationGroup: 'A' }),
      text('other2', { randomizationGroup: 'A' }),
    ];
    const seen = new Set<string>();
    for (let i = 0; i < 20; i += 1) {
      const result = applyQuestionOrderRandomization(questions, `seed-${i}`);
      expect(result[0].id).toBe('h1');
      expect(result[2].id).toBe('fixed');
      expect(result[5].id).toBe('pb');
      expect([result[1].id, result[3].id, result[4].id].sort()).toEqual(['g1', 'g2', 'g3']);
      expect([result[6].id, result[7].id].sort()).toEqual(['other1', 'other2']);
      seen.add([result[1].id, result[3].id, result[4].id].join(','));
      // page structure is unchanged
      expect(buildSurveyPages(result).map((page) => page.questionIds.length)).toEqual([5, 2]);
    }
    expect(seen.size).toBeGreaterThan(2);
    expect(ids(applyQuestionOrderRandomization(questions, 'same'))).toEqual(ids(applyQuestionOrderRandomization(questions, 'same')));
  });

  it('applyRandomization without seed returns the original order', () => {
    const questions = [text('a', { randomizationGroup: 'A' }), text('b', { randomizationGroup: 'A' })];
    expect(applyRandomization(questions, null)).toBe(questions);
  });
});
