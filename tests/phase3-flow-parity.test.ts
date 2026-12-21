import { describe, expect, it } from 'vitest';
import type { AnswerValue, LogicAction, LogicCondition, Question } from '../src/types/survey';
import { computeNavigationPath } from '../src/features/survey-response/lib/survey-flow';
import { findServerTermination } from '../server/src/lib/survey-flow';
import { choice, cond, jumpPage, number, pageBreak, rule, terminate, text } from './phase2-helpers';

/**
 * The server re-verifies termination with its own copy of the flow engine (server/src/lib/survey-flow.ts).
 * These tests make sure both engines agree, so a respondent the browser screens out is also screened
 * out by the API (and vice versa) — otherwise a termination could be stored as a normal submission
 * or a normal submission rejected.
 */

const clientTermination = (questions: Question[], answers: Record<string, AnswerValue>) => {
  const termination = computeNavigationPath(questions, answers).termination;
  return termination
    ? { questionId: termination.questionId, actionId: termination.actionId, pageIndex: termination.pageIndex }
    : null;
};

const serverTermination = (questions: Question[], answers: Record<string, AnswerValue>) => {
  const termination = findServerTermination({ questions }, answers);
  return termination
    ? { questionId: termination.questionId, actionId: termination.actionId, pageIndex: termination.pageIndex }
    : null;
};

const expectParity = (questions: Question[], answers: Record<string, AnswerValue>) => {
  expect(serverTermination(questions, answers)).toEqual(clientTermination(questions, answers));
};

describe('Phase 3 — client / server termination parity (hand written cases)', () => {
  const screener = (extra: Question[] = []): Question[] => [
    choice('age', ['u18', 'adult']),
    number('score'),
    pageBreak('pb1'),
    choice('country', ['us', 'de']),
    ...extra,
  ];

  it('terminates on a matching choice', () => {
    const questions = screener();
    questions[0] = { ...questions[0], logic: rule([cond('age', 'is', 'u18')], [terminate()]) };
    expectParity(questions, { age: 'u18' });
    expectParity(questions, { age: 'adult' });
    expect(clientTermination(questions, { age: 'u18' })).not.toBeNull();
  });

  it('agrees on numeric operators including missing and non numeric answers', () => {
    const questions = screener();
    questions[1] = { ...questions[1], logic: rule([cond('score', 'lessThan', '5')], [terminate()]) };
    [{}, { score: '4' }, { score: 4 }, { score: '5' }, { score: 'abc' }, { score: '' }].forEach((answers) =>
      expectParity(questions, answers as Record<string, AnswerValue>));
  });

  it('agrees on AND / OR and nested groups', () => {
    const questions = screener();
    questions[0] = {
      ...questions[0],
      logic: rule(
        [cond('age', 'is', 'u18')],
        [terminate()],
        'any',
        [{ id: 'g1', match: 'all', conditions: [cond('score', 'greaterThan', '10'), cond('country', 'is', 'us')] }],
      ),
    };
    [
      { age: 'u18' },
      { age: 'adult', score: '11', country: 'us' },
      { age: 'adult', score: '11', country: 'de' },
      { age: 'adult', score: '3', country: 'us' },
    ].forEach((answers) => expectParity(questions, answers));
  });

  it('ignores answers of skipped pages in both engines', () => {
    const questions: Question[] = [
      choice('q1', ['skip', 'stay'], { logic: rule([cond('q1', 'is', 'skip')], [jumpPage(3)]) }),
      pageBreak('pb1'),
      choice('q2', ['bad', 'ok'], { logic: rule([cond('q2', 'is', 'bad')], [terminate()]) }),
      pageBreak('pb2'),
      text('q3'),
    ];
    // q2 sits on a skipped page: its stale answer must not terminate the respondent.
    expectParity(questions, { q1: 'skip', q2: 'bad' });
    expect(clientTermination(questions, { q1: 'skip', q2: 'bad' })).toBeNull();
    expectParity(questions, { q1: 'stay', q2: 'bad' });
    expect(clientTermination(questions, { q1: 'stay', q2: 'bad' })).not.toBeNull();
  });

  it('agrees for hidden questions (show / hide logic)', () => {
    const questions: Question[] = [
      choice('gate', ['yes', 'no'], { logic: rule([cond('gate', 'is', 'yes')], [{ id: 'show-b', type: 'show_block', targetId: 'b' }]) }),
      choice('b', ['x', 'y'], { logic: rule([cond('b', 'is', 'x')], [terminate()]) }),
    ];
    expectParity(questions, { gate: 'no', b: 'x' });
    expect(clientTermination(questions, { gate: 'no', b: 'x' })).toBeNull();
    expectParity(questions, { gate: 'yes', b: 'x' });
    expect(clientTermination(questions, { gate: 'yes', b: 'x' })).not.toBeNull();
  });
});

// ── Seeded fuzz ──────────────────────────────────────────────────────────────

