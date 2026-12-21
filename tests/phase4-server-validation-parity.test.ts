import { describe, expect, it } from 'vitest';
import type { AnswerValue, LogicAction, Question } from '../src/types/survey';
import { getFirstValidationError } from '../src/lib/answer-values';
import {
  computeNavigationPath,
  getActiveQuestions,
  getPathAnswers,
  getSubmittableAnswers,
} from '../src/features/survey-response/lib/survey-flow';
import { isCompletionDisabledForAnswers } from '../src/features/survey-response/lib/question-visibility';
import { checkFinalSubmission } from '../server/src/lib/answer-validation';
import { choice, cond, jumpPage, number, pageBreak, rule, text } from './phase2-helpers';

/**
 * The browser validates a final submission with `getFirstValidationError` / `getSubmittableAnswers` /
 * `isCompletionDisabledForAnswers`; the API now repeats the same checks (`checkFinalSubmission`).
 * These tests prove both sides accept and reject the same submissions, so the server can never turn a valid
 * respondent away or let an invalid one through only because the two copies drifted apart.
 */

const toEntries = (answers: Record<string, AnswerValue>) => (
  Object.entries(answers).map(([questionId, value]) => ({ questionId, value }))
);

const client = (questions: Question[], answers: Record<string, AnswerValue>) => {
  const navigation = computeNavigationPath(questions, answers);
  const active = getActiveQuestions(questions, navigation);
  const error = getFirstValidationError(active, answers);
  const submittable = getSubmittableAnswers(questions, answers, navigation);
  const blocked = isCompletionDisabledForAnswers(questions, getPathAnswers(questions, answers, navigation));
  return { navigation, error, submittable, blocked };
};

const expectParity = (questions: Question[], answers: Record<string, AnswerValue>) => {
  const web = client(questions, answers);
  const api = checkFinalSubmission({ questions }, toEntries(answers));

  // A respondent that would be terminated never reaches the final-submit check on the client.
  if (web.navigation.termination) return { web, api, skipped: true };

  const webAccepts = !web.error && !web.blocked;
  expect({ accepts: api.ok, case: JSON.stringify(answers) }).toEqual({ accepts: webAccepts, case: JSON.stringify(answers) });

  if (web.error) {
    expect(api.issues[0]?.questionId).toBe(web.error.questionId);
    expect(api.issues[0]?.message).toBe(web.error.message);
  }
  if (api.ok) {
    const stored = Object.fromEntries(api.answers.map((entry) => [entry.questionId, entry.value]));
    const known = new Set(questions.map((question) => question.id));
    const expected = Object.fromEntries(
      Object.entries(web.submittable).filter(([key, value]) => (
        known.has(key.replace(/::followup$/, '')) && value !== null && value !== undefined
      )),
    );
    expect(stored).toEqual(expected);
  }
  return { web, api, skipped: false };
};

