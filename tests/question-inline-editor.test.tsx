import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import QuestionInlineEditor from '@/features/survey-editor/components/QuestionInlineEditor';
import type { Question } from '@/types/survey';

describe('question inline editor', () => {
  it('renders content blocks as editable textareas in the canvas', () => {
    const question: Question = {
      id: 'content-title',
      type: 'content',
      blockType: 'title',
      contentKind: 'title',
      text: 'Quarterly NPS',
      description: '',
      isRequired: false,
      options: [],
    };

    const html = renderToStaticMarkup(
      <QuestionInlineEditor
        question={question}
        isActive
        onActivate={() => {}}
        onQuestionChange={() => {}}
      />,
    );

    expect(html).toContain('<textarea');
    expect(html).toContain('Quarterly NPS');
    expect(html).toContain('Page title');
  });

  it('preserves the card shell even when the block is active', () => {
    const question: Question = {
      id: 'question-card',
      type: 'multipleChoice',
      blockType: 'multipleChoice',
      text: 'How satisfied are you?',
      description: 'Choose one option',
      isRequired: false,
      options: [
        { id: 'a', text: 'Very satisfied' },
        { id: 'b', text: 'Neutral' },
      ],
    };

    const html = renderToStaticMarkup(
      <QuestionInlineEditor
        question={question}
        isActive
        onActivate={() => {}}
        onQuestionChange={() => {}}
      />,
    );

    expect(html).toContain('rounded-[32px]');
    expect(html).toContain('border-border/70');
    expect(html).not.toContain('bg-primary/[0.04]');
    expect(html).not.toContain('ring-primary/20');
  });

  it('keeps inline editing controls for media blocks', () => {
    const question: Question = {
      id: 'content-image',
      type: 'content',
      blockType: 'image',
      contentKind: 'image',
      text: 'Hero image',
      description: '',
      isRequired: false,
      options: [],
    };

    const html = renderToStaticMarkup(
      <QuestionInlineEditor
        question={question}
        isActive
        onActivate={() => {}}
        onQuestionChange={() => {}}
      />,
    );

    expect(html).toContain('Hero image');
    expect(html).toContain('Upload image');
    expect(html).toContain('<textarea');
  });

  it('renders editable choice options for dropdown blocks on the canvas', () => {
    const question: Question = {
      id: 'choice-dropdown',
      type: 'multipleChoice',
      blockType: 'dropdown',
      text: 'Department',
      description: '',
      isRequired: false,
      options: [
        { id: 'design', text: 'Design' },
        { id: 'engineering', text: 'Engineering' },
      ],
    };

    const html = renderToStaticMarkup(
      <QuestionInlineEditor
        question={question}
        isActive={false}
        onQuestionChange={() => {}}
      />,
    );

    expect(html).toContain('Dropdown options');
    expect(html).toContain('Add option');
    expect(html).toContain('value="Design"');
    expect(html).toContain('value="Engineering"');
  });

  it('renders a non-interactive respondent answer sketch for text blocks', () => {
    const question: Question = {
      id: 'text-short',
      type: 'text',
      blockType: 'shortText',
      inputType: 'text',
      text: 'Your name',
      description: '',
      isRequired: false,
      options: [],
      placeholder: 'Type your answer here…',
    };

    const html = renderToStaticMarkup(
      <QuestionInlineEditor
        question={question}
        isActive
        onQuestionChange={() => {}}
      />,
    );

    // The "Respondent answer field" caption was removed from the editor; the placeholder sketch remains.
    expect(html).not.toContain('Respondent answer field');
    expect(html).toContain('Type your answer here…');
    expect(html).not.toContain('disabled=""');
  });

  it('sketches a ten-point linear scale as 1-10, matching what respondents answer', () => {
    const question: Question = {
      id: 'scale-q',
      type: 'likert10',
      blockType: 'linearScale',
      text: 'Effort',
      isRequired: false,
      options: Array.from({ length: 10 }, (_, i) => ({ id: `o${i}`, text: String(i + 1) })),
    };

    const html = renderToStaticMarkup(
      <QuestionInlineEditor
        question={question}
        isActive
        onActivate={() => {}}
        onQuestionChange={() => {}}
      />,
    );

    expect(html).toMatch(/>10<\/div>/);
    expect(html).not.toMatch(/>0<\/div>/);
  });
});