const mulberry = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const buildRandomCase = (seed: number) => {
  const rnd = mulberry(seed);
  const pick = <T,>(items: T[]): T => items[Math.floor(rnd() * items.length)];
  const pages = 2 + Math.floor(rnd() * 3);
  const questions: Question[] = [];
  const meta: Array<{ id: string; kind: 'choice' | 'number' | 'text' | 'checkbox' }> = [];

  for (let page = 0; page < pages; page += 1) {
    if (page > 0) questions.push(pageBreak(`pb${page}`));
    const count = 1 + Math.floor(rnd() * 2);
    for (let index = 0; index < count; index += 1) {
      const id = `p${page}q${index}`;
      const kind = pick(['choice', 'choice', 'number', 'text', 'checkbox'] as const);
      meta.push({ id, kind });
      if (kind === 'choice') questions.push(choice(id, ['a', 'b', 'c']));
      else if (kind === 'checkbox') questions.push({ ...choice(id, ['a', 'b', 'c']), type: 'checkboxes' } as Question);
      else if (kind === 'number') questions.push(number(id));
      else questions.push(text(id));
    }
  }

  const questionIds = meta.map((entry) => entry.id);
  const makeCondition = (): LogicCondition => {
    const source = pick(meta);
    if (source.kind === 'number') {
      return cond(source.id, pick(['greaterThan', 'greaterThanOrEqual', 'lessThan', 'lessThanOrEqual', 'is', 'isEmpty', 'isNotEmpty'] as const), String(Math.floor(rnd() * 10)));
    }
    if (source.kind === 'text') {
      return cond(source.id, pick(['isEmpty', 'isNotEmpty', 'is'] as const), 'hello');
    }
    const operator = pick(['is', 'isNot', 'isAnyOf', 'isNotAnyOf', 'isEmpty', 'isNotEmpty'] as const);
    if (operator === 'isAnyOf' || operator === 'isNotAnyOf') return cond(source.id, operator, 'a', 'b');
    return cond(source.id, operator, pick(['a', 'b', 'c']));
  };

  let actionCounter = 0;
  const makeActions = (): LogicAction[] => {
    const kind = pick(['terminate', 'jump', 'jumpBlock', 'show', 'hide'] as const);
    actionCounter += 1;
    const id = `a${actionCounter}`;
    if (kind === 'terminate') return [{ id, type: 'terminate_survey' }];
    if (kind === 'jump') return [{ id, type: 'jump_to_page', page: 1 + Math.floor(rnd() * (pages + 1)) }];
    if (kind === 'jumpBlock') return [{ id, type: 'jump_to_block', targetId: pick(questionIds) }];
    if (kind === 'show') return [{ id, type: 'show_block', targetId: pick(questionIds) }];
    return [{ id, type: 'hide_block', targetId: pick(questionIds) }];
  };

  const ruled = questions.map((question) => {
    if (question.type === 'content' || rnd() < 0.45) return question;
    const conditionCount = Math.floor(rnd() * 3);
    const conditions = Array.from({ length: conditionCount }, makeCondition);
    const groups = rnd() < 0.25
      ? [{ id: `g-${question.id}`, match: pick(['all', 'any'] as const), conditions: [makeCondition(), makeCondition()] }]
      : undefined;
    const logic = rule(conditions, makeActions(), pick(['all', 'any'] as const), groups);
    if (rnd() < 0.1) logic.enabled = false;
    const legacy = rnd() < 0.15
      ? { conditionalLogic: { dependsOn: pick(questionIds), operator: pick(['equals', 'notEquals', 'isAnswered', 'isNotAnswered'] as const), value: pick(['a', 'b']) } }
      : {};
    return { ...question, logic, ...legacy } as Question;
  });

  const answers: Record<string, AnswerValue> = {};
  meta.forEach(({ id, kind }) => {
    if (rnd() < 0.2) return;
    if (kind === 'choice') answers[id] = pick(['a', 'b', 'c']);
    else if (kind === 'checkbox') answers[id] = ['a', 'b', 'c'].filter(() => rnd() < 0.5);
    else if (kind === 'number') answers[id] = pick([String(Math.floor(rnd() * 10)), Math.floor(rnd() * 10) as unknown as string, '']);
    else answers[id] = pick(['hello', '', '  ', 'other']);
  });

  return { questions: ruled, answers };
};

describe('Phase 3 — client / server termination parity (seeded fuzz)', () => {
  it('both engines agree on 600 random surveys', () => {
    const mismatches: string[] = [];
    let terminated = 0;

    for (let seed = 1; seed <= 600; seed += 1) {
      const { questions, answers } = buildRandomCase(seed);
      const client = clientTermination(questions, answers);
      const server = serverTermination(questions, answers);
      if (client) terminated += 1;
      if (JSON.stringify(client) !== JSON.stringify(server)) {
        mismatches.push(`seed ${seed}: client=${JSON.stringify(client)} server=${JSON.stringify(server)}`);
      }
    }

    expect(mismatches).toEqual([]);
    // Sanity: the generator must actually produce terminations, otherwise the test proves nothing.
    expect(terminated).toBeGreaterThan(30);
  });
});
