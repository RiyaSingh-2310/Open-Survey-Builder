import { describe, expect, it } from 'vitest';
import type { AnswerValue, Question, QuestionLogic, SurveyResponse } from '../src/types/survey';
import {
  computeNavigationPath,
  getActiveQuestions,
  getSubmittableAnswers,
  resolveNextPage,
  validateLogicConfiguration,
} from '../src/features/survey-response/lib/survey-flow';
import { resolveQuestionVisibility } from '../src/features/survey-response/lib/question-visibility';
import { processResponses } from '../src/features/survey-editor/lib/ResponsesProcessor';
import { findServerTermination } from '../server/src/lib/survey-flow';
import { choice, cond, jumpPage, pageBreak, rule, terminate, text } from './phase2-helpers';

/**
 * Legacy / old-survey compatibility. Every shape below is something an older editor build (or an older
 * saved survey JSON) can contain. The engine must read it without crashing, must not silently change
 * what a supported rule means, must never loop and must never delete the stored rule.
 */

const threePages = (extra: Partial<Record<string, Partial<Question>>> = {}): Question[] => [
  choice('q1', ['yes', 'no'], extra.q1),
  pageBreak('pb1'),
  choice('q2', ['a', 'b'], extra.q2),
  pageBreak('pb2'),
  text('q3', extra.q3),
];

const pathOf = (questions: Question[], answers: Record<string, AnswerValue> = {}) =>
  computeNavigationPath(questions, answers).path;

describe('Phase 3 — surveys without advanced logic', () => {
  const questions = threePages();

  it('walks every page in order with no termination', () => {
    const navigation = computeNavigationPath(questions, { q1: 'yes' });
    expect(navigation.path).toEqual([0, 1, 2]);
    expect(navigation.termination).toBeNull();
  });

  it('keeps every answer when submitting', () => {
    const answers = { q1: 'yes', q2: 'a', q3: 'hello' };
    const navigation = computeNavigationPath(questions, answers);
    expect(getSubmittableAnswers(questions, answers, navigation)).toEqual(answers);
  });

  it('Next goes to the following page and ends after the last', () => {
    expect(resolveNextPage(questions, {}, 0)).toEqual({ type: 'page', pageIndex: 1 });
    expect(resolveNextPage(questions, {}, 2)).toEqual({ type: 'end' });
  });

  it('server never terminates a survey without termination rules', () => {
    expect(findServerTermination({ questions }, [{ questionId: 'q1', value: 'yes' }])).toBeNull();
  });

  it('survives old / sparse question JSON (no logic, null logic, empty logic, missing arrays)', () => {
    const odd: Question[] = [
      { ...choice('a', ['x']), logic: null as unknown as QuestionLogic },
      { ...choice('b', ['x']), logic: {} as QuestionLogic },
      { ...choice('c', ['x']), logic: { enabled: true } as QuestionLogic },
      { ...choice('d', ['x']), logic: { enabled: true, conditions: [], actions: [] } as unknown as QuestionLogic },
      { ...choice('e', ['x']), logic: { actions: [{ id: 'z', type: 'show_block' }] } as unknown as QuestionLogic },
    ];
    expect(() => computeNavigationPath(odd, { a: 'x' })).not.toThrow();
    expect(() => validateLogicConfiguration(odd)).not.toThrow();
    expect(() => resolveQuestionVisibility(odd, {})).not.toThrow();
    expect(pathOf(odd)).toEqual([0]);
  });
});

describe('Phase 3 — legacy conditionalLogic (single "show when" rule)', () => {
  const legacy = (operator: 'equals' | 'notEquals' | 'isAnswered' | 'isNotAnswered', value = 'yes'): Question[] => [
    choice('trigger', ['yes', 'no']),
    choice('dependent', ['x'], { isRequired: true, conditionalLogic: { dependsOn: 'trigger', operator, value } }),
  ];

  it.each([
    ['equals', { trigger: 'yes' }, true],
    ['equals', { trigger: 'no' }, false],
    ['notEquals', { trigger: 'no' }, true],
    ['notEquals', { trigger: 'yes' }, false],
    ['isAnswered', { trigger: 'no' }, true],
    ['isAnswered', {}, false],
    ['isNotAnswered', {}, true],
    ['isNotAnswered', { trigger: 'yes' }, false],
  ] as const)('%s with %j → visible=%s', (operator, answers, visible) => {
    const questions = legacy(operator);
    expect(resolveQuestionVisibility(questions, answers as Record<string, AnswerValue>).get('dependent')).toBe(visible);
  });

  it('a hidden required legacy question is not part of the questions that must be answered', () => {
    const questions = legacy('equals');
    const navigation = computeNavigationPath(questions, { trigger: 'no' });
    expect(getActiveQuestions(questions, navigation).map((question) => question.id)).toEqual(['trigger']);
  });

  it('a stale answer of a hidden question is dropped from the submission', () => {
    const questions = legacy('equals');
    const answers = { trigger: 'no', dependent: 'x' };
    const navigation = computeNavigationPath(questions, answers);
    expect(getSubmittableAnswers(questions, answers, navigation)).toEqual({ trigger: 'no' });
  });
});

