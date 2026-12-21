#!/usr/bin/env node
/**
 * PHASE 2: Builds "Phase 2 – Advanced Logic Test Survey" through the real, authenticated
 * Open Survey Builder API (the same endpoints the editor uses).
 *
 * The survey exercises every Phase 2 feature:
 *   termination (consent + age screening), skip-to-page branching (employment status),
 *   AND / OR / grouped conditions, show / hide / disable-completion, numeric + empty operators,
 *   randomized options, randomized question group, and a dedicated NPS question.
 *
 * Safety:
 *  - Creates a NEW survey (POST /surveys). It never edits another survey.
 *  - If a survey with the same title already exists it stops, unless SURVEY_ID is passed.
 *  - Credentials/tokens are read from the environment and are never printed or stored.
 *  - Nothing is committed, pushed or deployed by this script.
 *
 * Usage:
 *   API_BASE=http://localhost:3011/api SB_TOKEN=... node scripts/demo/build-phase2-test-survey.mjs [--publish]
 *   node scripts/demo/build-phase2-test-survey.mjs --dump payload.json   # only writes the payload (no network)
 */
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const API_BASE = (process.env.API_BASE || 'http://localhost:3011/api').replace(/\/$/, '');
const TITLE = 'Phase 2 – Advanced Logic Test Survey';
const DESCRIPTION =
  'Fictional test survey for Phase 2: termination, skip logic, advanced conditions, randomization and NPS.';
const PUBLISH = process.argv.includes('--publish');
const dumpIndex = process.argv.indexOf('--dump');
const DUMP_PATH = dumpIndex >= 0 ? process.argv[dumpIndex + 1] : null;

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
const likert = (t, o = {}) => base('likert5', {
  blockType: 'linearScale', text: t, options: opts(['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'], 'likert'), ...o,
});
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
const hide = (target) => ({ id: randomUUID(), type: 'hide_block', targetId: target.id });
const skipToPage = (page) => ({ id: randomUUID(), type: 'jump_to_page', page });
const terminate = (title, message) => ({ id: randomUUID(), type: 'terminate_survey', title, message });
const disableCompletion = () => ({ id: randomUUID(), type: 'disable_completion' });
const setLogic = (question, match, conditions, actions, groups) => {
  question.logic = { enabled: true, match, conditions, actions, ...(groups ? { groups } : {}) };
};

// ── Page 1 — Screening (termination) ───────────────────────────────────────────
const qConsent = choice('multipleChoice', 'multipleChoice', 'Do you consent to take part in this survey?',
  ['Yes', 'No'], { isRequired: true, badgeType: 'off' });
const qAdult = choice('multipleChoice', 'multipleChoice', 'Are you 18 years old or older?',
  ['Yes', 'No'], { isRequired: true, badgeType: 'off' });
setLogic(qConsent, 'all', [cond(qConsent, 'is', ['No'])], [
  terminate('Participation ended', 'Thank you for your time. Without your consent we cannot continue this survey.'),
]);
setLogic(qAdult, 'all', [cond(qAdult, 'is', ['No'])], [
  terminate('Not eligible', 'This survey is only for people aged 18 or older. Thank you for your interest.'),
]);

// ── Page 2 — Employment status (branching) ───────────────────────────────────
const qStatus = choice('multipleChoice', 'multipleChoice', 'What is your employment status?',
  ['Employed', 'Student', 'Unemployed'], { isRequired: true, badgeType: 'off' });
const noteRouting = note('Next we ask a few questions that match your situation.');
// Student → page 4, Unemployed → page 5, Employed continues to page 3.
setLogic(qStatus, 'all', [cond(qStatus, 'is', ['Student'])], [skipToPage(4)]);
setLogic(noteRouting, 'all', [cond(qStatus, 'is', ['Unemployed'])], [skipToPage(5)]);

// ── Page 3 — Employed ──────────────────────────────────────────────────────
const qEmployer = text('shortText', 'text', 'Who is your employer?', { isRequired: true, placeholder: 'Company name' });
const qYears = text('number', 'number', 'How many years have you worked there?', { isRequired: true, minValue: 0, maxValue: 60 });
setLogic(qEmployer, 'all', [], [skipToPage(6)]); // always: employed respondents skip pages 4 and 5

