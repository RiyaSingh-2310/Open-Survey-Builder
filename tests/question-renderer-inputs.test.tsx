import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { QuestionRenderer } from '@/features/survey-response/components/QuestionRenderer';
import type { Question } from '@/types/survey';

describe('question renderer answer inputs', () => {
  it('renders an enabled short-text input for respondents', () => {
    const question: Question = {
      id: 'q-text',
      type: 'text',
      blockType: 'shortText',
      inputType: 'text',
      text: 'Name',
      isRequired: true,
      options: [],
      placeholder: 'Type your answer here...',
    };

    const html = renderToStaticMarkup(
      <QuestionRenderer
        question={question}
        answers={{}}
        onAnswerChange={() => {}}
      />,
    );

    expect(html).toContain('Type your answer here...');
    expect(html).toContain('<input');
    expect(html).not.toContain('disabled=""');
  });

  it('renders a textarea for long-text questions', () => {
    const question: Question = {
      id: 'q-long',
      type: 'text',
      blockType: 'longText',
      inputType: 'textarea',
      text: 'Feedback',
      isRequired: false,
      options: [],
    };

    const html = renderToStaticMarkup(
      <QuestionRenderer
        question={question}
        answers={{ 'q-long': 'Hello' }}
        onAnswerChange={() => {}}
      />,
    );

    expect(html).toContain('<textarea');
    expect(html).toContain('Hello');
  });

  it('shows an empty-options message for choice questions without options', () => {
    const question: Question = {
      id: 'q-empty',
      type: 'multipleChoice',
      blockType: 'multipleChoice',
      text: 'Pick one',
      isRequired: true,
      options: [],
    };

    const html = renderToStaticMarkup(
      <QuestionRenderer
        question={question}
        answers={{}}
        onAnswerChange={() => {}}
      />,
    );

    expect(html).toContain('No options have been configured');
  });
});
