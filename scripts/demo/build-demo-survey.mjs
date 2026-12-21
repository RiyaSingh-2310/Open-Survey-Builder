#!/usr/bin/env node
/**
 * Builds the "Survey Builder – Complete Controls Demonstration" survey through the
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
 *     node scripts/demo/build-demo-survey.mjs [--publish]
 *   (production: API_BASE=https://api-production-ea2740da.up.railway.app/api)
 */
import { randomUUID } from 'node:crypto';

const API_BASE = (process.env.API_BASE || 'http://localhost:3011/api').replace(/\/$/, '');
const TITLE = 'Survey Builder – Complete Controls Demonstration';
const DESCRIPTION =
  'This demonstration survey showcases the available question types, input controls, validation settings, survey navigation, conditional logic, and advanced features supported by our Survey Builder.';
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

// ── Section A — Personal information ─────────────────────────────────────────
const qName = text('shortText', 'text', 'Full Name', { isRequired: true, minLength: 2, maxLength: 100, placeholder: 'Jane Doe' });
const qEmail = text('email', 'email', 'Email Address', { isRequired: true, placeholder: 'name@example.com' });
const qPhone = text('phoneNumber', 'tel', 'Phone Number', { placeholder: '+1 555 010 9999' });
const qAddress = text('longText', 'textarea', 'Residential Address', { maxLength: 500, placeholder: 'Street, city, postal code' });
const qDob = text('date', 'date', 'Date of Birth');
const qContactTime = text('time', 'time', 'Preferred Contact Time');
const qWebsite = text('link', 'url', 'Personal or Professional Website', { placeholder: 'https://example.com' });

// ── Section B — Personal preferences ────────────────────────────────────────
const qAge = choice('multipleChoice', 'multipleChoice', 'What is your age range?',
  ['Below 18', '18–24', '25–34', '35–44', '45–54', '55 and above'], { isRequired: true, badgeType: 'off' });
const noteMinor = note('Thank you for your interest. Respondents under 18 are not eligible for the full survey. Please ask a parent or guardian to complete it with you, or continue to review the controls only.');
const qHobbies = choice('checkboxes', 'checkboxes', 'Which hobbies are you interested in?',
  ['Reading', 'Travelling', 'Photography', 'Sports', 'Music', 'Cooking', 'Gaming', 'Technology', 'Art and Design', 'Other']);
const qHobbyOther = text('shortText', 'text', 'Please specify your hobby', { placeholder: 'Type your hobby' });
const qTechInterest = choice('checkboxes', 'checkboxes', 'Which technology interests you most?',
  ['Artificial intelligence', 'Web development', 'Mobile apps', 'Cloud computing', 'Cybersecurity', 'Data science']);
const qEducation = choice('multipleChoice', 'dropdown', 'What is your highest education level?',
  ['High School', 'Diploma', 'Bachelor’s Degree', 'Master’s Degree', 'Doctorate', 'Other']);
const qTech = choice('checkboxes', 'multiSelect', 'Which programming languages or technologies do you know?',
  ['JavaScript', 'TypeScript', 'React', 'Angular', 'Vue', 'Python', 'Java', 'PHP', 'Other']);

