import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { QuestionItem } from '../src/features/survey-response/components/QuestionItem';
import type { Question } from '../src/types/survey';

const question = (extra: Partial<Question> = {}): Question => ({
  id: 'q1',
  type: 'text',
  inputType: 'text',
  text: 'Your name',
  isRequired: false,
  options: [],
  ...extra,
} as Question);

const render = (q: Question, answers: Record<string, string> = {}) => renderToStaticMarkup(
  <QuestionItem question={q} index={1} answers={answers} onAnswerChange={() => undefined} />,
);

describe('required indicator', () => {
  it('shows a red asterisk (not a dot) only while the question is required', () => {
    const required = render(question({ isRequired: true }));
    expect(required).toContain('data-testid="required-indicator"');
    expect(required).toMatch(/text-red-500[^>]*>\*</);
    expect(required).toContain('(required)');
    expect(required).not.toContain('bg-rose-500');
    expect(render(question({ isRequired: false }))).not.toContain('required-indicator');
  });
});

describe('character counter', () => {
  it('shows length and maximum, and the minimum until it is reached', () => {
    const limited = question({ minLength: 3, maxLength: 10 });
    const html = render(limited, { q1: 'ab' });
    expect(html).toContain('data-testid="character-counter"');
    expect(html).toContain('2 / 10');
    expect(html).toContain('at least 3 characters');
    expect(html).toContain('maxLength="10"');
    expect(render(limited, { q1: 'abcd' })).not.toContain('at least 3');
  });

  it('is absent when no limit is set', () => {
    expect(render(question())).not.toContain('character-counter');
  });
});
