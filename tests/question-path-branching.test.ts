import { describe, expect, it } from 'vitest';
import {
  computeQuestionPath,
  getQuestionProgress,
  resolveNextQuestion,
} from '../src/features/survey-response/lib/survey-flow';
import type { Question } from '../src/types/survey';
import { choice, cond, jumpPage, pageBreak, rule, text } from './phase2-helpers';

const languageSurvey = (): Question[] => [
  text('name'),
  text('email'),
  choice('lang', ['python', 'react', 'java'], {
    options: [
      { id: 'python', text: 'Python', jumpToQuestionId: 'py1' },
      { id: 'react', text: 'React', jumpToQuestionId: 're1' },
      { id: 'java', text: 'Java', jumpToQuestionId: 'ja1' },
    ],
  }),
  text('py1'),
  text('py2'),
  text('re1'),
  text('re2'),
  text('ja1'),
  text('ja2'),
  text('done'),
];

describe('question-at-a-time branching', () => {
  it('shows only the Python path and then the shared closing question', () => {
    const nav = computeQuestionPath(languageSurvey(), { lang: 'python' });
    expect(nav.path).toEqual(['name', 'email', 'lang', 'py1', 'py2', 'done']);
    expect(getQuestionProgress(nav.path, 'py1')).toEqual({ currentStep: 4, totalSteps: 6 });
  });

  it('shows only the React path', () => {
    expect(computeQuestionPath(languageSurvey(), { lang: 'react' }).path)
      .toEqual(['name', 'email', 'lang', 're1', 're2', 'done']);
  });

  it('shows only the Java path', () => {
    expect(computeQuestionPath(languageSurvey(), { lang: 'java' }).path)
      .toEqual(['name', 'email', 'lang', 'ja1', 'ja2', 'done']);
  });

  it('recalculates the path when the branching answer changes', () => {
    const questions = languageSurvey();
    expect(computeQuestionPath(questions, { lang: 'python' }).path).toContain('py1');
    expect(computeQuestionPath(questions, { lang: 'java' }).path).not.toContain('py1');
    expect(resolveNextQuestion(questions, { lang: 'java' }, 'lang')).toEqual({
      type: 'question',
      questionId: 'ja1',
    });
  });

  it('still honours existing page jump rules', () => {
    const questions: Question[] = [
      choice('status', ['employed', 'student'], {
        logic: rule([cond('status', 'is', 'employed')], [jumpPage(3)]),
      }),
      pageBreak('pb1'),
      text('studentOnly'),
      pageBreak('pb2'),
      text('final'),
    ];
    expect(computeQuestionPath(questions, { status: 'employed' }).path).toEqual(['status', 'final']);
  });
});
