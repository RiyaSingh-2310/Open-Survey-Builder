import { describe, expect, it } from 'vitest';
import {
  buildSurveyPages,
  computeNavigationPath,
  findTermination,
  getActiveQuestions,
  getPreviousPage,
  getSubmittableAnswers,
  resolveNextPage,
  validateLogicConfiguration,
  DEFAULT_TERMINATION_MESSAGE,
} from '../src/features/survey-response/lib/survey-flow';
import type { Question } from '../src/types/survey';
import { choice, cond, jumpPage, number, pageBreak, rule, terminate, text } from './phase2-helpers';

describe('Phase 2 – pages', () => {
  it('splits pages at page breaks and keeps stable numbering', () => {
    const pages = buildSurveyPages([
      choice('status', ['a']), pageBreak('pb1'), text('employer'), pageBreak('pb2'),
      text('school'), pageBreak('pb3'), text('jobSearch'), pageBreak('pb4'), text('closing'),
    ]);
    expect(pages.map((page) => page.questionIds)).toEqual([['status'], ['employer'], ['school'], ['jobSearch'], ['closing']]);
    expect(pages.map((page) => page.number)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('Phase 2 – termination', () => {
  const survey = (): Question[] => [
    choice('consent', ['yes', 'no'], {
      logic: rule([cond('consent', 'is', 'no')], [terminate('Thanks', 'Consent is required.')]),
    }),
    pageBreak('pb'),
    number('age'),
  ];

  it('terminates when the rule matches and ends the path', () => {
    const nav = computeNavigationPath(survey(), { consent: 'no' });
    expect(nav.termination?.title).toBe('Thanks');
    expect(nav.termination?.message).toBe('Consent is required.');
    expect(nav.path).toEqual([0]);
    expect(resolveNextPage(survey(), { consent: 'no' }, 0).type).toBe('terminate');
  });

  it('continues when the rule does not match', () => {
    const nav = computeNavigationPath(survey(), { consent: 'yes' });
    expect(nav.termination).toBeNull();
    expect(nav.path).toEqual([0, 1]);
    expect(resolveNextPage(survey(), { consent: 'yes' }, 0)).toEqual({ type: 'page', pageIndex: 1 });
  });

  it('uses the default message when none is configured', () => {
    const questions = survey();
    questions[0].logic = rule([cond('consent', 'is', 'no')], [terminate()]);
    expect(findTermination(questions, { consent: 'no' })?.message).toBe(DEFAULT_TERMINATION_MESSAGE);
  });

  it('terminates on numeric rules (age under 18) on the same page', () => {
    const questions: Question[] = [
      number('age', { logic: rule([cond('age', 'lessThan', '18')], [terminate()]) }),
      pageBreak('pb'),
      text('next'),
    ];
    expect(computeNavigationPath(questions, { age: '17' }).termination).not.toBeNull();
    expect(computeNavigationPath(questions, { age: '18' }).termination).toBeNull();
  });

  it('supports Yes/No age screening with AND / OR combos', () => {
    const questions: Question[] = [
      choice('adult', ['yes', 'no']),
      choice('resident', ['yes', 'no'], {
        logic: rule(
          [cond('adult', 'is', 'no'), cond('resident', 'is', 'no')],
          [terminate()],
          'any',
        ),
      }),
    ];
    expect(findTermination(questions, { adult: 'no', resident: 'yes' })).not.toBeNull();
    expect(findTermination(questions, { adult: 'yes', resident: 'no' })).not.toBeNull();
    expect(findTermination(questions, { adult: 'yes', resident: 'yes' })).toBeNull();
  });

  it('ignores a termination rule whose source answer is hidden', () => {
    const questions: Question[] = [
      choice('gate', ['go', 'stop']),
      choice('extra', ['x', 'y'], {
        logic: rule([cond('gate', 'is', 'go')], [{ id: 's', type: 'show_block', targetId: 'extra' }]),
      }),
      pageBreak('pb'),
      text('end', {
        logic: rule([cond('extra', 'is', 'x')], [terminate()]),
      }),
    ];
    // extra is hidden when gate = stop, so a stale "x" answer must not terminate
    expect(computeNavigationPath(questions, { gate: 'stop', extra: 'x' }).termination).toBeNull();
    expect(computeNavigationPath(questions, { gate: 'go', extra: 'x' }).termination).not.toBeNull();
  });
});

describe('Phase 2 – skip logic / branching', () => {
  it('routes Employed / Student / Unemployed to different pages (one rule per carrier block)', () => {
    const q: Question[] = [
      choice('status', ['employed', 'student', 'unemployed'], {
        logic: rule([cond('status', 'is', 'student')], [jumpPage(3)]),
      }),
      text('carrierUnemployed', {
        logic: rule([cond('status', 'is', 'unemployed')], [jumpPage(4)]),
      }),
      pageBreak('pb1'),
      text('employer'),
      pageBreak('pb2'),
      text('school'),
      pageBreak('pb3'),
      text('jobSearch'),
    ];
    expect(computeNavigationPath(q, { status: 'employed' }).path).toEqual([0, 1, 2, 3]);
    expect(computeNavigationPath(q, { status: 'student' }).path).toEqual([0, 2, 3]);
    expect(computeNavigationPath(q, { status: 'unemployed' }).path).toEqual([0, 3]);
  });

  it('page-level rules: rule is evaluated when leaving the source question page', () => {
    const q: Question[] = [
      choice('status', ['employed', 'student', 'unemployed'], {
        logic: rule([cond('status', 'is', 'employed')], [jumpPage(3)]),
      }),
      pageBreak('pb1'),
      text('p2'),
      pageBreak('pb2'),
      text('p3'),
    ];
    expect(computeNavigationPath(q, { status: 'employed' }).path).toEqual([0, 2]);
    expect(computeNavigationPath(q, { status: 'student' }).path).toEqual([0, 1, 2]);
  });

  it('supports multiple branches from one question', () => {
    const q: Question[] = [
      choice('status', ['employed', 'student', 'unemployed'], {
        logic: {
          enabled: true,
          match: 'all',
          conditions: [],
          actions: [],
        },
      }),
      choice('route', ['a', 'b', 'c'], {
        logic: rule([cond('route', 'is', 'a')], [jumpPage(3)]),
      }),
      pageBreak('pb1'),
      text('p2'),
      pageBreak('pb2'),
      text('p3'),
      pageBreak('pb3'),
      text('p4', { logic: rule([cond('route', 'is', 'b')], [jumpPage(5)]) }),
      pageBreak('pb4'),
      text('p5'),
    ];
    expect(computeNavigationPath(q, { route: 'a' }).path).toEqual([0, 2, 3, 4]);
    expect(computeNavigationPath(q, { route: 'c' }).path).toEqual([0, 1, 2, 3, 4]);
  });

  it('never loops: backward and self jumps are ignored and flagged by the validator', () => {
    const q: Question[] = [
      text('p1', { logic: rule([], [jumpPage(1)]) }),
      pageBreak('pb'),
      text('p2', { logic: rule([], [jumpPage(1)]) }),
    ];
    expect(computeNavigationPath(q, {}).path).toEqual([0, 1]);
    const issues = validateLogicConfiguration(q);
    expect(issues.filter((issue) => issue.severity === 'error').length).toBe(2);
  });

  it('flags invalid destinations', () => {
    const q: Question[] = [text('p1', { logic: rule([], [jumpPage(9)]) })];
    expect(validateLogicConfiguration(q)[0].message).toMatch(/between 1 and 1/);
  });

  it('skipped questions do not block required validation and are not submitted', () => {
    const q: Question[] = [
      choice('status', ['employed', 'student'], {
        logic: rule([cond('status', 'is', 'employed')], [jumpPage(3)]),
      }),
      pageBreak('pb1'),
      text('studentOnly', { isRequired: true }),
      pageBreak('pb2'),
      text('final'),
    ];
    const answers = { status: 'employed', studentOnly: 'stale' };
    const nav = computeNavigationPath(q, answers);
    expect(nav.path).toEqual([0, 2]);
    expect(getActiveQuestions(q, nav).map((question) => question.id)).toEqual(['status', 'final']);
    expect(getSubmittableAnswers(q, answers, nav)).toEqual({ status: 'employed' });
  });

  it('Previous follows the path actually taken', () => {
    const q: Question[] = [
      choice('status', ['employed', 'student'], {
        logic: rule([cond('status', 'is', 'employed')], [jumpPage(3)]),
      }),
      pageBreak('pb1'),
      text('p2'),
      pageBreak('pb2'),
      text('p3'),
    ];
    const nav = computeNavigationPath(q, { status: 'employed' });
    expect(getPreviousPage(nav.path, 2)).toBe(0);
    expect(getPreviousPage(nav.path, 0)).toBeNull();
  });

  it('skips pages whose questions are all hidden', () => {
    const q: Question[] = [
      choice('gate', ['a', 'b']),
      pageBreak('pb'),
      text('maybe', { logic: rule([cond('gate', 'is', 'a')], [{ id: 's', type: 'show_block', targetId: 'maybe' }]) }),
      pageBreak('pb2'),
      text('last'),
    ];
    expect(computeNavigationPath(q, { gate: 'b' }).path).toEqual([0, 2]);
    expect(computeNavigationPath(q, { gate: 'a' }).path).toEqual([0, 1, 2]);
  });

  it('jump_to_block moves to the page of the target question', () => {
    const q: Question[] = [
      choice('x', ['a', 'b'], {
        logic: rule([cond('x', 'is', 'a')], [{ id: 'j', type: 'jump_to_block', targetId: 'target' }]),
      }),
      pageBreak('pb'),
      text('mid'),
      pageBreak('pb2'),
      text('target'),
    ];
    expect(computeNavigationPath(q, { x: 'a' }).path).toEqual([0, 2]);
  });
});

describe('Phase 2 – validator', () => {
  it('reports missing sources and values', () => {
    const q: Question[] = [
      text('a', { logic: rule([cond('', 'is', 'x'), cond('gone', 'is', 'x'), cond('a', 'is')], [terminate()]) }),
    ];
    const messages = validateLogicConfiguration(q).map((issue) => issue.message);
    expect(messages.some((message) => /Choose the question/.test(message))).toBe(true);
    expect(messages.some((message) => /no longer exists/.test(message))).toBe(true);
  });
});
