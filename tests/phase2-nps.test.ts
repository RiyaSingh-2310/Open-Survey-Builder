import { describe, expect, it } from 'vitest';
import {
  buildNpsOptions,
  getNpsCategory,
  npsFollowUpKey,
  parseNpsScore,
  summarizeNps,
} from '../src/lib/nps';

describe('Phase 2 – NPS', () => {
  it('has 0–10 options whose id equals the score', () => {
    const options = buildNpsOptions();
    expect(options).toHaveLength(11);
    expect(options[0]).toEqual({ id: '0', text: '0' });
    expect(options[10]).toEqual({ id: '10', text: '10' });
  });

  it('categorizes: 9–10 promoters, 7–8 passives, 0–6 detractors', () => {
    expect([0, 3, 6].map(getNpsCategory)).toEqual(['detractor', 'detractor', 'detractor']);
    expect([7, 8].map(getNpsCategory)).toEqual(['passive', 'passive']);
    expect([9, 10].map(getNpsCategory)).toEqual(['promoter', 'promoter']);
  });

  it('parses stored scores strictly', () => {
    expect(parseNpsScore('7')).toBe(7);
    expect(parseNpsScore(10)).toBe(10);
    expect(parseNpsScore('0')).toBe(0);
    expect(parseNpsScore('11')).toBeNull();
    expect(parseNpsScore('-1')).toBeNull();
    expect(parseNpsScore('abc')).toBeNull();
    expect(parseNpsScore(undefined)).toBeNull();
  });

  it('computes NPS = %promoters − %detractors', () => {
    const summary = summarizeNps([10, 9, 9, 8, 7, 6, 3, 0, 10, 9]);
    expect(summary.total).toBe(10);
    expect(summary.promoters).toBe(5);
    expect(summary.passives).toBe(2);
    expect(summary.detractors).toBe(3);
    expect(summary.score).toBe(20);
    expect(summary.distribution[9]).toBe(3);
    expect(summarizeNps([]).score).toBeNull();
    expect(summarizeNps([null, undefined, 4]).total).toBe(1);
  });

  it('builds the follow-up answer key', () => {
    expect(npsFollowUpKey('q1')).toBe('q1::followup');
  });
});
