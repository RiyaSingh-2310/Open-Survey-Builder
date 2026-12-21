#!/usr/bin/env node
/**
 * PHASE 3: builds two NEW fictional test surveys through the real, authenticated API
 * (the same endpoints the editor uses):
 *
 *   A) "Phase 3 – NPS Integration Test"          NPS with required / optional category follow-ups
 *   B) "Phase 3 – Randomization & Flow Test"     fixed + randomized items, skip-to-question, termination,
 *                                                numeric / AND / OR / hidden-required edge cases
 *
 * Safety:
 *  - Only POST /surveys (new survey) + PUT on that new survey. It never touches the Phase 1 demo survey,
 *    the Phase 2 test survey or any saved response.
 *  - If a survey with the same title already exists it stops, unless SURVEY_ID is passed.
 *  - Credentials / tokens come from the environment and are never printed or stored.
 *
 * Usage:
 *   node scripts/demo/build-phase3-test-surveys.mjs --dump <dir>                       # payload files only (no network)
 *   API_BASE=http://localhost:3011/api SB_TOKEN=... node scripts/demo/build-phase3-test-surveys.mjs --publish
 */
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';

const API_BASE = (process.env.API_BASE || 'http://localhost:3011/api').replace(/\/$/, '');
const PUBLISH = process.argv.includes('--publish');
const dumpIndex = process.argv.indexOf('--dump');
const DUMP_DIR = dumpIndex >= 0 ? process.argv[dumpIndex + 1] : null;

const opts = (labels, prefix = 'option') => labels.map((text, i) => ({ id: `${prefix}-${i + 1}`, text }));
const base = (type, o = {}) => ({
  id: randomUUID(), type, text: '', description: '', isRequired: false, options: [], isVisible: true, ...o,
});
const text = (blockType, inputType, text_, o = {}) =>
  base('text', { blockType, inputType, text: text_, placeholder: '', ...o });
const choice = (type, blockType, text_, labels, o = {}) =>
  base(type, { blockType, text: text_, options: opts(labels), ...o });
const content = (blockType, contentKind, text_, o = {}) =>
  base('content', { blockType, contentKind, text: text_, ...o });
const heading = (t) => content('heading1', 'heading1', t);
const pageBreak = () => content('pageBreak', 'pageBreak', 'Next page');
const note = (t, o = {}) => content('textBlock', 'text', t, o);
const optId = (question, label) => {
  const found = question.options.find((o) => o.text === label);
  if (!found) throw new Error(`Option "${label}" not found on "${question.text}"`);
  return found.id;
};
const cond = (question, operator, labels = []) => ({
  id: randomUUID(), questionId: question.id, operator, values: labels.map((l) => optId(question, l)),
});
const numCond = (question, operator, value) => ({
  id: randomUUID(), questionId: question.id, operator, values: [String(value)],
});
const show = (target) => ({ id: randomUUID(), type: 'show_block', targetId: target.id });
const skipToQuestion = (target) => ({ id: randomUUID(), type: 'jump_to_block', targetId: target.id });
const skipToPage = (page) => ({ id: randomUUID(), type: 'jump_to_page', page });
const terminate = (title, message) => ({ id: randomUUID(), type: 'terminate_survey', title, message });
const setLogic = (question, match, conditions, actions) => {
  question.logic = { enabled: true, match, conditions, actions };
};

const nps = (title, followUp) => base('nps', {
  blockType: 'nps', text: title, isRequired: true,
  scale: 11, scaleStart: 0, scaleEnd: 10, scaleLeftLabel: 'Not at all likely', scaleRightLabel: 'Extremely likely',
  options: Array.from({ length: 11 }, (_, i) => ({ id: String(i), text: String(i) })),
  npsFollowUp: followUp,
});

// ── Survey A: NPS ────────────────────────────────────────────────────────────
const buildNpsSurvey = () => {
  const npsRequired = nps('NPS-A: How likely are you to recommend Acme Tea to a friend?', {
    enabled: true, required: true,
    promoterPrompt: 'A-PROMOTER: what do you love?',
    passivePrompt: 'A-PASSIVE: what would make it a 9 or 10?',
    detractorPrompt: 'A-DETRACTOR: what went wrong?',
  });
  const npsOptional = nps('NPS-B: How likely are you to recommend Acme Coffee to a colleague?', {
    enabled: true, required: false,
    promoterPrompt: 'B-PROMOTER: anything to add?',
    passivePrompt: 'B-PASSIVE: anything to add?',
    detractorPrompt: 'B-DETRACTOR: anything to add?',
  });
  const questions = [
    heading('1. Required follow-up'), npsRequired,
    pageBreak(),
    heading('2. Optional follow-up'), npsOptional,
    pageBreak(),
    heading('3. Wrap up'),
    text('longText', 'textarea', 'Any other comment? (optional)', { maxLength: 300 }),
  ];
  return {
    name: 'Phase 3 – NPS Integration Test',
    description: 'Fictional Phase 3 survey: NPS categories, required and optional follow-ups.',
    questions,
    welcomeTitle: 'Phase 3 – NPS Integration Test',
    welcomeMessage: 'Fictional test survey for NPS verification.',
    welcomeInstructions: 'All respondents are fictional.',
    welcomeButtonText: 'Start survey',
    thankYouTitle: 'Thank you!',
    thankYouMessage: 'Your response has been submitted.',
    appearance: { progressBar: { enabled: true, position: 'top' } },
  };
};

