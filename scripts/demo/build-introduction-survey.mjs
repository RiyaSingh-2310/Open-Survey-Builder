#!/usr/bin/env node
/**
 * Builds the "Introduction" survey through the real, authenticated Open Survey Builder API (the same
 * endpoints the editor uses): every supported question type, validation, show/hide + skip logic and the
 * three early-exit result pages (screen-out, over quota, quality check), plus the progress bar.
 *
 * Not supported by this app (and so not included): Payment and reCAPTCHA blocks (need provider integrations).
 *
 * Safety:
 *  - Creates a NEW survey (POST /surveys). It never edits another survey.
 *  - If a survey titled "Introduction" already exists it stops, unless SURVEY_ID is passed (updates only that one).
 *  - Credentials/tokens are read from the environment and are never printed or stored.
 *  - Nothing is committed, pushed or deployed by this script.
 *
 * Usage (production API shown; use http://localhost:3011/api for a local copy):
 *   API_BASE=https://api-production-ea2740da.up.railway.app/api SB_EMAIL=... SB_PASSWORD=... \
 *     node scripts/demo/build-introduction-survey.mjs --publish
 *   (or SB_TOKEN=<jwt> instead of SB_EMAIL / SB_PASSWORD)
 *   node scripts/demo/build-introduction-survey.mjs --dump payload.json   # only writes the payload (no network)
 */
import { writeFileSync } from 'node:fs';

const API_BASE = (process.env.API_BASE || 'http://localhost:3011/api').replace(/\/$/, '');
const TITLE = 'Introduction';
const PUBLISH = process.argv.includes('--publish');
const dumpIndex = process.argv.indexOf('--dump');
const DUMP_PATH = dumpIndex >= 0 ? process.argv[dumpIndex + 1] : null;

// Builds the payload of the "Introduction" survey (same JSON shape the editor saves).
let n = 0;
const id = (p) => `${p}-${++n}`;
const opts = (list) => list.map(([oid, text]) => ({ id: oid, text }));
const base = (type, o) => ({ id: id(type), type, text: '', description: '', isRequired: false, options: [], ...o });
const cond = (questionId, operator, ...values) => ({ id: id('c'), questionId, operator, values });
const rule = (conditions, actions, match = 'all') => ({ enabled: true, match, conditions, actions });
const term = (outcome, title, message) => ({ id: id('a'), type: 'terminate_survey', outcome, title, message });
const content = (kind, text, extra = {}) => base('content', { blockType: kind === 'text' ? 'textBlock' : kind, contentKind: kind, text, ...extra });
const pageBreak = () => content('pageBreak', 'Next page');
const textQ = (blockType, inputType, text, extra = {}) => base('text', { blockType, inputType, text, ...extra });

