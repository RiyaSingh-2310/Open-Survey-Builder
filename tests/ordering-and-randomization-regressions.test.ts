import { describe, expect, it } from 'vitest';

import { getActiveQuestionShortcutAction } from '../src/features/survey-editor/lib/editor-shortcuts';
import { processResponses } from '../src/features/survey-editor/lib/ResponsesProcessor';
import { applyRandomization } from '../src/features/survey-response/lib/randomization';
import { computeNavigationPath, getSubmittableAnswers } from '../src/features/survey-response/lib/survey-flow';
import type { Question, Survey, SurveyResponse } from '../src/types/survey';
import { choice, cond, jumpPage, pageBreak, rule, terminate, text } from './phase2-helpers';

const matrixQuestion = (extra: Partial<Question> = {}): Question => ({
  id: 'm',
  type: 'matrix',
  text: 'Matrix',
  isRequired: false,
  options: ['r1', 'r2', 'r3', 'r4', 'r5'].map((id) => ({ id, text: id })),
  matrixColumns: [{ id: 'c1', text: 'One' }, { id: 'c2', text: 'Two' }],
  ...extra,
});

describe('question move shortcuts', () => {
  const key = (name: string, altKey = true) => ({ key: name, ctrlKey: false, metaKey: false, shiftKey: false, altKey });
  const question = choice('q', ['a', 'b']);
  it('Alt+Arrow moves the block, plain arrows do not', () => {
    expect(getActiveQuestionShortcutAction(key('ArrowUp'), question)).toBe('move-up');
    expect(getActiveQuestionShortcutAction(key('ArrowDown'), question)).toBe('move-down');
    expect(getActiveQuestionShortcutAction(key('ArrowUp', false), question)).toBeNull();
  });
});

describe('results follow the survey question order', () => {
  const makeSurvey = (order: string[]): Survey => ({
    id: 's',
    title: 't',
    description: '',
    isPublished: true,
    questions: order.map((id) => choice(id, ['x', 'y'])),
  });
  const responses: SurveyResponse[] = [{
    id: 'r1',
    surveyId: 's',
    submittedAt: '2026-01-01T00:00:00.000Z',
    answers: [{ questionId: 'a', value: 'x' }, { questionId: 'b', value: 'y' }, { questionId: 'c', value: 'x' }],
  }];

  it('lists question groups in the saved order, and re-orders when the order changes', () => {
    expect(processResponses(makeSurvey(['a', 'b', 'c']), responses).map((g) => g.question)).toEqual(['a', 'b', 'c']);
    expect(processResponses(makeSurvey(['c', 'a', 'b']), responses).map((g) => g.question)).toEqual(['c', 'a', 'b']);
  });
});

describe('matrix row randomization', () => {
  it('shuffles rows per respondent, keeps ids / columns, honours fixed rows and never touches the saved order', () => {
    const question = matrixQuestion({
      randomizeOptions: true,
      options: matrixQuestion().options.map((row) => (row.id === 'r5' ? { ...row, fixed: true } : row)),
    });
    const original = JSON.stringify(question);
    const orders = new Set<string>();
    for (let seed = 0; seed < 20; seed += 1) {
      const [shown] = applyRandomization([question], `seed-${seed}`);
      expect(shown.options[4].id).toBe('r5');
      expect([...shown.options.map((o) => o.id)].sort()).toEqual(['r1', 'r2', 'r3', 'r4', 'r5']);
      expect(shown.matrixColumns).toEqual(question.matrixColumns);
      orders.add(shown.options.map((o) => o.id).join());
    }
    expect(orders.size).toBeGreaterThan(3);
    expect(JSON.stringify(question)).toBe(original);
    // same respondent seed => same order after refresh
    expect(applyRandomization([question], 'same')[0].options.map((o) => o.id))
      .toEqual(applyRandomization([question], 'same')[0].options.map((o) => o.id));
  });

  it('is off unless enabled', () => {
    const question = matrixQuestion();
    expect(applyRandomization([question], 'seed')[0]).toBe(question);
  });
});

describe('randomization does not break logic', () => {
  it('skip / termination / answers are evaluated on ids, whatever order is shown', () => {
    const gate = choice('gate', ['go', 'stop'], {
      randomizeOptions: true,
      logic: rule([cond('gate', 'is', 'stop')], [terminate('Bye', 'Screened out')]),
    });
    const questions: Question[] = [
      gate,
      pageBreak('pb1'),
      text('mid', { logic: rule([cond('gate', 'is', 'go')], [jumpPage(3)]) }),
      pageBreak('pb2'),
      text('skipped'),
      pageBreak('pb3'),
      text('end'),
    ];
    for (let seed = 0; seed < 10; seed += 1) {
      const shown = applyRandomization(questions, `s${seed}`);
      const stop = computeNavigationPath(shown, { gate: 'stop' });
      expect(stop.termination?.title).toBe('Bye');
      const go = computeNavigationPath(shown, { gate: 'go' });
      expect(go.termination).toBeNull();
      expect(getSubmittableAnswers(shown, { gate: 'go', end: 'x' }, go)).toMatchObject({ gate: 'go' });
    }
  });
});
