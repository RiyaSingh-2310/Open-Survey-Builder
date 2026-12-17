import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MultipleChoiceRenderer } from '../src/features/survey-response/components/MultipleChoiceRenderer';
import { CheckboxesRenderer } from '../src/features/survey-response/components/CheckboxesRenderer';
import { LikertScaleRenderer } from '../src/features/survey-response/components/LikertScaleRenderer';
import type { Question } from '../src/types/survey';

describe('choice renderers', () => {
  it('exposes full-card radio hit targets for multiple choice', () => {
    const question: Question = {
      id: 'q1',
      type: 'multipleChoice',
      text: 'Pick one',
      isRequired: false,
      options: [
        { id: 'opt-1', text: 'First' },
        { id: 'opt-2', text: 'Second' },
      ],
    };

    const html = renderToStaticMarkup(
      <MultipleChoiceRenderer question={question} value="" onChange={() => {}} />,
    );

    expect(html).toContain('aria-label="First"');
    expect(html).toContain('absolute inset-0');
    expect(html).toContain('pointer-events-none');
    expect(html).toContain('First');
  });

  it('normalizes string checkbox options to visible labels X/Y/Z', () => {
    const question = {
      id: 'q2',
      type: 'checkboxes' as const,
      text: 'Pick many',
      isRequired: false,
      options: ['X', 'Y', 'Z'] as unknown as Question['options'],
    };

    const html = renderToStaticMarkup(
      <CheckboxesRenderer
        question={question}
        selectedValues={[]}
        onChange={() => {}}
      />,
    );

    expect(html).toContain('>X<');
    expect(html).toContain('>Y<');
    expect(html).toContain('>Z<');
    expect(html).toContain('aria-label="X"');
    expect(html).toContain('absolute inset-0');
  });

  it('renders default likert controls when options are empty', () => {
    const question: Question = {
      id: 'q3',
      type: 'likert5',
      text: 'Agree?',
      isRequired: false,
      options: [],
    };

    const html = renderToStaticMarkup(
      <LikertScaleRenderer question={question} value="" onChange={() => {}} />,
    );

    expect(html).toContain('Strongly disagree');
    expect(html).toContain('Neutral');
    expect(html).toContain('Strongly agree');
    expect(html).toContain('aria-label="Neutral"');
  });
});