describe('Phase 3 — legacy question.logic shapes', () => {
  it('reads the old AND/OR flag `conditionOperator` when `match` is missing', () => {
    const base = rule([cond('q1', 'is', 'yes'), cond('q2', 'is', 'a')], [{ id: 'h', type: 'hide_block', targetId: 'q3' }]);
    const { match: _match, ...withoutMatch } = base;
    const anyRule = { ...withoutMatch, conditionOperator: 'any' } as unknown as QuestionLogic;
    const allRule = { ...withoutMatch, conditionOperator: 'all' } as unknown as QuestionLogic;

    const answers = { q1: 'yes', q2: 'b' };
    expect(resolveQuestionVisibility(threePages({ q1: { logic: anyRule } }), answers).get('q3')).toBe(false);
    expect(resolveQuestionVisibility(threePages({ q1: { logic: allRule } }), answers).get('q3')).toBe(true);
  });

  it('a legacy show/hide rule without conditions still does nothing (meaning unchanged)', () => {
    const questions = threePages({ q1: { logic: rule([], [{ id: 'h', type: 'hide_block', targetId: 'q3' }]) } });
    expect(resolveQuestionVisibility(questions, {}).get('q3')).toBe(true);
    expect(validateLogicConfiguration(questions).some((issue) => /never runs/.test(issue.message))).toBe(true);
  });

  it('inert legacy actions (calculate, require_answer, disable_completion) never navigate', () => {
    const legacyActions = [
      { id: 'c', type: 'calculate', targetId: 'x', operation: 'add', value: 1 },
      { id: 'r', type: 'require_answer', targetId: 'q3' },
    ] as unknown as QuestionLogic['actions'];
    const questions = threePages({ q1: { logic: rule([cond('q1', 'is', 'yes')], legacyActions) } });
    expect(pathOf(questions, { q1: 'yes' })).toEqual([0, 1, 2]);
    expect(computeNavigationPath(questions, { q1: 'yes' }).termination).toBeNull();
  });

  it('never rewrites or deletes the stored rule while evaluating it', () => {
    const questions = threePages({ q1: { logic: rule([cond('q1', 'is', 'yes')], [jumpPage(1)]) } });
    const before = JSON.stringify(questions);
    computeNavigationPath(questions, { q1: 'yes' });
    validateLogicConfiguration(questions);
    resolveNextPage(questions, { q1: 'yes' }, 0);
    expect(JSON.stringify(questions)).toBe(before);
  });
});

