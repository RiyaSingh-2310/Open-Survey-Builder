#!/usr/bin/env node
/**
 * PHASE 1: Builds "Open Survey Builder – Complete Controls Demo" through the
 * real, authenticated Open Survey Builder API (the same endpoints the editor uses).
 *
 * Safety:
 *  - Creates a NEW survey (POST /surveys). It never edits another survey.
 *  - If a survey with the same title already exists for the account it stops, unless
 *    SURVEY_ID is passed explicitly (then only that survey is updated).
 *  - Credentials are read from the environment and are never printed or stored.
 *
 * Usage:
 *   API_BASE=http://localhost:3011/api SB_EMAIL=... SB_PASSWORD=... \
 *     node scripts/demo/build-phase1-demo-survey.mjs [--publish]
 *   (production: API_BASE=https://api-production-ea2740da.up.railway.app/api)
 */
import { randomUUID } from 'node:crypto';

const API_BASE = (process.env.API_BASE || 'http://localhost:3011/api').replace(/\/$/, '');
const TITLE = 'Open Survey Builder – Complete Controls Demo';
const DESCRIPTION =
  'Explore different question types, answer formats, validation rules, conditional questions and survey navigation through this interactive demonstration.';
const PUBLISH = process.argv.includes('--publish');

// ── helpers that mirror src/features/survey-editor/lib/editor-blocks.ts ──────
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
const hide = (target) => ({ id: randomUUID(), type: 'hide_block', targetId: target.id });
const setLogic = (question, match, conditions, actions) => {
  question.logic = { enabled: true, match, conditions, actions };
};

const svg = (label, bg, fg) => {
  const markup =
    `<svg xmlns='http://www.w3.org/2000/svg' width='480' height='320' viewBox='0 0 480 320'>` +
    `<rect width='480' height='320' fill='${bg}'/><rect x='60' y='190' width='360' height='16' rx='8' fill='${fg}' opacity='.35'/>` +
    `<rect x='150' y='90' width='180' height='100' rx='10' fill='${fg}' opacity='.8'/>` +
    `<text x='240' y='260' font-family='Arial' font-size='28' text-anchor='middle' fill='${fg}'>${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(markup)}`;
};

// ── Page 1 — Personal information ───────────────────────────────────────────
const qName = text('shortText', 'text', 'Full name', { isRequired: true, minLength: 2, maxLength: 100, placeholder: 'Jane Doe' });
const qEmail = text('email', 'email', 'Email address', { isRequired: true, placeholder: 'name@example.com' });
const qPhone = text('phoneNumber', 'tel', 'Phone number', { placeholder: '+1 555 010 9999' });
const qAddress = text('longText', 'textarea', 'Residential address', { maxLength: 500, placeholder: 'Street, city, postal code' });
const qAge = choice('multipleChoice', 'multipleChoice', 'What is your age range?',
  ['Below 18', '18–24', '25–34', '35–44', '45–54', '55 and above'], { isRequired: true, badgeType: 'off' });
const noteMinor = note('Eligibility notice: respondents under 18 are not eligible for the full survey. You may continue to review the controls, but please ask a parent or guardian before submitting any personal information.');
const qDob = text('date', 'date', 'Date of birth');
const qMeetingTime = text('time', 'time', 'Preferred meeting time');
const qWebsite = text('link', 'url', 'Personal website', { placeholder: 'https://example.com' });

// ── Page 2 — Preferences ────────────────────────────────────────────────────
const qHobbies = choice('checkboxes', 'checkboxes', 'Which hobbies are you interested in?',
  ['Reading', 'Travelling', 'Photography', 'Sports', 'Music', 'Cooking', 'Gaming', 'Technology', 'Other']);
const qHobbyOther = text('shortText', 'text', 'Please specify your other hobby', { isRequired: true, placeholder: 'Type your hobby' });
const qTechInterest = choice('multipleChoice', 'multipleChoice', 'Which technology area interests you most?',
  ['Artificial intelligence', 'Web development', 'Mobile apps', 'Cloud computing', 'Cybersecurity', 'Data science'], { badgeType: 'off' });
const qEducation = choice('multipleChoice', 'dropdown', 'What is your highest education level?',
  ['High school', 'Diploma', 'Bachelor’s degree', 'Master’s degree', 'Doctorate', 'Other']);
const qTech = choice('checkboxes', 'multiSelect', 'Which technologies do you prefer to work with?',
  ['JavaScript', 'TypeScript', 'React', 'Python', 'Java', 'SQL', 'Other']);
