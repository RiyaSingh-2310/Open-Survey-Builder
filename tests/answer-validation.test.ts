import { describe, expect, it } from 'vitest';
import { validateRequiredAnswer } from '../src/lib/answer-values';
import { resolveQuestionVisibility } from '../src/features/survey-response/lib/question-visibility';
import type { Question } from '../src/types/survey';

const textQuestion = (overrides: Partial<Question>): Question => ({
  id: 'q',
  type: 'text',
  text: 'Question',
  isRequired: false,
  options: [],
  inputType: 'text',
  ...overrides,
});

describe('text and number validation limits', () => {
  it('enforces min and max characters', () => {
    const q = textQuestion({ minLength: 2, maxLength: 5 });
    expect(validateRequiredAnswer(q, 'a')).toBe('Enter at least 2 characters.');
    expect(validateRequiredAnswer(q, 'abcdef')).toBe('Enter no more than 5 characters.');
    expect(validateRequiredAnswer(q, 'abc')).toBeNull();
    expect(validateRequiredAnswer(q, '')).toBeNull();
  });

  it('enforces min and max numeric values, treating 0 as a real limit', () => {
    const q = textQuestion({ inputType: 'number', minValue: 0, maxValue: 50 });
    expect(validateRequiredAnswer(q, '-1')).toBe('Enter a number between 0 and 50.');
    expect(validateRequiredAnswer(q, '51')).toBe('Enter a number between 0 and 50.');
    expect(validateRequiredAnswer(q, '0')).toBeNull();
    expect(validateRequiredAnswer(q, '50')).toBeNull();
    expect(validateRequiredAnswer(q, 'abc')).toBe('Enter a valid number.');
  });

  it('validates email, phone and URL formats', () => {
    expect(validateRequiredAnswer(textQuestion({ inputType: 'email' }), 'not-an-email')).toBe('Please enter a valid email address.');
    expect(validateRequiredAnswer(textQuestion({ inputType: 'email' }), 'a@b.co')).toBeNull();
    expect(validateRequiredAnswer(textQuestion({ inputType: 'tel' }), 'abc')).toMatch(/valid phone/);
    expect(validateRequiredAnswer(textQuestion({ inputType: 'tel' }), '+1 (555) 010-9999')).toBeNull();
    expect(validateRequiredAnswer(textQuestion({ inputType: 'url' }), 'example')).toMatch(/valid URL/);
    expect(validateRequiredAnswer(textQuestion({ inputType: 'url' }), 'https://example.com')).toBeNull();
  });

  it('still reports required before format checks', () => {
    const q = textQuestion({ inputType: 'email', isRequired: true });
    expect(validateRequiredAnswer(q, '')).toBe('This field is required.');
  });
});

describe('numeric conditional logic', () => {
  const questions: Question[] = [
    textQuestion({ id: 'years', inputType: 'number' }),
    textQuestion({
      id: 'advanced',
      logic: {
        enabled: true,
        match: 'all',
        conditions: [{ id: 'c', questionId: 'years', operator: 'greaterThan', values: ['5'] }],
        actions: [],
      },
    }),
    textQuestion({ id: 'gate', logic: undefined }),
  ];
  // The rule lives on the source question so it can reveal the target.
  questions[0] = {
    ...questions[0],
    logic: {
      enabled: true,
      match: 'all',
      conditions: [{ id: 'c', questionId: 'years', operator: 'greaterThan', values: ['5'] }],
      actions: [{ id: 'a', type: 'show_block', targetId: 'advanced' }],
    },
  };
  questions[1] = { ...questions[1], logic: undefined };

  it('shows the target only when the number is greater than the threshold', () => {
    expect(resolveQuestionVisibility(questions, {}).get('advanced')).toBe(false);
    expect(resolveQuestionVisibility(questions, { years: '5' }).get('advanced')).toBe(false);
    expect(resolveQuestionVisibility(questions, { years: '6' }).get('advanced')).toBe(true);
    expect(resolveQuestionVisibility(questions, { years: '12.5' }).get('advanced')).toBe(true);
    expect(resolveQuestionVisibility(questions, { years: 'abc' }).get('advanced')).toBe(false);
  });
});