// ── Page 4 — Student ────────────────────────────────────────────────────────
const qSchool = text('shortText', 'text', 'Which school or university do you attend?', { isRequired: true, placeholder: 'Institution' });
setLogic(qSchool, 'all', [], [skipToPage(6)]); // students skip page 5

// ── Page 5 — Unemployed ───────────────────────────────────────────────────
const qJobSearch = text('longText', 'textarea', 'What kind of work are you looking for?', { isRequired: true, maxLength: 300 });

// ── Page 6 — Advanced conditions ───────────────────────────────────────────
const qHousehold = text('number', 'number', 'How many people live in your household?', { isRequired: true, minValue: 1, maxValue: 20 });
const qCar = choice('multipleChoice', 'multipleChoice', 'Do you own a car?', ['Yes', 'No'], { isRequired: true, badgeType: 'off' });
const qTransport = choice('checkboxes', 'checkboxes', 'How do you usually travel?', ['Bike', 'Bus', 'Train', 'Walk']);
const qNickname = text('shortText', 'text', 'Nickname (optional)', { placeholder: 'Leave empty to see the note below' });
const qCarDetails = text('shortText', 'text', 'CAR + FAMILY (AND): which car do you drive?', { isRequired: true });
const qTransitNote = text('shortText', 'text', 'PUBLIC TRANSPORT (OR): which line do you use most?', { isRequired: true });
const qGroupDemo = text('shortText', 'text', 'GROUP: household of 3+ AND (owns a car OR travels by train) – tell us more', { isRequired: true });
const qNickReply = note('Nice to meet you! (shown when the nickname is NOT empty)');
const qNoNick = note('You skipped the nickname. (shown when the nickname IS empty)');
const qBike = text('shortText', 'text', 'HIDE: how often do you cycle? (hidden once you own a car)');
qCarDetails.isRequired = true;
setLogic(qCarDetails, 'all', [cond(qCar, 'is', ['Yes']), numCond(qHousehold, 'greaterThanOrEqual', 3)], [show(qCarDetails)]);
setLogic(qTransitNote, 'any', [cond(qTransport, 'isAnyOf', ['Bus', 'Train']), numCond(qHousehold, 'lessThan', 2)], [show(qTransitNote)]);
setLogic(qGroupDemo, 'all', [numCond(qHousehold, 'greaterThanOrEqual', 3)], [show(qGroupDemo)], [
  { id: randomUUID(), match: 'any', conditions: [cond(qCar, 'is', ['Yes']), cond(qTransport, 'isAnyOf', ['Train'])] },
]);
setLogic(qNickReply, 'all', [{ id: randomUUID(), questionId: qNickname.id, operator: 'isNotEmpty', values: [] }], [show(qNickReply)]);
setLogic(qNoNick, 'all', [{ id: randomUUID(), questionId: qNickname.id, operator: 'isEmpty', values: [] }], [show(qNoNick)]);
setLogic(qCar, 'all', [cond(qCar, 'is', ['Yes'])], [hide(qBike)]);
qHousehold.logic = undefined;
// qTransport rule: none-of demo – ask only people who use neither bus nor train
const qNoTransit = text('shortText', 'text', 'NONE OF: you use neither bus nor train – how else do you travel?');
setLogic(qNoTransit, 'all', [cond(qTransport, 'isNotAnyOf', ['Bus', 'Train']), cond(qTransport, 'isNotEmpty')], [show(qNoTransit)]);

// ── Page 7 — Randomization ─────────────────────────────────────────────────
const qCuisine = choice('multipleChoice', 'multipleChoice', 'Which cuisine do you prefer?',
  ['Italian', 'Mexican', 'Thai', 'Indian', 'Japanese', 'Other (always last)'], { isRequired: true, badgeType: 'off', randomizeOptions: true });
qCuisine.options[5].fixed = true;
const qA1 = likert('Price matters most to me', { randomizationGroup: 'A', isRequired: true });
const qA2 = likert('Quality matters most to me', { randomizationGroup: 'A', isRequired: true });
const qA3 = likert('Service matters most to me', { randomizationGroup: 'A', isRequired: true });
const qAfter = text('longText', 'textarea', 'Anything else you would like to add? (fixed position, after the shuffled group)', { maxLength: 300 });
const noteRandom = note('The three statements above appear in a different order for each respondent. This note and the heading never move.');

