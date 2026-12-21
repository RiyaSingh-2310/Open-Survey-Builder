import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import QuestionConditionalLogic from '../src/features/survey-editor/components/QuestionConditionalLogic';
import { NpsQuestionRenderer } from '../src/features/survey-response/components/NpsQuestionRenderer';
import { QuestionRenderer } from '../src/features/survey-response/components/QuestionRenderer';
import { SurveyResultPage } from '../src/features/survey-response/components/SurveyResultPage';
import { createQuestionFromBlock, getQuestionBlockLabel } from '../src/features/survey-editor/lib/editor-blocks';
import type { Question } from '../src/types/survey';
import { choice, cond, jumpPage, pageBreak, rule, terminate, text } from './phase2-helpers';

describe('Phase 2 – NPS block', () => {
  it('creates a dedicated NPS question (not a linear scale)', () => {
    const question = createQuestionFromBlock('nps');
    expect(question.type).toBe('nps');
    expect(question.options).toHaveLength(11);
    expect(getQuestionBlockLabel(question)).toMatch(/NPS/);
  });

  it('renders eleven 0–10 choices, scale labels, and the follow-up for the matching category', () => {
    const question = { ...createQuestionFromBlock('nps'), npsFollowUp: { enabled: true, required: true, detractorPrompt: 'What went wrong?' } } as Question;
    const html = renderToStaticMarkup(
      <NpsQuestionRenderer question={question} value="4" followUpValue="" onChange={() => {}} onFollowUpChange={() => {}} />,
    );
    expect((html.match(/out of 10/g) || []).length).toBe(11);
    expect(html).toContain('Not at all likely');
    expect(html).toContain('Extremely likely');
    expect(html).toContain('What went wrong?');
  });

  it('hides the follow-up until a score is chosen and when disabled', () => {
    const question = { ...createQuestionFromBlock('nps'), npsFollowUp: { enabled: true } } as Question;
    expect(renderToStaticMarkup(
      <NpsQuestionRenderer question={question} value="" followUpValue="" onChange={() => {}} onFollowUpChange={() => {}} />,
    )).not.toContain('nps-follow-up');
    const disabled = createQuestionFromBlock('nps');
    expect(renderToStaticMarkup(
      <NpsQuestionRenderer question={disabled} value="9" followUpValue="" onChange={() => {}} onFollowUpChange={() => {}} />,
    )).not.toContain('nps-follow-up');
  });

  it('is rendered by the generic question renderer', () => {
    const html = renderToStaticMarkup(
      <QuestionRenderer question={createQuestionFromBlock('nps')} answers={{}} onAnswerChange={() => {}} />,
    );
    expect(html).toContain('nps-question');
  });
});

describe('Phase 2 – termination screen', () => {
  it('shows the configured title and message without any way to continue', () => {
    const html = renderToStaticMarkup(
      <SurveyResultPage outcome="terminated" locale="en" title="Not eligible" message="You must be 18 or older." />,
    );
    expect(html).toContain('Not eligible');
    expect(html).toContain('You must be 18 or older.');
    expect(html).toContain('survey-result-terminated');
    expect(html).not.toContain('<button');
  });

  it('offers a restart only in preview mode', () => {
    const html = renderToStaticMarkup(
      <SurveyResultPage outcome="terminated" locale="en" title="T" message="M" onRestartPreview={() => {}} />,
    );
    expect(html).toContain('restart-preview');
  });
});

describe('Phase 2 – logic editor panel', () => {
  const render = (question: Question, questions: Question[]) => renderToStaticMarkup(
    <QuestionConditionalLogic question={question} questions={questions} onQuestionChange={() => {}} />,
  );

  it('offers condition groups, and shows terminate settings', () => {
    const q = choice('consent', ['yes', 'no'], {
      logic: rule([cond('consent', 'is', 'no')], [terminate('Thanks', 'Bye')]),
    });
    const html = render(q, [q]);
    expect(html).toContain('Add condition group');
    expect(html).toContain('terminate-settings');
    expect(html).toContain('Termination title');
  });

  it('renders configured groups', () => {
    const q = choice('x', ['a', 'b'], {
      logic: rule([cond('x', 'is', 'a')], [terminate()], 'all', [
        { id: 'g1', match: 'any', conditions: [cond('x', 'is', 'b')] },
      ]),
    });
    expect(render(q, [q])).toContain('condition-group');
  });

  it('shows validation errors for backward skips and the trigger-page hint', () => {
    const q1 = text('q1', { logic: rule([], [jumpPage(1)]) });
    const questions = [q1, pageBreak('pb'), text('q2')];
    const html = render(q1, questions);
    expect(html).toContain('logic-issues');
    expect(html).toContain('only move forward');
    expect(html).toContain('logic-trigger-hint');
  });

  it('shows the "Skip to page" selector with later pages only enabled', () => {
    const q1 = text('q1', { logic: rule([], [jumpPage(2)]) });
    const html = render(q1, [q1, pageBreak('pb'), text('q2')]);
    expect(html).toContain('aria-label="Skip to page"');
  });
});