const qYears = text('number', 'number', 'How many years of experience do you have?', { minValue: 0, maxValue: 50, placeholder: 'e.g. 7' });
const qAdvanced = text('longText', 'textarea', 'You have more than 5 years of experience. Describe your most advanced technical project.', { placeholder: 'What did you build and what was your role?' });

// ── Page 3 — Ratings and advanced controls ──────────────────────────────────
const qSkills = base('likert10', {
  blockType: 'linearScale', text: 'How would you rate your technical skills?', scale: 10,
  options: opts(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']),
  scaleLeftLabel: 'Beginner', scaleRightLabel: 'Expert',
});
const qRating = base('likert5', {
  blockType: 'rating', text: 'How would you rate your overall experience with the platform?', scale: 5, isRequired: true,
  options: opts(['1', '2', '3', '4', '5']),
});
// NPS: the builder has no dedicated NPS block; an 11-point (0–10) linear scale is the closest real control.
const qNps = base('likert10', {
  blockType: 'linearScale', text: 'How likely are you to recommend this platform to a friend or colleague?',
  scale: 11, customLikertLabels: true,
  options: opts(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10']),
  scaleLeftLabel: 'Not at all likely', scaleRightLabel: 'Extremely likely',
});
const qImprove = text('longText', 'textarea', 'Your recommendation score is below 5. What should we improve first?', { isRequired: true, placeholder: 'Tell us what went wrong' });
const qMatrix = base('matrix', {
  blockType: 'matrix', text: 'Rate the platform features:',
  options: opts(['Ease of use', 'Question types', 'Conditional logic', 'Reporting', 'Sharing options'], 'row'),
  matrixColumns: opts(['Very poor', 'Poor', 'Average', 'Good', 'Excellent'], 'column'),
});
const qRank = base('ranking', {
  blockType: 'ranking', text: 'Rank your preferred work environments:',
  options: opts(['Work from home', 'Office', 'Hybrid', 'Co-working space']),
});
const qMentor = choice('multipleChoice', 'multipleChoice', 'You are highly skilled and experienced. Would you be open to mentoring others?', ['Yes', 'No', 'Maybe later'], { badgeType: 'off' });
const qContactOk = choice('multipleChoice', 'multipleChoice', 'You gave a low score. May our team contact you to discuss your feedback?', ['Yes', 'No'], { badgeType: 'off' });

// ── Page 4 — Files, images and media ────────────────────────────────────────
const qUpload = base('fileUpload', { blockType: 'fileUpload', text: 'Upload your profile document.', placeholder: 'PDF, DOCX or image — up to 2 MB' });
const qImagePick = choice('multipleChoice', 'multipleChoice', 'Select your preferred workspace.',
  ['Office', 'Home office', 'Co-working space'], { badgeType: 'off' });
qImagePick.options[0].media = { type: 'image', url: svg('Office', '#e0ecff', '#1d4ed8') };
qImagePick.options[1].media = { type: 'image', url: svg('Home office', '#e7f7ec', '#15803d') };
qImagePick.options[2].media = { type: 'image', url: svg('Co-working space', '#fff1e0', '#c2410c') };
const noteMedia = note('Media demonstration — the builder’s Embed block (video) and Audio block are shown below.');
const qEmbed = content('embed', 'embed', 'Demonstration video', { embedUrl: 'https://www.youtube.com/embed/jNQXAC9IVRw' });
const qAudio = content('audio', 'audio', 'Demonstration audio', { mediaUrl: 'https://www.w3schools.com/html/horse.mp3' });

// ── Page 5 — Feedback and consent ───────────────────────────────────────────
const qBackground = text('longText', 'textarea', 'Describe your professional background.', { maxLength: 1000, placeholder: 'Your roles, industries and strengths' });
const qSuggest = text('longText', 'textarea', 'What improvements would you suggest?', { placeholder: 'Optional' });
const qConsent = choice('multipleChoice', 'multipleChoice', 'Do you agree to participate in this survey?', ['Yes', 'No'], { isRequired: true, badgeType: 'off' });
const noteTerminate = note('You chose not to participate. Your answers cannot be submitted. Please close this page or change your answer to Yes to continue.');

// ── Logic ───────────────────────────────────────────────────────────────────
// The editor's logic panel stores a rule on a block that is neither the trigger nor the target,
// so each rule is attached to a neighbouring question. Runtime behaviour is identical.
// R1  age below 18 -> eligibility notice                     (stored on Q hobbies)
setLogic(qHobbies, 'all', [cond(qAge, 'is', ['Below 18'])], [show(noteMinor)]);
// R2  hobbies include Other -> "specify hobby" text input    (stored on education)
setLogic(qEducation, 'all', [cond(qHobbies, 'isAnyOf', ['Other'])], [show(qHobbyOther)]);
// R3  hobbies include Technology -> technology follow-up     (stored on multi-select)
setLogic(qTech, 'all', [cond(qHobbies, 'isAnyOf', ['Technology'])], [show(qTechInterest)]);
// R4  experience > 5 years -> advanced experience question   (stored on skills scale)
setLogic(qSkills, 'all', [numCond(qYears, 'greaterThan', 5)], [show(qAdvanced)]);
// R5  recommendation below 5 -> improvement feedback         (stored on matrix)
setLogic(qMatrix, 'all', [cond(qNps, 'isAnyOf', ['0', '1', '2', '3', '4'])], [show(qImprove)]);
// AND experience > 5 AND skills 8-10 -> mentoring question   (stored on rating)
setLogic(qRating, 'all', [numCond(qYears, 'greaterThan', 5), cond(qSkills, 'isAnyOf', ['8', '9', '10'])], [show(qMentor)]);
// OR  recommendation below 5 OR overall rating 1-2 -> contact consent (stored on ranking)
setLogic(qRank, 'any',
  [cond(qNps, 'isAnyOf', ['0', '1', '2', '3', '4']), cond(qRating, 'isAnyOf', ['1', '2'])],
  [show(qContactOk)]);
// R6  consent = No -> message + completion disabled          (stored on suggestions)
setLogic(qSuggest, 'all', [cond(qConsent, 'is', ['No'])], [show(noteTerminate), { id: randomUUID(), type: 'disable_completion' }]);

const questions = [
  heading('Personal information'),
  qName, qEmail, qPhone, qAddress, qAge, noteMinor, qDob, qMeetingTime, qWebsite,
  pageBreak(),
  heading('Preferences'),
  qHobbies, qHobbyOther, qTechInterest, qEducation, qTech, qYears, qAdvanced,
  pageBreak(),
  heading('Ratings and advanced controls'),
  qSkills, qRating, qNps, qImprove, qMatrix, qRank, qMentor, qContactOk,
  pageBreak(),
  heading('Files, images and media'),
  qUpload, qImagePick, noteMedia, qEmbed, qAudio,
  pageBreak(),
  heading('Feedback and consent'),
  qBackground, qSuggest, qConsent, noteTerminate,
];

const payload = {
  name: TITLE,
  description: DESCRIPTION,
  questions,
  welcomeTitle: TITLE,
  welcomeMessage: DESCRIPTION,
  welcomeInstructions: 'It takes about 5 minutes. Use Next and Previous to move between the five sections.',
  welcomeButtonText: 'Start survey',
  thankYouTitle: 'Thank you for completing the demo survey!',
  thankYouMessage: 'Your response has been submitted successfully.',
  appearance: { progressBar: { enabled: true, position: 'top' } },
};

// ── API calls ───────────────────────────────────────────────────────────────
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
    if (!SB_EMAIL || !SB_PASSWORD) throw new Error('Set SB_EMAIL and SB_PASSWORD (or SB_TOKEN).');
    token = (await api('/auth/login', { method: 'POST', body: { email: SB_EMAIL, password: SB_PASSWORD } })).token;
  }

  const existing = await api('/surveys', { token });
  const sameTitle = existing.filter((s) => (s.name || s.title) === TITLE);
  let id = SURVEY_ID;
  if (!id) {
    if (sameTitle.length > 0) {
      throw new Error(`A survey titled "${TITLE}" already exists (${sameTitle[0].id}). Re-run with SURVEY_ID=<id> to update only that survey.`);
    }
    const created = await api('/surveys', { method: 'POST', token, body: { name: TITLE } });
    id = created.id;
  }

  const update = { ...payload, ...(PUBLISH ? { isPublished: true } : {}) };
  const saved = await api(`/surveys/${id}`, { method: 'PUT', token, body: update });
  console.log(JSON.stringify({
    surveyId: id,
    publicCode: saved.publicCode ?? null,
    isPublished: saved.isPublished,
    questionCount: Array.isArray(saved.questions) ? saved.questions.length : null,
  }, null, 2));
};

main().catch((error) => { console.error(String(error.message || error)); process.exit(1); });