function buildIntroduction() {
  n = 0;
  const q = {};
  const questions = [];
  const add = (key, question) => { q[key] = question; questions.push(question); return question; };

  // ───────── Section A — Welcome & eligibility
  add('h_a', content('heading1', 'Section A · About you'));
  add('t_a', content('text', 'This short survey shows every question type and every end screen of Open Survey Builder. It takes about five minutes and your answers are saved if you refresh the page.'));
  add('name', textQ('shortText', 'text', 'What is your full name?', { isRequired: true, minLength: 2, maxLength: 80, placeholder: 'Jane Doe' }));
  add('email', textQ('email', 'email', 'What is your e-mail address?', { isRequired: true, placeholder: 'name@example.com', description: 'Used only for this demo. Must be a valid e-mail address.' }));
  add('age', base('multipleChoice', {
    blockType: 'multipleChoice', text: 'How old are you?', isRequired: true,
    description: 'Choose "Under 18" to see the screen-out (Survey Terminated) page.',
    options: opts([['age-u18', 'Under 18'], ['age-18', '18 – 24'], ['age-25', '25 – 34'], ['age-35', '35 or older']]),
    logic: null,
  }));
  add('segment', base('multipleChoice', {
    blockType: 'dropdown', text: 'Which customer segment describes you best?', isRequired: true,
    description: 'Choose "Enterprise (quota full)" to see the Over Quota page.',
    options: opts([['seg-ent-full', 'Enterprise (quota full)'], ['seg-startup', 'Startup'], ['seg-student', 'Student'], ['seg-other', 'Other']]),
  }));
  add('segment_other', textQ('shortText', 'text', 'Please tell us which segment', { isRequired: true, placeholder: 'Your segment' }));
  add('consent', base('multipleChoice', {
    blockType: 'multipleChoice', text: 'Do you agree to take part in this demo survey?', isRequired: true,
    options: opts([['consent-yes', 'Yes, I agree'], ['consent-no', 'No, I do not agree']]),
  }));
  // Rules: age -> screen-out, segment -> over quota, "Other" segment follow-up, consent gate.
  q.age.logic = rule([cond(q.age.id, 'is', 'age-u18')], [term('terminated', 'Not eligible', 'Thank you for your interest. This survey is only open to people aged 18 and over.')]);
  q.segment.logic = rule([cond(q.segment.id, 'is', 'seg-ent-full')], [term('over_quota', 'Quota reached', 'Thank you for your interest. We have already received all the responses we need for the Enterprise segment.')]);
  // "Other" follow-up: shown only for the Other segment (rule carried by the e-mail block, which sits earlier on the page).
  q.segment_other.isVisible = false;
  q.email.logic = rule([cond(q.segment.id, 'is', 'seg-other')], [{ id: id('a'), type: 'show_block', targetId: q.segment_other.id }]);
  q.consent.logic = rule([cond(q.consent.id, 'is', 'consent-no')], [{ id: id('a'), type: 'disable_completion' }]);

  questions.push(pageBreak());

  // ───────── Section B — Text & number inputs
  add('h_b', content('heading1', 'Section B · Text and number inputs'));
  add('long', textQ('longText', 'textarea', 'Describe yourself in a few sentences', { isRequired: true, minLength: 10, maxLength: 300, placeholder: 'At least 10 characters, at most 300.' }));
  add('number', textQ('number', 'number', 'How many surveys have you answered this year?', { isRequired: true, minValue: 0, maxValue: 500, placeholder: '0 – 500' }));
  add('phone', textQ('phoneNumber', 'tel', 'Phone number (optional)', { placeholder: '+1 555 000 0000' }));
  add('link', textQ('link', 'url', 'Link to your website or profile (optional)', { placeholder: 'https://example.com' }));
  add('date', textQ('date', 'date', 'What is your next birthday?', { isRequired: true }));
  add('time', textQ('time', 'time', 'At what time of day do you usually answer surveys?'));
  questions.push(content('divider', ''));

  questions.push(pageBreak());

  // ───────── Section C — Choices, logic and skipping
  add('h_c', content('heading1', 'Section C · Choice questions and logic'));
  add('tools', base('multipleChoice', {
    blockType: 'multipleChoice', text: 'Do you use survey tools often?', isRequired: true,
    description: 'Answer "No, rarely" to skip Section D and jump to Section E.',
    options: opts([['tools-yes', 'Yes, often'], ['tools-no', 'No, rarely']]),
  }));
  add('drop', base('multipleChoice', {
    blockType: 'dropdown', text: 'Which device do you use most for surveys?', isRequired: true,
    options: opts([['dev-phone', 'Phone'], ['dev-laptop', 'Laptop'], ['dev-tablet', 'Tablet']]),
  }));
  add('multi', base('checkboxes', {
    blockType: 'checkboxes', text: 'Which of these features have you used? (pick up to 3)', isRequired: true, maxSelections: 3,
    options: opts([['f-logic', 'Conditional logic'], ['f-quota', 'Quotas'], ['f-export', 'CSV export'], ['f-theme', 'Custom themes'], ['f-share', 'Share links']]),
  }));
  add('multisel', base('checkboxes', {
    blockType: 'multiSelect', text: 'Which topics interest you?',
    options: opts([['t-ux', 'User research'], ['t-hr', 'HR & people'], ['t-edu', 'Education'], ['t-mkt', 'Marketing']]),
  }));
  add('other_detail', textQ('longText', 'textarea', 'Tell us more about your interest in marketing', { placeholder: 'Shown only when you pick "Marketing" above.' }));
  // Show/hide logic: the follow-up appears only when "Marketing" is ticked.
  q.multisel.logic = rule([cond(q.multisel.id, 'isAnyOf', 't-mkt')], [{ id: id('a'), type: 'show_block', targetId: q.other_detail.id }]);
  q.other_detail.isVisible = false;
  q.tools.logic = rule([cond(q.tools.id, 'is', 'tools-no')], [{ id: id('a'), type: 'jump_to_block', targetId: 'PLACEHOLDER_E' }]);

  questions.push(pageBreak());

  // ───────── Section D — Rating, ranking, matrix
  add('h_d', content('heading1', 'Section D · Ratings, ranking and matrix'));
  add('rating', base('likert5', { blockType: 'rating', text: 'How would you rate this survey so far?', isRequired: true, scale: 5,
    options: opts([['r1', 'Very poor'], ['r2', 'Poor'], ['r3', 'Fair'], ['r4', 'Good'], ['r5', 'Excellent']]) }));
  add('scale', base('likert10', { blockType: 'linearScale', text: 'How easy was it to answer? (1 = very hard, 10 = very easy)', isRequired: true, scale: 10,
    options: opts(Array.from({ length: 10 }, (_, i) => [`s${i + 1}`, String(i + 1)])) }));
  add('nps', base('nps', { blockType: 'nps', text: 'How likely are you to recommend Open Survey Builder to a friend or colleague?', isRequired: true,
    scale: 11, scaleStart: 0, scaleEnd: 10, scaleLeftLabel: 'Not at all likely', scaleRightLabel: 'Extremely likely',
    options: Array.from({ length: 11 }, (_, i) => ({ id: `nps-${i}`, text: String(i) })),
    npsFollowUp: { enabled: true, required: false, detractorPrompt: 'What went wrong?', passivePrompt: 'What would make it a 9 or 10?', promoterPrompt: 'What do you like most?' } }));
  add('rank', base('ranking', { blockType: 'ranking', text: 'Rank these features from most to least important', isRequired: true,
    options: opts([['k-speed', 'Speed'], ['k-logic', 'Logic and branching'], ['k-design', 'Design'], ['k-privacy', 'Privacy']]) }));
  add('matrix', base('matrix', { blockType: 'matrix', text: 'Rate each part of the experience', isRequired: true,
    options: opts([['m-build', 'Building a survey'], ['m-answer', 'Answering a survey'], ['m-results', 'Reading results']]),
    matrixColumns: opts([['mc-poor', 'Poor'], ['mc-avg', 'Average'], ['mc-great', 'Great']]) }));

  questions.push(pageBreak());

  // ───────── Section E — Advanced blocks, media and quality check
  add('h_e', content('heading1', 'Section E · Advanced blocks and quality check'));
  add('label_e', content('label', 'MEDIA BLOCKS'));
  add('image', content('image', 'Open Survey Builder logo placeholder', { mediaUrl: 'https://open-survey-builder.vercel.app/placeholder.svg' }));
  add('video', content('video', 'Sample video (silent)', { mediaUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4' }));
  add('audio', content('audio', 'Sample audio', { mediaUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3' }));
  questions.push(content('divider', ''));
  add('file', base('fileUpload', { blockType: 'fileUpload', text: 'Upload a screenshot or document (optional)', placeholder: 'Drop a file here or click to browse' }));
  add('sign', base('signature', { blockType: 'signature', text: 'Sign to confirm your answers (optional)', placeholder: 'Sign here' }));
  add('hidden', base('hiddenField', { blockType: 'hiddenField', text: '', fieldKey: 'source', fieldDefaultValue: 'introduction' }));
  add('calc', base('calculatedField', { blockType: 'calculatedField', text: '', fieldName: 'score', fieldValueType: 'number', fieldInitialValue: 0 }));
  add('attention', base('likert5', { blockType: 'rating', text: 'Quality check: please select "Good" so we know you are paying attention.', isRequired: true, scale: 5,
    description: 'Choose anything other than "Good" to see the Quality Termination page.',
    options: opts([['a1', 'Very poor'], ['a2', 'Poor'], ['a3', 'Fair'], ['a4', 'Good'], ['a5', 'Excellent']]) }));
  q.attention.logic = rule([cond(q.attention.id, 'isNotEmpty'), cond(q.attention.id, 'isNot', 'a4')], [term('quality', 'Quality check not passed', 'Your answer to the attention check did not match the instruction, so we have ended the survey. Thank you for your time.')]);
  q.rating.logic = rule([cond(q.rating.id, 'isAnyOf', 'r4', 'r5')], [{ id: id('a'), type: 'calculate', fieldName: 'score', operator: 'add', value: 1 }]);

  questions.push(pageBreak());

  // ───────── Section F — Wrap up
  add('h_f', content('heading1', 'Section F · Wrap up'));
  add('feedback', textQ('longText', 'textarea', 'Anything else you would like to tell us?', { maxLength: 500, placeholder: 'Optional' }));
  add('followup', base('multipleChoice', { blockType: 'multipleChoice', text: 'May we contact you about this feedback?', isRequired: true,
    options: opts([['fu-yes', 'Yes'], ['fu-no', 'No']]) }));

  // Resolve "skip to Section E" target (first block after Section D's page).
  q.tools.logic.actions[0].targetId = q.h_e.id;

  q.segment_other.text = 'You chose "Other": which segment is it?';
  q.segment_other.isRequired = true;

  return {
    name: TITLE,
    description: 'A guided tour of every question type, validation rule, branching option and result page in Open Survey Builder.',
    questions,
    welcomeTitle: 'Welcome to the Introduction survey',
    welcomeMessage: 'A guided tour of every question type, logic rule and result page.',
    welcomeInstructions: 'Takes about five minutes. Your answers are saved automatically, so you can refresh the page at any time and continue where you left off.',
    welcomeButtonText: 'Start the survey',
    thankYouTitle: '',
    thankYouMessage: '',
    thankYouButtonText: '',
    redirectUrl: '',
    hiddenFields: [{ id: 'hf-source', key: 'source', defaultValue: 'introduction', allowQueryOverride: true }],
    computedFields: [{ id: 'cf-score', name: 'score', valueType: 'number', initialValue: 0 }],
    appearance: { progressBar: { enabled: true, position: 'top' }, layout: { width: 'standard', showProductBranding: true } },
    settings: { locale: 'en', behavior: { saveLocalDraft: true, capturePartialSubmissions: true } },
    seo: { title: 'Introduction survey', description: 'Try every question type of Open Survey Builder.', indexable: false },
  };
}

const payload = buildIntroduction();

if (DUMP_PATH) {
  writeFileSync(DUMP_PATH, JSON.stringify(payload));
  console.log(`payload written (${payload.questions.length} blocks)`);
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

  const { name: _name, ...fields } = payload;
  const saved = await api(`/surveys/${id}`, { method: 'PUT', token, body: { ...fields, ...(PUBLISH ? { isPublished: true } : {}) } });
  console.log(JSON.stringify({
    surveyId: id,
    publicCode: saved.publicCode ?? null,
    isPublished: saved.isPublished,
    questionCount: Array.isArray(saved.questions) ? saved.questions.length : null,
  }, null, 2));
};

main().catch((error) => { console.error(String(error.message || error)); process.exit(1); });