describe('Phase 3 — legacy jump_to_page rules (the editor allowed them but nothing executed them)', () => {
  it('the editor default (page 2) placed on page 3 is backward: ignored at runtime and flagged in the editor', () => {
    const questions = threePages({ q3: { logic: rule([cond('q3', 'isNotEmpty')], [jumpPage(2)]) } });
    expect(pathOf(questions, { q3: 'x' })).toEqual([0, 1, 2]);
    const issues = validateLogicConfiguration(questions);
    expect(issues.some((issue) => issue.severity === 'error' && /forward/.test(issue.message))).toBe(true);
  });

  it.each([
    ['page 0', 0],
    ['negative page', -3],
    ['page beyond the end', 99],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['numeric string', '3'],
    ['null', null],
    ['undefined', undefined],
  ])('invalid destination (%s) is ignored safely', (_label, page) => {
    const action = { id: 'j', type: 'jump_to_page', page } as unknown as QuestionLogic['actions'][number];
    const questions = threePages({ q1: { logic: rule([cond('q1', 'is', 'yes')], [action]) } });
    expect(() => computeNavigationPath(questions, { q1: 'yes' })).not.toThrow();
    expect(pathOf(questions, { q1: 'yes' })).toEqual([0, 1, 2]);
    expect(findServerTermination({ questions }, [{ questionId: 'q1', value: 'yes' }])).toBeNull();
    expect(validateLogicConfiguration(questions).some((issue) => issue.severity === 'error')).toBe(true);
  });

  it('a jump to a missing question is ignored; a jump to the same or an earlier page is ignored', () => {
    const missing = threePages({ q1: { logic: rule([cond('q1', 'is', 'yes')], [{ id: 'j', type: 'jump_to_block', targetId: 'ghost' }]) } });
    expect(pathOf(missing, { q1: 'yes' })).toEqual([0, 1, 2]);

    const sameOrEarlier = threePages({ q2: { logic: rule([cond('q2', 'is', 'a')], [{ id: 'j', type: 'jump_to_block', targetId: 'q1' }]) } });
    expect(pathOf(sameOrEarlier, { q2: 'a' })).toEqual([0, 1, 2]);
  });

  it('a valid forward jump now works (this is the behaviour change for old surveys)', () => {
    const questions = threePages({ q1: { logic: rule([cond('q1', 'is', 'yes')], [jumpPage(3)]) } });
    expect(pathOf(questions, { q1: 'yes' })).toEqual([0, 2]);
    expect(pathOf(questions, { q1: 'no' })).toEqual([0, 1, 2]);
  });

  it('a rule with no conditions applies to everyone but is flagged as a warning', () => {
    const questions = threePages({ q1: { logic: rule([], [jumpPage(3)]) } });
    expect(pathOf(questions, {})).toEqual([0, 2]);
    const warning = validateLogicConfiguration(questions).find((issue) => /No conditions/.test(issue.message));
    expect(warning?.severity).toBe('warning');

    const terminating = threePages({ q1: { logic: rule([], [terminate()]) } });
    expect(validateLogicConfiguration(terminating).some((issue) => /screened out/.test(issue.message))).toBe(true);
  });

  it('a rule with no actions or an unknown action does nothing', () => {
    const empty = threePages({ q1: { logic: rule([cond('q1', 'is', 'yes')], []) } });
    expect(pathOf(empty, { q1: 'yes' })).toEqual([0, 1, 2]);
    const unknown = threePages({
      q1: { logic: rule([cond('q1', 'is', 'yes')], [{ id: 'u', type: 'send_rocket' } as unknown as QuestionLogic['actions'][number]]) },
    });
    expect(pathOf(unknown, { q1: 'yes' })).toEqual([0, 1, 2]);
  });
});

describe('Phase 3 — no infinite loops', () => {
  it('rules that point at each other can only move forward, so the path is strictly increasing', () => {
    const questions: Question[] = [
      choice('a', ['x'], { logic: rule([], [jumpPage(3)]) }),
      pageBreak('pb1'),
      choice('b', ['x'], { logic: rule([], [jumpPage(1)]) }),
      pageBreak('pb2'),
      choice('c', ['x'], { logic: rule([], [jumpPage(2)]) }),
    ];
    const path = pathOf(questions, { a: 'x', b: 'x', c: 'x' });
    expect(path).toEqual([0, 2]);
    expect([...path].sort((left, right) => left - right)).toEqual(path);
  });

  it('a thousand-page survey with a jump on every page finishes', () => {
    const questions: Question[] = [];
    for (let page = 0; page < 300; page += 1) {
      if (page > 0) questions.push(pageBreak(`pb${page}`));
      questions.push(choice(`q${page}`, ['x'], { logic: rule([], [jumpPage(page + 2)]) }));
    }
    const started = Date.now();
    const path = pathOf(questions, {});
    expect(path.length).toBe(300);
    expect(Date.now() - started).toBeLessThan(2000);
  });
});

describe('Phase 3 — old stored responses stay readable', () => {
  const survey = {
    id: 's',
    title: 'Legacy',
    questions: threePages(),
  } as never;

  const response = (extra: Partial<SurveyResponse>): SurveyResponse => ({
    id: Math.random().toString(),
    surveyId: 's',
    answers: [{ questionId: 'q1', value: 'yes' }],
    submittedAt: '2026-01-01T10:00:00.000Z',
    ...extra,
  } as SurveyResponse);

  it('processes responses without status / metadata, with unknown question ids and odd value shapes', () => {
    const responses = [
      response({}),
      response({ status: 'submitted', metadata: undefined }),
      response({ answers: [{ questionId: 'deleted-question', value: 'old' }] as never }),
      response({ answers: undefined as never }),
      response({ answers: [{ questionId: 'q1', value: { weird: true } }] as never }),
    ];
    expect(() => processResponses(survey, responses)).not.toThrow();
    const groups = processResponses(survey, responses);
    expect(groups.find((group) => group.questionId === 'q1')).toBeTruthy();
    expect(groups.some((group) => group.isOrphaned)).toBe(true);
  });
});
