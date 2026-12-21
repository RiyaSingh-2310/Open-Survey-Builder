import { describe, expect, it } from 'vitest';
import { resolveQuestionVisibility, isCompletionDisabledForAnswers } from '../src/features/survey-response/lib/question-visibility';
import type { Question } from '../src/types/survey';
import { choice, cond, number, rule, text } from './phase2-helpers';

const visibleWhen = (
  conditions: ReturnType<typeof cond>[],
  answers: Record<string, unknown>,
  match: 'all' | 'any' = 'all',
  extra: Question[] = [],
) => {
  const questions: Question[] = [
    choice('src', ['a', 'b', 'c']),
    number('num'),
    ...extra,
    text('target', {
      logic: rule(conditions, [{ id: 'show', type: 'show_block', targetId: 'target' }], match),
    }),
  ];
  return resolveQuestionVisibility(questions, answers as never).get('target') === true;
};

describe('Phase 2 – operators', () => {
  it('is / is not', () => {
    expect(visibleWhen([cond('src', 'is', 'a')], { src: 'a' })).toBe(true);
    expect(visibleWhen([cond('src', 'is', 'a')], { src: 'b' })).toBe(false);
    expect(visibleWhen([cond('src', 'isNot', 'a')], { src: 'b' })).toBe(true);
    expect(visibleWhen([cond('src', 'isNot', 'a')], { src: 'a' })).toBe(false);
  });

  it('is any of / is none of (single and multi-select answers)', () => {
    expect(visibleWhen([cond('src', 'isAnyOf', 'a', 'b')], { src: 'b' })).toBe(true);
    expect(visibleWhen([cond('src', 'isAnyOf', 'a', 'b')], { src: 'c' })).toBe(false);
    expect(visibleWhen([cond('src', 'isNotAnyOf', 'a', 'b')], { src: 'c' })).toBe(true);
    expect(visibleWhen([cond('src', 'isNotAnyOf', 'a', 'b')], { src: 'a' })).toBe(false);
    expect(visibleWhen([cond('src', 'isAnyOf', 'a', 'b')], { src: ['c', 'b'] })).toBe(true);
    expect(visibleWhen([cond('src', 'isNotAnyOf', 'a', 'b')], { src: ['c', 'b'] })).toBe(false);
  });

  it('is empty / is not empty', () => {
    expect(visibleWhen([cond('src', 'isEmpty')], {})).toBe(true);
    expect(visibleWhen([cond('src', 'isEmpty')], { src: '' })).toBe(true);
    expect(visibleWhen([cond('src', 'isEmpty')], { src: 'a' })).toBe(false);
    expect(visibleWhen([cond('src', 'isNotEmpty')], { src: 'a' })).toBe(true);
    expect(visibleWhen([cond('src', 'isNotEmpty')], {})).toBe(false);
  });

  it('numeric comparisons', () => {
    expect(visibleWhen([cond('num', 'greaterThan', '17')], { num: '18' })).toBe(true);
    expect(visibleWhen([cond('num', 'greaterThan', '18')], { num: '18' })).toBe(false);
    expect(visibleWhen([cond('num', 'greaterThanOrEqual', '18')], { num: '18' })).toBe(true);
    expect(visibleWhen([cond('num', 'lessThan', '18')], { num: '17' })).toBe(true);
    expect(visibleWhen([cond('num', 'lessThan', '18')], { num: '18' })).toBe(false);
    expect(visibleWhen([cond('num', 'lessThanOrEqual', '18')], { num: '18' })).toBe(true);
    expect(visibleWhen([cond('num', 'lessThan', '18')], {})).toBe(false);
    expect(visibleWhen([cond('num', 'greaterThan', '5')], { num: 'abc' })).toBe(false);
  });

  it('AND requires all conditions, OR requires any', () => {
    const both = [cond('src', 'is', 'a'), cond('num', 'greaterThan', '10')];
    expect(visibleWhen(both, { src: 'a', num: '11' }, 'all')).toBe(true);
    expect(visibleWhen(both, { src: 'a', num: '5' }, 'all')).toBe(false);
    expect(visibleWhen(both, { src: 'a', num: '5' }, 'any')).toBe(true);
    expect(visibleWhen(both, { src: 'b', num: '5' }, 'any')).toBe(false);
  });

  it('supports nested condition groups with their own AND / OR', () => {
    const questions: Question[] = [
      choice('src', ['a', 'b', 'c']),
      number('num'),
      text('target', {
        logic: rule(
          [cond('src', 'is', 'a')],
          [{ id: 'show', type: 'show_block', targetId: 'target' }],
          'all',
          [{ id: 'g1', match: 'any', conditions: [cond('num', 'lessThan', '5'), cond('num', 'greaterThan', '90')] }],
        ),
      }),
    ];
    const visible = (answers: Record<string, unknown>) =>
      resolveQuestionVisibility(questions, answers as never).get('target') === true;
    expect(visible({ src: 'a', num: '3' })).toBe(true);
    expect(visible({ src: 'a', num: '95' })).toBe(true);
    expect(visible({ src: 'a', num: '50' })).toBe(false);
    expect(visible({ src: 'b', num: '3' })).toBe(false);
  });

  it('hide_block hides a visible target and disable_completion is detected', () => {
    const questions: Question[] = [
      choice('consent', ['yes', 'no']),
      text('t', {
        logic: rule(
          [cond('consent', 'is', 'no')],
          [{ id: 'h', type: 'hide_block', targetId: 't' }, { id: 'd', type: 'disable_completion' }],
        ),
      }),
    ];
    expect(resolveQuestionVisibility(questions, { consent: 'no' }).get('t')).toBe(false);
    expect(resolveQuestionVisibility(questions, { consent: 'yes' }).get('t')).toBe(true);
    expect(isCompletionDisabledForAnswers(questions, { consent: 'no' })).toBe(true);
    expect(isCompletionDisabledForAnswers(questions, { consent: 'yes' })).toBe(false);
  });
});