// ── Section C — Numeric and rating controls ──────────────────────────────────
const qYears = text('number', 'number', 'How many years of experience do you have?', { minValue: 0, maxValue: 50, placeholder: 'e.g. 7' });
const qAdvanced = text('longText', 'textarea', 'Describe your most advanced technical project.', { placeholder: 'What did you build and what was your role?' });
const qSkills = base('likert10', {
  blockType: 'linearScale', text: 'How would you rate your technical skills?', scale: 10,
  options: opts(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']),
  scaleLeftLabel: 'Beginner', scaleRightLabel: 'Expert',
});
const qMentor = choice('multipleChoice', 'multipleChoice', 'You have strong, long experience. Would you be open to mentoring others?', ['Yes', 'No', 'Maybe later'], { badgeType: 'off' });
const qBalance = base('likert5', {
  blockType: 'rating', text: 'How satisfied are you with your current work-life balance?', scale: 5,
  customLikertLabels: true,
  options: opts(['Very dissatisfied', 'Dissatisfied', 'Neutral', 'Satisfied', 'Very satisfied']),
});
const qNps = base('likert10', {
  blockType: 'linearScale', text: 'How likely are you to recommend our survey platform to a friend or colleague?',
  scale: 11, customLikertLabels: true,
  options: opts(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10']),
  scaleLeftLabel: 'Not at all likely', scaleRightLabel: 'Extremely likely',
});
const qImprove = text('longText', 'textarea', 'We are sorry the platform did not meet your expectations. What should we improve first?', { placeholder: 'Tell us what went wrong' });
const qFollowUp = choice('multipleChoice', 'multipleChoice', 'May our team contact you to discuss your feedback?', ['Yes', 'No'], { badgeType: 'off' });

// ── Section D — Advanced controls ───────────────────────────────────────────
const qMatrix = base('matrix', {
  blockType: 'matrix', text: 'Rate the following areas:',
  options: opts(['Ease of use', 'Design', 'Performance', 'Navigation', 'Reliability'], 'row'),
  matrixColumns: opts(['Very Poor', 'Poor', 'Average', 'Good', 'Excellent'], 'column'),
});
const qRank = base('ranking', {
  blockType: 'ranking', text: 'Rank your preferred work environments:',
  options: opts(['Work from Home', 'Office', 'Hybrid', 'Flexible Location']),
});
const qUpload = base('fileUpload', { blockType: 'fileUpload', text: 'Upload your profile document.', placeholder: 'PDF, DOCX or image — up to 2 MB' });
const qImagePick = choice('multipleChoice', 'multipleChoice', 'Select your preferred workplace environment.',
  ['Office', 'Home Office', 'Co-working Space'], { badgeType: 'off' });
qImagePick.options[0].media = { type: 'image', url: svg('Office', '#e0ecff', '#1d4ed8') };
qImagePick.options[1].media = { type: 'image', url: svg('Home Office', '#e7f7ec', '#15803d') };
qImagePick.options[2].media = { type: 'image', url: svg('Co-working Space', '#fff1e0', '#c2410c') };
const noteMedia = note('Media demonstration — an embedded video and an audio clip, both rendered by the builder’s Embed and Audio blocks.');
const qEmbed = content('embed', 'embed', 'Demonstration video', { embedUrl: 'https://www.youtube.com/embed/jNQXAC9IVRw' });
const qAudio = content('audio', 'audio', 'Demonstration audio', { mediaUrl: 'https://www.w3schools.com/html/horse.mp3' });

// ── Section E — Long answers and feedback ───────────────────────────────────
const qBackground = text('longText', 'textarea', 'Describe your professional background.', { maxLength: 1000, placeholder: 'Your roles, industries and strengths' });
const qSuggest = text('longText', 'textarea', 'What improvements would you suggest for our survey platform?', { placeholder: 'Optional' });
const qConsent = choice('multipleChoice', 'multipleChoice', 'Do you agree to participate in this survey?', ['Yes', 'No'], { isRequired: true, badgeType: 'off' });
const noteTerminate = note('Thank you for your time. Because you did not agree to participate, we cannot use your answers. Please close this page without submitting.');

// System blocks
const qHidden = base('hiddenField', { blockType: 'hiddenField', text: '', fieldKey: 'source', fieldDefaultValue: 'demo-survey' });
const qCalc = base('calculatedField', { blockType: 'calculatedField', text: '', fieldName: 'balance_score', fieldValueType: 'number', fieldInitialValue: 0 });

// ── Logic ───────────────────────────────────────────────────────────────────
// The logic panel in the editor reads "WHEN <another question> … THEN <another block>", so each rule
// is stored on a normal question that is neither the trigger nor the target. At runtime the rule
// works the same wherever it is stored.
// Rule 1: age below 18 -> eligibility message (stored on the Hobbies question)
setLogic(qHobbies, 'all', [cond(qAge, 'is', ['Below 18'])], [show(noteMinor)]);
// Rule 3: hobbies include Other -> "please specify" text input (stored on Education)
setLogic(qEducation, 'all', [cond(qHobbies, 'isAnyOf', ['Other'])], [show(qHobbyOther)]);
// Rule 2: hobbies include Technology -> technology interests (stored on the technologies question)
setLogic(qTech, 'all', [cond(qHobbies, 'isAnyOf', ['Technology'])], [show(qTechInterest)]);
// Rule 4: experience greater than 5 years -> advanced technical question (stored on skills scale)
setLogic(qSkills, 'all', [numCond(qYears, 'greaterThan', 5)], [show(qAdvanced)]);
// AND test: experience > 5 AND skills rated 8-10 -> mentoring question (stored on work-life rating)
setLogic(qBalance, 'all', [numCond(qYears, 'greaterThan', 5), cond(qSkills, 'isAnyOf', ['8', '9', '10'])], [show(qMentor)]);
// Rule 6: recommendation below 5 -> improvement feedback (stored on the matrix)
setLogic(qMatrix, 'all', [cond(qNps, 'isAnyOf', ['0', '1', '2', '3', '4'])], [show(qImprove)]);
// OR test: low recommendation OR dissatisfied with work-life balance -> contact consent (stored on ranking)
setLogic(qRank, 'any',
  [cond(qNps, 'isAnyOf', ['0', '1', '2', '3', '4']), cond(qBalance, 'isAnyOf', ['Very dissatisfied', 'Dissatisfied'])],
  [show(qFollowUp)]);
// Rule 5: consent = No -> termination message, remaining feedback hidden (emulated termination)
setLogic(qUpload, 'all', [cond(qConsent, 'is', ['No'])], [show(noteTerminate), hide(qBackground), hide(qSuggest)]);
// Calculated field: assign a value when the work-life rating is answered (runtime support verified separately)
setLogic(qImagePick, 'all', [cond(qBalance, 'isNotEmpty')], [
  { id: randomUUID(), type: 'calculate', fieldName: 'balance_score', operator: 'assign', value: 1 },
]);

// Target-only blocks start hidden (show_block targets) — nothing else to configure.

const questions = [
  qHidden, qCalc,
  heading('Section A — Personal Information'),
  qName, qEmail, qPhone, qAddress, qDob, qContactTime, qWebsite,
  pageBreak(),
  heading('Section B — Personal Preferences'),
  qAge, noteMinor, qHobbies, qHobbyOther, qTechInterest, qEducation, qTech,
  pageBreak(),
  heading('Section C — Numeric and Rating Controls'),
  qYears, qAdvanced, qSkills, qMentor, qBalance, qNps, qImprove, qFollowUp,
  pageBreak(),
  heading('Section D — Advanced Question Controls'),
  qMatrix, qRank, qUpload, qImagePick, noteMedia, qEmbed, qAudio,
  pageBreak(),
  heading('Section E — Long Answers and Feedback'),
  qBackground, qSuggest, qConsent, noteTerminate,
];

const payload = {
  name: TITLE,
  description: DESCRIPTION,
  questions,
  welcomeTitle: 'Survey Builder – Complete Controls Demonstration',
  welcomeMessage: 'See every question type, validation rule and logic feature in one survey.',
  welcomeInstructions: 'It takes about 5 minutes. Use Continue to move between sections.',
  welcomeButtonText: 'Start survey',
  thankYouTitle: 'Thank you for completing our demonstration survey!',
  thankYouMessage: 'Your response has been submitted successfully. We appreciate your time and feedback.',
  appearance: { progressBar: { enabled: true, position: 'bottom' } },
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