// ── Survey B: randomization + flow ───────────────────────────────────────────
const buildFlowSurvey = () => {
  // Page 1 — randomization + routing
  const rFirst = text('shortText', 'text', 'FIXED-FIRST: your first name (optional)', {});
  const group = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo'].map((name) =>
    choice('multipleChoice', 'multipleChoice', `RAND-${name}: pick one`, ['One', 'Two', 'Three', 'Other (fixed last)'], {
      randomizationGroup: 'G', badgeType: 'off',
    }));
  group[0].randomizeOptions = true;
  group[0].options[3].fixed = true;
  const rNote = note('FIXED-NOTE: this content block never moves.');
  const rLast = text('shortText', 'text', 'FIXED-LAST: anything else? (optional)', {});
  const qRoute = choice('multipleChoice', 'multipleChoice', 'ROUTE: what should happen next?',
    ['Normal', 'Skip to the final questions', 'Screen me out'], { isRequired: true, badgeType: 'off' });
  const routeNote = note('ROUTE-NOTE (carries the skip rule)');

  // Page 2 — numeric
  const qNum = text('number', 'number', 'NUM: how many cups per day? (over 100 screens you out)', { isRequired: true, minValue: 0, maxValue: 100000 });

  // Page 3 — choices, OR rule, hidden required
  const qMulti = choice('checkboxes', 'checkboxes', 'MULTI: how do you travel?', ['Bike', 'Bus', 'Train', 'Walk']);
  const qHiddenReq = text('shortText', 'text', 'HIDDEN-REQUIRED: shown only if you walk', { isRequired: true });
  const qSkipFive = note('SKIP-NOTE (carries the OR skip rule)');

  // Page 4 — skip target
  const qTarget = text('shortText', 'text', 'TARGET: reached by skipping (required)', { isRequired: true });

  // Page 5
  const qDone = text('shortText', 'text', 'FINAL: last words (optional)', {});

  setLogic(qRoute, 'all', [cond(qRoute, 'is', ['Screen me out'])], [terminate('Screened out', 'Thanks, you are not part of this study.')]);
  setLogic(routeNote, 'all', [cond(qRoute, 'is', ['Skip to the final questions'])], [skipToQuestion(qTarget)]);
  setLogic(qNum, 'all', [numCond(qNum, 'greaterThan', 100)], [terminate('Too many cups', 'That is more than our study allows. Thank you!')]);
  setLogic(qHiddenReq, 'all', [cond(qMulti, 'isAnyOf', ['Walk'])], [show(qHiddenReq)]);
  setLogic(qSkipFive, 'any', [cond(qMulti, 'isAnyOf', ['Bus', 'Train']), numCond(qNum, 'lessThan', 5)], [skipToPage(5)]);

  const questions = [
    heading('1. Randomization and routing'),
    rFirst, ...group, rNote, rLast, qRoute, routeNote,
    pageBreak(),
    heading('2. Numbers'), qNum,
    pageBreak(),
    heading('3. Choices'), qMulti, qHiddenReq, qSkipFive,
    pageBreak(),
    heading('4. Target'), qTarget,
    pageBreak(),
    heading('5. Final'), qDone,
  ];
  return {
    name: 'Phase 3 – Randomization & Flow Test',
    description: 'Fictional Phase 3 survey: randomization, skip to question, termination, numeric / OR / hidden-required edge cases.',
    questions,
    welcomeTitle: 'Phase 3 – Randomization & Flow Test',
    welcomeMessage: 'Fictional test survey for randomization and flow verification.',
    welcomeInstructions: 'All respondents are fictional.',
    welcomeButtonText: 'Start survey',
    thankYouTitle: 'Thank you!',
    thankYouMessage: 'Your response has been submitted.',
    appearance: { progressBar: { enabled: true, position: 'top' } },
  };
};

const surveys = { nps: buildNpsSurvey(), flow: buildFlowSurvey() };

if (DUMP_DIR) {
  mkdirSync(DUMP_DIR, { recursive: true });
  Object.entries(surveys).forEach(([key, payload]) => {
    writeFileSync(`${DUMP_DIR}/${key}.json`, JSON.stringify(payload));
    console.log(`${key}: ${payload.questions.length} blocks`);
  });
  process.exit(0);
}

const api = async (path, { method = 'GET', body, token } = {}) => {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const raw = await res.text();
  let json;
  try { json = raw ? JSON.parse(raw) : {}; } catch { json = { raw: raw.slice(0, 200) }; }
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${json.message || raw.slice(0, 120)}`);
  return json;
};

const main = async () => {
  const { SB_TOKEN } = process.env;
  if (!SB_TOKEN) throw new Error('Set SB_TOKEN.');
  const existing = await api('/surveys', { token: SB_TOKEN });
  for (const payload of Object.values(surveys)) {
    if (existing.some((s) => (s.name || s.title) === payload.name)) {
      console.log(`skip "${payload.name}": already exists`);
      continue;
    }
    const { id } = await api('/surveys', { method: 'POST', token: SB_TOKEN, body: { name: payload.name } });
    const saved = await api(`/surveys/${id}`, { method: 'PUT', token: SB_TOKEN, body: { ...payload, ...(PUBLISH ? { isPublished: true } : {}) } });
    console.log(JSON.stringify({ name: payload.name, surveyId: id, publicCode: saved.publicCode ?? null, isPublished: saved.isPublished }));
  }
};

main().catch((error) => { console.error(String(error.message || error)); process.exit(1); });