// ── Page 8 — NPS and finish ───────────────────────────────────────────────
const qNps = base('nps', {
  blockType: 'nps', text: 'How likely are you to recommend this survey tool to a friend or colleague?', isRequired: true,
  scale: 11, scaleStart: 0, scaleEnd: 10, scaleLeftLabel: 'Not at all likely', scaleRightLabel: 'Extremely likely',
  options: Array.from({ length: 11 }, (_, i) => ({ id: String(i), text: String(i) })),
  npsFollowUp: {
    enabled: true, required: false,
    promoterPrompt: 'What do you like most?', passivePrompt: 'What would make it a 9 or 10?', detractorPrompt: 'What went wrong, and how can we improve?',
  },
});
const qReady = choice('multipleChoice', 'multipleChoice', 'Are you ready to submit your answers?', ['Yes', 'Not yet'], { isRequired: true, badgeType: 'off' });
setLogic(qReady, 'all', [cond(qReady, 'is', ['Not yet'])], [disableCompletion()]);

const questions = [
  heading('1. Screening'), qConsent, qAdult,
  pageBreak(),
  heading('2. Employment status'), qStatus, noteRouting,
  pageBreak(),
  heading('3. Employed respondents'), qEmployer, qYears,
  pageBreak(),
  heading('4. Students'), qSchool,
  pageBreak(),
  heading('5. Unemployed respondents'), qJobSearch,
  pageBreak(),
  heading('6. Advanced conditions'),
  qHousehold, qCar, qTransport, qNickname, qNickReply, qNoNick, qBike, qCarDetails, qTransitNote, qGroupDemo, qNoTransit,
  pageBreak(),
  heading('7. Randomization'), qCuisine, qA1, qA2, qA3, qAfter, noteRandom,
  pageBreak(),
  heading('8. Net Promoter Score'), qNps, qReady,
];

const payload = {
  name: TITLE,
  description: DESCRIPTION,
  questions,
  welcomeTitle: TITLE,
  welcomeMessage: DESCRIPTION,
  welcomeInstructions: 'All respondents are fictional. Try different answers to see termination, skipping and randomization.',
  welcomeButtonText: 'Start survey',
  thankYouTitle: 'Thank you for completing the Phase 2 test survey!',
  thankYouMessage: 'Your response has been submitted successfully.',
  appearance: { progressBar: { enabled: true, position: 'top' } },
};

if (DUMP_PATH) {
  writeFileSync(DUMP_PATH, JSON.stringify(payload));
  console.log(`payload written (${questions.length} blocks)`);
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
  const { SB_EMAIL, SB_PASSWORD, SB_TOKEN, SURVEY_ID } = process.env;
  let token = SB_TOKEN;
  if (!token) {
    if (!SB_EMAIL || !SB_PASSWORD) throw new Error('Set SB_TOKEN (or SB_EMAIL and SB_PASSWORD).');
    token = (await api('/auth/login', { method: 'POST', body: { email: SB_EMAIL, password: SB_PASSWORD } })).token;
  }

  const existing = await api('/surveys', { token });
  const sameTitle = existing.filter((s) => (s.name || s.title) === TITLE);
  let id = SURVEY_ID;
  if (!id) {
    if (sameTitle.length > 0) {
      throw new Error(`A survey titled "${TITLE}" already exists (${sameTitle[0].id}). Re-run with SURVEY_ID=<id> to update only that survey.`);
    }
    id = (await api('/surveys', { method: 'POST', token, body: { name: TITLE } })).id;
  }

  const saved = await api(`/surveys/${id}`, { method: 'PUT', token, body: { ...payload, ...(PUBLISH ? { isPublished: true } : {}) } });
  console.log(JSON.stringify({
    surveyId: id,
    publicCode: saved.publicCode ?? null,
    isPublished: saved.isPublished,
    questionCount: Array.isArray(saved.questions) ? saved.questions.length : null,
  }, null, 2));
};

main().catch((error) => { console.error(String(error.message || error)); process.exit(1); });