describe('Phase 4 — client / server final-submission parity (hand written cases)', () => {
  const survey = (): Question[] => [
    choice('route', ['skip', 'stay'], { isRequired: true, logic: rule([cond('route', 'is', 'skip')], [jumpPage(3)]) }),
    pageBreak('pb1'),
    number('age', { isRequired: true, minValue: 18, maxValue: 99 }),
    text('mail', { inputType: 'email' }),
    pageBreak('pb2'),
    text('end', { isRequired: true }),
  ];

  it('accepts a complete answer set on both sides', () => {
    const { api, web } = expectParity(survey(), { route: 'stay', age: '30', mail: 'a@b.co', end: 'ok' });
    expect(web.error).toBeNull();
    expect(api.ok).toBe(true);
  });

  it('rejects a missing required answer on both sides with the same question and message', () => {
    const { api } = expectParity(survey(), { route: 'stay', mail: 'a@b.co', end: 'ok' });
    expect(api.ok).toBe(false);
    expect(api.issues[0].questionId).toBe('age');
  });

  it('does not require questions on skipped pages and drops stale answers there', () => {
    const answers = { route: 'skip', age: '5', end: 'ok' } as Record<string, AnswerValue>;
    const { api } = expectParity(survey(), answers);
    expect(api.ok).toBe(true);
    expect(api.answers.map((entry) => entry.questionId).sort()).toEqual(['end', 'route']);
    expect(api.dropped.inactive).toBe(1);
  });

  it('rejects numbers outside the configured range and malformed emails', () => {
    expect(expectParity(survey(), { route: 'stay', age: '17', end: 'x' }).api.ok).toBe(false);
    expect(expectParity(survey(), { route: 'stay', age: '30', mail: 'nope', end: 'x' }).api.ok).toBe(false);
    expect(expectParity(survey(), { route: 'stay', age: 'abc', end: 'x' }).api.ok).toBe(false);
  });

  it('treats NPS scores and required follow-ups the same way', () => {
    const nps = (extra: Partial<Question> = {}): Question => ({
      id: 'nps', type: 'nps', text: 'nps', isRequired: true, options: [],
      npsFollowUp: { enabled: true, required: true },
      ...extra,
    } as Question);
    expect(expectParity([nps()], { nps: 9 as unknown as AnswerValue }).api.ok).toBe(false);
    expect(expectParity([nps()], { nps: '9', 'nps::followup': 'great' } as Record<string, AnswerValue>).api.ok).toBe(true);
    expect(expectParity([nps()], { nps: '11' } as Record<string, AnswerValue>).api.ok).toBe(false);
    expect(expectParity([nps()], {}).api.ok).toBe(false);
  });

  it('honours disable_completion rules like the Submit button', () => {
    const disable: LogicAction = { id: 'dc', type: 'disable_completion' };
    const questions: Question[] = [
      choice('consent', ['yes', 'no'], { isRequired: true, logic: rule([cond('consent', 'is', 'no')], [disable]) }),
    ];
    expect(expectParity(questions, { consent: 'yes' }).api.ok).toBe(true);
    const blocked = expectParity(questions, { consent: 'no' });
    expect(blocked.api.ok).toBe(false);
    expect(blocked.api.code).toBe('COMPLETION_DISABLED');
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

const buildCase = (seed: number) => {
  const rnd = mulberry(seed * 7919);
  const pick = <T,>(items: T[]): T => items[Math.floor(rnd() * items.length)];
  const pages = 2 + Math.floor(rnd() * 3);
  const questions: Question[] = [];
  const meta: Array<{ id: string; kind: 'choice' | 'number' | 'text' | 'email' }> = [];

  for (let page = 0; page < pages; page += 1) {
    if (page > 0) questions.push(pageBreak(`pb${page}`));
    const count = 1 + Math.floor(rnd() * 3);
    for (let index = 0; index < count; index += 1) {
      const id = `p${page}q${index}`;
      const kind = pick(['choice', 'choice', 'number', 'text', 'email'] as const);
      const required = rnd() < 0.5;
      meta.push({ id, kind });
      if (kind === 'choice') questions.push(choice(id, ['a', 'b', 'c'], { isRequired: required }));
      else if (kind === 'number') questions.push(number(id, { isRequired: required, minValue: 1, maxValue: 8 }));
      else if (kind === 'email') questions.push(text(id, { isRequired: required, inputType: 'email' }));
      else questions.push(text(id, { isRequired: required, minLength: rnd() < 0.3 ? 3 : undefined }));
    }
  }

  const ids = meta.map((entry) => entry.id);
  const withRules = questions.map((question) => {
    if (question.type === 'content' || rnd() < 0.55) return question;
    const source = pick(meta);
    const sourceCondition = source.kind === 'choice'
      ? cond(source.id, 'is', pick(['a', 'b', 'c']))
      : cond(source.id, pick(['isEmpty', 'isNotEmpty'] as const));
    const kind = pick(['jump', 'hide', 'show', 'disable'] as const);
    const action: LogicAction = kind === 'jump'
      ? jumpPage(1 + Math.floor(rnd() * (pages + 1)))
      : kind === 'disable'
        ? { id: 'dc', type: 'disable_completion' }
        : { id: `a-${kind}`, type: kind === 'hide' ? 'hide_block' : 'show_block', targetId: pick(ids) };
    return { ...question, logic: rule([sourceCondition], [action]) } as Question;
  });

  const answers: Record<string, AnswerValue> = {};
  meta.forEach(({ id, kind }) => {
    if (rnd() < 0.25) return;
    if (kind === 'choice') answers[id] = pick(['a', 'b', 'c']);
    else if (kind === 'number') answers[id] = pick(['0', '3', '8', '9', 'x', '', '4.5']);
    else if (kind === 'email') answers[id] = pick(['a@b.co', 'bad', '', ' ']);
    else answers[id] = pick(['hello', 'hi', '', '  ']);
  });

  return { questions: withRules, answers };
};

describe('Phase 4 — client / server final-submission parity (seeded fuzz)', () => {
  it('both sides agree on 500 random surveys and answer sets', () => {
    let compared = 0;
    let accepted = 0;
    let rejected = 0;
    for (let seed = 1; seed <= 500; seed += 1) {
      const { questions, answers } = buildCase(seed);
      const result = expectParity(questions, answers);
      if (result.skipped) continue;
      compared += 1;
      if (result.api.ok) accepted += 1; else rejected += 1;
    }
    // The generator must exercise both outcomes, otherwise the comparison proves nothing.
    expect(compared).toBeGreaterThan(300);
    expect(accepted).toBeGreaterThan(20);
    expect(rejected).toBeGreaterThan(20);
  });
});
