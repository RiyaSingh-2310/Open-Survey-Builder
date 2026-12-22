#!/usr/bin/env node
/**
 * Generates the ten "Demo NN – …" questionnaires (same JSON shape the editor saves) for the live demo workspace.
 *
 *   node scripts/demo/build-live-demo-workspace.mjs --dump <dir>     writes <dir>/demo-01.json … demo-10.json (no network)
 *
 * The payloads are then sent through the authenticated production API (POST /surveys, PUT /surveys/:id) from the
 * signed-in browser session; credentials are never read, printed or stored by this script.
 */
import { mkdirSync, writeFileSync } from 'node:fs';

// ───────────────────────────── tiny builder ─────────────────────────────
const TEST_NOTE = 'Responses are anonymous and used only for this product research demo.';

function makeSurvey(slug, meta) {
  let n = 0;
  const questions = [];
  const map = {};
  const nid = (p) => `${slug}-${p}-${++n}`;
  const opts = (key, labels) => labels.map((text, i) => ({ id: `${key}-o${i + 1}`, text }));
  const base = (type, key, o) => {
    const q = { id: nid(key || type), type, text: '', description: '', isRequired: false, options: [], isVisible: true, ...o };
    if (key) { if (map[key]) throw new Error(`duplicate key ${key}`); map[key] = q; }
    questions.push(q);
    return q;
  };
  const optId = (key, label) => {
    const q = map[key];
    const f = q.options.find((o) => o.text === label);
    if (!f) throw new Error(`option "${label}" not found on ${key}`);
    return f.id;
  };
  const cond = ([key, op, ...vals]) => ({
    id: nid('c'), questionId: map[key].id, operator: op,
    values: vals.map((v) => (typeof v === 'number' ? String(v) : (map[key].options.some((o) => o.text === v) ? optId(key, v) : v))),
  });
  const pending = [];
  const setRule = (host, when, makeActions, match = 'all') => pending.push(() => {
    if (map[host].logic) throw new Error(`rule already on ${host}`);
    map[host].logic = { enabled: true, match, conditions: when.map(cond), actions: makeActions() };
  });
  const api = {
    q: map,
    h: (text, key) => base('content', key || null, { blockType: 'heading1', contentKind: 'heading1', text }),
    note: (text) => base('content', null, { blockType: 'textBlock', contentKind: 'text', text }),
    pb: () => base('content', null, { blockType: 'pageBreak', contentKind: 'pageBreak', text: 'Next page' }),
    short: (key, text, o = {}) => base('text', key, { blockType: 'shortText', inputType: 'text', text, ...o }),
    long: (key, text, o = {}) => base('text', key, { blockType: 'longText', inputType: 'textarea', text, maxLength: 1000, ...o }),
    num: (key, text, o = {}) => base('text', key, { blockType: 'number', inputType: 'number', text, ...o }),
    email: (key, text, o = {}) => base('text', key, { blockType: 'email', inputType: 'email', text, placeholder: 'name@example.com', ...o }),
    date: (key, text, o = {}) => base('text', key, { blockType: 'date', inputType: 'date', text, ...o }),
    single: (key, text, labels, o = {}) => base('multipleChoice', key, { blockType: 'multipleChoice', text, options: opts(key, labels), badgeType: 'off', ...o }),
    yn: (key, text, o = {}) => base('multipleChoice', key, { blockType: 'multipleChoice', text, options: opts(key, ['Yes', 'No']), badgeType: 'off', ...o }),
    drop: (key, text, labels, o = {}) => base('multipleChoice', key, { blockType: 'dropdown', text, options: opts(key, labels), ...o }),
    multi: (key, text, labels, o = {}) => base('checkboxes', key, { blockType: 'checkboxes', text, options: opts(key, labels), ...o }),
    stars: (key, text, o = {}) => base('likert5', key, { blockType: 'rating', text, scale: 5, options: opts(key, ['1', '2', '3', '4', '5']), ...o }),
    likert: (key, text, o = {}) => base('likert5', key, {
      blockType: 'linearScale', text, scale: 5, customLikertLabels: true,
      options: opts(key, ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree']), ...o,
    }),
    scale10: (key, text, left, right, o = {}) => base('likert10', key, {
      blockType: 'linearScale', text, scale: 10, options: opts(key, Array.from({ length: 10 }, (_, i) => String(i + 1))),
      scaleLeftLabel: left, scaleRightLabel: right, ...o,
    }),
    nps: (key, text, o = {}) => base('nps', key, {
      blockType: 'nps', text, scale: 11, scaleStart: 0, scaleEnd: 10, scaleLeftLabel: 'Not at all likely', scaleRightLabel: 'Extremely likely',
      options: Array.from({ length: 11 }, (_, i) => ({ id: `${key}-o${i}`, text: String(i) })),
      npsFollowUp: { enabled: true, required: false, detractorPrompt: 'What went wrong?', passivePrompt: 'What would make it a 9 or 10?', promoterPrompt: 'What do you like most?' }, ...o,
    }),
    matrix: (key, text, rows, cols, o = {}) => base('matrix', key, {
      blockType: 'matrix', text, options: rows.map((t, i) => ({ id: `${key}-r${i + 1}`, text: t })),
      matrixColumns: cols.map((t, i) => ({ id: `${key}-c${i + 1}`, text: t })), ...o,
    }),
    rank: (key, text, labels, o = {}) => base('ranking', key, { blockType: 'ranking', text, options: opts(key, labels), ...o }),
    // logic: the rule is stored on `host` (any question); `when` = [[key, operator, ...labelsOrNumbers], …]
    hidden: (...keys) => keys.forEach((k) => { map[k].isVisible = false; }),
    show: (host, when, targets, match) => setRule(host, when, () => targets.map((t) => ({ id: nid('a'), type: 'show_block', targetId: map[t].id })), match),
    skipTo: (host, when, target, match) => setRule(host, when, () => [{ id: nid('a'), type: 'jump_to_block', targetId: map[target].id }], match),
    end: (host, when, title, message, outcome = 'terminated', match) =>
      setRule(host, when, () => [{ id: nid('a'), type: 'terminate_survey', outcome, title, message }], match),
  };
  api.build = () => { pending.forEach((f) => f()); return {
    name: meta.name,
    description: meta.description,
    questions,
    welcomeTitle: meta.welcomeTitle,
    welcomeMessage: meta.welcomeMessage,
    welcomeInstructions: `${meta.time} ${TEST_NOTE}`,
    welcomeButtonText: 'Start survey',
    thankYouTitle: meta.thanks,
    thankYouMessage: meta.thanksMessage,
    thankYouButtonText: '',
    redirectUrl: '',
    appearance: { progressBar: { enabled: true, position: 'top' }, layout: { width: 'standard', showProductBranding: true } },
    settings: { locale: 'en', behavior: { saveLocalDraft: true, capturePartialSubmissions: true } },
    seo: { title: meta.name, description: meta.description, indexable: false },
  }; };
  return api;
}

const AGE = ['Under 18', '18–24', '25–34', '35–44', '45–54', '55 and above'];
const SAT5 = ['Very dissatisfied', 'Dissatisfied', 'Neutral', 'Satisfied', 'Very satisfied'];
const IMP5 = ['Not important', 'Slightly important', 'Moderately important', 'Very important', 'Extremely important'];
const NOTE_AGE = ['Thank you for your interest', 'This survey is open to people aged 18 and over. Thank you for your time.'];

// ───────────────────────────── 01 Introduction ─────────────────────────────
function s01() {
  const s = makeSurvey('d01', {
    name: 'Demo 01 – Introduction & General Information',
    description: 'A short personal introduction covering demographics, lifestyle and everyday preferences.',
    welcomeTitle: 'Introduction & General Information',
    welcomeMessage: 'Help us get to know you: who you are, how you live and what you prefer.',
    time: 'Takes about 5 minutes.',
    thanks: 'Thank you for introducing yourself!',
    thanksMessage: 'Your answers have been submitted. They help us design surveys that fit real people.',
  });
  s.h('Section A · About you');
  s.note('This survey collects general background information. You can skip any optional question.');
  s.yn('consent', 'Do you agree to take part in this survey?', { isRequired: true, description: 'Your answers are anonymous.' });
  s.short('name', 'What is your name?', { isRequired: true, minLength: 2, maxLength: 80, placeholder: 'First name is enough' });
  s.email('email', 'What is your email address? (optional)', { description: 'Only needed if you want to receive a summary of the results.' });
  s.drop('age', 'What is your age group?', AGE, { isRequired: true });
  s.single('gender', 'How do you identify? (optional)', ['Female', 'Male', 'Non-binary', 'Prefer not to say']);
  s.short('city', 'Which city and country do you live in?', { isRequired: true, maxLength: 80, placeholder: 'e.g. Pune, India' });
  s.drop('education', 'What is your highest level of education?', ['School', 'Diploma', 'Bachelor’s degree', 'Master’s degree', 'Doctorate', 'Other'], { isRequired: true });
  s.single('work', 'Which best describes your current situation?', ['Student', 'Employed full-time', 'Employed part-time', 'Self-employed', 'Not working', 'Retired'], { isRequired: true });
  s.short('study', 'What are you studying?', { isRequired: true, maxLength: 100 });
  s.drop('industry', 'Which industry do you work in?', ['Technology', 'Finance', 'Healthcare', 'Education', 'Retail & e-commerce', 'Manufacturing', 'Government', 'Creative & media', 'Other'], { isRequired: true });
  s.hidden('study', 'industry');
  s.end('consent', [['consent', 'is', 'No']], 'Participation declined', 'You chose not to take part, so nothing has been recorded. Thank you for your time.');
  s.end('age', [['age', 'is', 'Under 18']], ...NOTE_AGE);
  s.show('city', [['work', 'is', 'Student']], ['study']);
  s.show('education', [['work', 'isAnyOf', 'Employed full-time', 'Employed part-time', 'Self-employed']], ['industry']);
  s.pb();
  s.h('Section B · Lifestyle');
  s.num('household', 'How many people live in your household (including you)?', { isRequired: true, minValue: 1, maxValue: 15, placeholder: '1 – 15' });
  s.multi('freetime', 'How do you usually spend your free time?', ['Reading', 'Sports or fitness', 'Travel', 'Cooking', 'Gaming', 'Music', 'Movies and streaming', 'Socialising', 'Volunteering', 'Other'], { isRequired: true });
  s.short('freetime_other', 'Please tell us your other activity', { isRequired: true, maxLength: 80 });
  s.hidden('freetime_other');
  s.show('freetime', [['freetime', 'isAnyOf', 'Other']], ['freetime_other']);
  s.single('exercise', 'How often do you exercise?', ['Daily', '3–5 times a week', '1–2 times a week', 'Rarely', 'Never'], { isRequired: true });
  s.multi('barrier', 'What stops you from exercising more?', ['Lack of time', 'Cost', 'Health reasons', 'Low motivation', 'No suitable facilities'], { isRequired: true });
  s.hidden('barrier');
  s.show('exercise', [['exercise', 'isAnyOf', 'Rarely', 'Never']], ['barrier']);
  s.num('sleep', 'On average, how many hours do you sleep each night?', { isRequired: true, minValue: 3, maxValue: 14, placeholder: '3 – 14' });
  s.drop('diet', 'Which best describes your diet?', ['No restrictions', 'Vegetarian', 'Eggetarian', 'Vegan', 'Other']);
  s.single('online', 'How many hours a day do you spend online for non-work reasons?', ['Less than 1 hour', '1–3 hours', '3–5 hours', 'More than 5 hours']);
  s.pb();
  s.h('Section C · Preferences and opinions');
  s.rank('shop', 'Rank how you prefer to shop, from most to least preferred', ['Online marketplaces', 'Brand websites', 'Local shops', 'Shopping malls', 'Social media']);
  s.matrix('importance', 'How important is each of these when you choose a product?', ['Price', 'Quality', 'Brand reputation', 'Customer reviews', 'Delivery speed'], IMP5, { isRequired: true });
  s.likert('novelty', 'I like to try new products before other people do.', { isRequired: true });
  s.stars('balance', 'How satisfied are you with your work–life balance?', { isRequired: true });
  s.scale10('digital', 'How comfortable are you with digital services such as apps, online banking and shopping?', 'Not comfortable', 'Very comfortable', { isRequired: true });
  s.long('more', 'Is there anything else you would like us to know about you? (optional)', { placeholder: 'Optional' });
  return s.build();
}

// ───────────────────────────── 02 Bank cards ─────────────────────────────
function s02() {
  const s = makeSurvey('d02', {
    name: 'Demo 02 – Bank Cards & Financial Services',
    description: 'Debit and credit card usage, banking preferences, card benefits, spending habits and satisfaction.',
    welcomeTitle: 'Bank Cards & Financial Services',
    welcomeMessage: 'Tell us how you use your cards and what you expect from your bank.',
    time: 'Takes about 6 minutes.',
    thanks: 'Thank you for sharing your banking experience!',
    thanksMessage: 'Your answers have been submitted and will help improve card and banking services.',
  });
  s.h('Section A · Your cards');
  s.note('This survey is for people who hold a bank card. We never ask for card numbers, PINs or account details.');
  s.yn('hascard', 'Do you currently hold at least one debit or credit card?', { isRequired: true });
  s.drop('age', 'What is your age group?', AGE, { isRequired: true });
  s.multi('cards', 'Which types of card do you hold?', ['Debit card', 'Credit card', 'Prepaid card', 'Forex / travel card', 'Business card'], { isRequired: true });
  s.drop('bank', 'Which type of bank is your primary bank?', ['Public sector bank', 'Private sector bank', 'Foreign bank', 'Small finance bank', 'Digital-only bank', 'Cooperative bank'], { isRequired: true });
  s.single('tenure', 'How long have you banked with your primary bank?', ['Less than 1 year', '1–3 years', '3–7 years', 'More than 7 years'], { isRequired: true });
  s.single('debitfreq', 'How often do you use your main card?', ['Daily', 'Several times a week', 'Weekly', 'Monthly', 'Rarely'], { isRequired: true });
  s.end('hascard', [['hascard', 'is', 'No']], 'Survey not applicable', 'This survey is for bank card holders, so we have ended it here. Thank you for your time.');
  s.end('age', [['age', 'is', 'Under 18']], ...NOTE_AGE);
  s.pb();
  s.h('Section B · Spending habits');
  s.multi('where', 'Where do you most often pay with a card?', ['Groceries', 'Dining out', 'Online shopping', 'Fuel', 'Travel and bookings', 'Bills and utilities', 'ATM withdrawals', 'Subscriptions'], { isRequired: true });
  s.drop('spend', 'About how much do you spend on cards in a typical month?', ['Under ₹5,000', '₹5,000 – ₹20,000', '₹20,000 – ₹50,000', '₹50,000 – ₹1,00,000', 'Above ₹1,00,000'], { isRequired: true });
  s.rank('paymode', 'Rank your preferred ways to pay, from most to least preferred', ['Card (tap or swipe)', 'UPI', 'Net banking', 'Cash', 'Digital wallets']);
  s.yn('payfull', 'Do you pay your credit card bill in full every month?', { isRequired: true });
  s.single('carry', 'What is the main reason you carry a balance?', ['Cash-flow timing', 'Large purchase on EMI', 'Unexpected expense', 'I forget the due date', 'Other'], { isRequired: true });
  s.hidden('payfull', 'carry');
  s.show('where', [['cards', 'isAnyOf', 'Credit card']], ['payfull']);
  s.show('payfull', [['payfull', 'is', 'No']], ['carry']);
  s.pb();
  s.h('Section C · Benefits and satisfaction');
  s.multi('benefits', 'Which card benefits matter most to you? (choose up to 3)', ['Cashback', 'Reward points', 'Airport lounge access', 'Fuel surcharge waiver', 'No-cost EMI', 'Low or no annual fee', 'Travel insurance', 'Contactless payments'], { isRequired: true, maxSelections: 3 });
  s.matrix('sat', 'How satisfied are you with each of the following?', ['Application and onboarding', 'Mobile app', 'Customer support', 'Fees and charges', 'Fraud protection'], SAT5, { isRequired: true });
  s.likert('worth', 'The rewards on my card are worth the fees I pay.', { isRequired: true });
  s.stars('overall', 'Overall, how satisfied are you with your primary bank?', { isRequired: true });
  s.nps('nps', 'How likely are you to recommend your primary bank to a friend or colleague?', { isRequired: true });
  s.yn('fraud', 'Have you ever had an unauthorised card transaction?', { isRequired: true });
  s.single('fraudres', 'How was it resolved?', ['Quickly and fully', 'Slowly but fully', 'Partly', 'Not resolved', 'Still in progress'], { isRequired: true });
  s.hidden('fraudres');
  s.show('fraud', [['fraud', 'is', 'Yes']], ['fraudres']);
  s.single('switch', 'Do you plan to change your bank or main card in the next 12 months?', ['Definitely', 'Probably', 'Not sure', 'Probably not', 'Definitely not'], { isRequired: true });
  s.multi('switchwhy', 'What would be the main reasons?', ['Better rewards', 'Lower fees', 'Poor service', 'Better app', 'Move or job change'], { isRequired: true });
  s.hidden('switchwhy');
  s.show('switch', [['switch', 'isAnyOf', 'Definitely', 'Probably']], ['switchwhy']);
  s.long('ideas', 'What one change would most improve your banking experience? (optional)');
  return s.build();
}

// ───────────────────────────── 03 Clothing ─────────────────────────────
function s03() {
  const s = makeSurvey('d03', {
    name: 'Demo 03 – Clothing & Fashion',
    description: 'Preferences and shopping habits for T-shirts, pants, shirts, trousers and jackets.',
    welcomeTitle: 'Clothing & Fashion',
    welcomeMessage: 'Share your preferences for T-shirts, pants, shirts, trousers and jackets.',
    time: 'Takes about 6 minutes.',
    thanks: 'Thank you for helping us understand your style!',
    thanksMessage: 'Your answers have been submitted. They will help brands design better fits and fabrics.',
  });
  const five = ['T-shirts', 'Pants', 'Shirts', 'Trousers', 'Jackets'];
  s.h('Section A · What you buy');
  s.note('This survey covers five product categories only: T-shirts, pants (jeans, chinos, casual pants), shirts, trousers (formal and tailored) and jackets.');
  s.multi('bought', 'Which of these have you bought in the last 12 months?', [...five, 'None of these'], { isRequired: true });
  s.drop('age', 'What is your age group?', AGE, { isRequired: true });
  s.single('for', 'Who do you mainly shop for?', ['Myself', 'My family', 'Gifts for others'], { isRequired: true });
  s.drop('most', 'Which of the five do you buy most often?', five, { isRequired: true });
  s.end('bought', [['bought', 'is', 'None of these']], 'Survey not applicable', 'This survey is for people who bought at least one of these items in the past year. Thank you for your time.');
  s.end('age', [['age', 'is', 'Under 18']], ...NOTE_AGE);
  s.pb();
  s.h('Section B · Fit, fabric and style');
  s.matrix('fit', 'Which fit do you prefer for each item?', five, ['Slim', 'Regular', 'Relaxed or loose', 'No preference'], { isRequired: true });
  s.multi('fabric', 'Which fabrics do you prefer?', ['Cotton', 'Linen', 'Denim', 'Polyester blends', 'Wool or knit', 'Leather or faux leather', 'Stretch fabrics', 'Performance (dry-fit) fabrics'], { isRequired: true });
  s.multi('tee', 'Which T-shirt styles do you buy?', ['Crew neck', 'Polo', 'V-neck', 'Oversized', 'Graphic or printed'], { isRequired: true });
  s.multi('pants', 'Which pants styles do you buy?', ['Jeans', 'Chinos', 'Cargo pants', 'Joggers', 'Shorts-length pants'], { isRequired: true });
  s.multi('shirt', 'Which shirt styles do you buy?', ['Formal plain', 'Formal checked or striped', 'Casual', 'Linen', 'Printed'], { isRequired: true });
  s.multi('trouser', 'Which trouser styles do you buy?', ['Flat-front', 'Pleated', 'Tapered', 'Straight cut', 'Wide-leg'], { isRequired: true });
  s.multi('jacket', 'Which jacket types do you buy?', ['Denim', 'Bomber', 'Leather or faux leather', 'Puffer', 'Blazer-style', 'Windcheater'], { isRequired: true });
  s.hidden('tee', 'pants', 'shirt', 'trouser', 'jacket');
  s.show('for', [['bought', 'isAnyOf', 'T-shirts']], ['tee']);
  s.show('most', [['bought', 'isAnyOf', 'Pants']], ['pants']);
  s.show('fit', [['bought', 'isAnyOf', 'Shirts']], ['shirt']);
  s.show('fabric', [['bought', 'isAnyOf', 'Trousers']], ['trouser']);
  s.show('colours', [['bought', 'isAnyOf', 'Jackets']], ['jacket']);
  s.multi('colours', 'Which colours do you buy most?', ['Black', 'White', 'Navy', 'Grey', 'Beige or khaki', 'Olive', 'Blue or denim', 'Bright colours', 'Patterns and prints'], { isRequired: true });
  s.multi('brands', 'Which brands do you buy from?', ['Levi’s', 'H&M', 'Zara', 'Uniqlo', 'Allen Solly', 'Van Heusen', 'Peter England', 'U.S. Polo Assn.', 'Roadster', 'Other'], { isRequired: true });
  s.short('brand_other', 'Which other brand?', { isRequired: true, maxLength: 60 });
  s.hidden('brand_other');
  s.show('brands', [['brands', 'isAnyOf', 'Other']], ['brand_other']);
  s.pb();
  s.h('Section C · Price and shopping habits');
  s.matrix('price', 'What do you usually pay for one item?', five, ['Under ₹500', '₹500 – ₹1,000', '₹1,000 – ₹2,500', '₹2,500 – ₹5,000', 'Above ₹5,000'], { isRequired: true });
  s.multi('where', 'Where do you usually shop?', ['Brand stores', 'Malls', 'Online marketplaces', 'Brand websites', 'Local markets', 'Outlet stores'], { isRequired: true });
  s.single('freq', 'How often do you buy clothes from these five categories?', ['Every month', 'Every 2–3 months', 'Twice a year', 'Once a year'], { isRequired: true });
  s.rank('drivers', 'Rank what influences your purchase, from most to least', ['Price', 'Fit', 'Brand', 'Fabric quality', 'Reviews', 'Latest trends']);
  s.likert('sale', 'I mostly buy clothes when they are on sale.', { isRequired: true });
  s.yn('returned', 'Have you returned a clothing item in the last year?', { isRequired: true });
  s.multi('returnwhy', 'Why did you return it?', ['Wrong size or fit', 'Fabric quality', 'Colour differed from the photo', 'Damaged item', 'Changed my mind'], { isRequired: true });
  s.hidden('returnwhy');
  s.show('returned', [['returned', 'is', 'Yes']], ['returnwhy']);
  s.stars('fitsat', 'How satisfied are you with the fit of the clothes you buy?', { isRequired: true });
  s.likert('durable', 'The clothes I buy last as long as I expect.', { isRequired: true });
  s.nps('nps', 'How likely are you to recommend your favourite clothing brand to a friend?', { isRequired: true });
  s.long('wish', 'What do you wish clothing brands did better? (optional)');
  return s.build();
}

// ───────────────────────────── 04 Real estate ─────────────────────────────
function s04() {
  const s = makeSurvey('d04', {
    name: 'Demo 04 – Real Estate & Housing',
    description: 'Property preferences, budget, locality, amenities and buying versus renting.',
    welcomeTitle: 'Real Estate & Housing',
    welcomeMessage: 'Tell us what you look for in a home and a neighbourhood.',
    time: 'Takes about 7 minutes.',
    thanks: 'Thank you for sharing your housing preferences!',
    thanksMessage: 'Your answers have been submitted and will help shape better housing options.',
  });
  s.h('Section A · Your housing plans');
  s.note('This survey is for anyone planning to buy or rent a home in the next five years.');
  s.single('plan', 'Which best describes your plans?', ['I want to buy within 12 months', 'I want to buy in 1–3 years', 'I rent now and plan to keep renting', 'I plan to rent in future', 'I am not planning to buy or rent'], { isRequired: true });
  s.single('now', 'Where do you live now?', ['In my own home', 'In a rented home', 'With family', 'Company accommodation', 'Hostel or paying guest'], { isRequired: true });
  s.short('city', 'Which city are you looking in?', { isRequired: true, maxLength: 60 });
  s.drop('age', 'What is your age group?', AGE, { isRequired: true });
  s.num('household', 'How many people will live in the home?', { isRequired: true, minValue: 1, maxValue: 15 });
  s.end('plan', [['plan', 'is', 'I am not planning to buy or rent']], 'Survey not applicable', 'This survey is for people planning to buy or rent a home, so we have ended it here. Thank you for your time.');
  s.end('age', [['age', 'is', 'Under 18']], ...NOTE_AGE);
  s.pb();
  s.h('Section B · The home you want');
  s.single('type', 'Which would you prefer: an apartment or an independent house?', ['Apartment', 'Independent house or villa', 'Builder floor', 'No preference'], { isRequired: true });
  s.multi('why', 'What are the main reasons for your choice?', ['Security', 'Privacy', 'Space', 'Shared amenities', 'Lower maintenance', 'Investment value', 'Garden or terrace'], { isRequired: true });
  s.single('bhk', 'How many bedrooms do you need?', ['1', '2', '3', '4 or more'], { isRequired: true });
  s.drop('buybudget', 'What is your budget to buy?', ['Under ₹40 lakh', '₹40 – ₹80 lakh', '₹80 lakh – ₹1.5 crore', '₹1.5 – ₹3 crore', 'Above ₹3 crore'], { isRequired: true });
  s.single('finance', 'How will you mainly pay for it?', ['Home loan', 'Savings', 'Family support', 'A mix of these'], { isRequired: true });
  s.drop('rentbudget', 'What is your monthly rent budget?', ['Under ₹10,000', '₹10,000 – ₹20,000', '₹20,000 – ₹40,000', '₹40,000 – ₹80,000', 'Above ₹80,000'], { isRequired: true });
  s.single('furnish', 'What furnishing do you prefer when renting?', ['Unfurnished', 'Semi-furnished', 'Fully furnished'], { isRequired: true });
  s.hidden('buybudget', 'finance', 'rentbudget', 'furnish');
  s.show('type', [['plan', 'isAnyOf', 'I want to buy within 12 months', 'I want to buy in 1–3 years']], ['buybudget', 'finance']);
  s.show('why', [['plan', 'isAnyOf', 'I rent now and plan to keep renting', 'I plan to rent in future']], ['rentbudget', 'furnish']);
  s.pb();
  s.h('Section C · Locality and amenities');
  s.rank('locality', 'Rank what matters most in a neighbourhood', ['Safety', 'Close to work', 'Good schools', 'Public transport', 'Hospitals', 'Markets and shops', 'Green and quiet']);
  s.single('commute', 'What is the longest commute you would accept?', ['Under 15 minutes', '15–30 minutes', '30–60 minutes', 'More than an hour'], { isRequired: true });
  s.multi('amenities', 'Which amenities do you want?', ['Parking', 'Gym', 'Swimming pool', 'Power backup', '24×7 security', 'Lift', 'Park or play area', 'Clubhouse', 'Pet-friendly rules', 'EV charging'], { isRequired: true });
  s.matrix('factors', 'How important is each of these to you?', ['Natural light and ventilation', 'Quiet surroundings', 'Water supply', 'Internet connectivity', 'Resale value'], IMP5, { isRequired: true });
  s.pb();
  s.h('Section D · Buying versus renting');
  s.likert('invest', 'Buying a home is a better long-term investment than renting.', { isRequired: true });
  s.multi('worry', 'What worries you most about finding a home?', ['Brokerage fees', 'Hidden charges', 'Builder delays', 'Legal paperwork', 'Loan approval', 'Finding a trustworthy landlord'], { isRequired: true });
  s.stars('homesat', 'How satisfied are you with your current home?', { isRequired: true });
  s.scale10('locsat', 'How likely are you to recommend your current locality to a friend?', 'Not likely', 'Very likely', { isRequired: true });
  s.long('wish', 'What is the one thing you cannot compromise on in a home? (optional)');
  return s.build();
}

// ───────────────────────────── 05 Cosmetics ─────────────────────────────
function s05() {
  const s = makeSurvey('d05', {
    name: 'Demo 05 – Cosmetics & Makeup',
    description: 'Skincare and makeup habits, product and brand preferences, pricing, ingredients and satisfaction.',
    welcomeTitle: 'Cosmetics & Makeup',
    welcomeMessage: 'Tell us how you care for your skin and what makeup you use.',
    time: 'Takes about 6 minutes.',
    thanks: 'Thank you for sharing your beauty routine!',
    thanksMessage: 'Your answers have been submitted and will help brands develop better products.',
  });
  s.h('Section A · About you and your skin');
  s.note('This survey is for people who use skincare or makeup products. Nothing here is medical advice.');
  s.yn('uses', 'Do you use skincare or makeup products?', { isRequired: true });
  s.drop('age', 'What is your age group?', AGE, { isRequired: true });
  s.single('skin', 'Which best describes your skin type?', ['Dry', 'Oily', 'Combination', 'Normal', 'Sensitive', 'Not sure'], { isRequired: true });
  s.multi('concerns', 'Which skin concerns do you have?', ['Acne', 'Pigmentation', 'Dryness', 'Dark circles', 'Fine lines', 'Sensitivity', 'Dullness', 'None'], { isRequired: true });
  s.end('uses', [['uses', 'is', 'No']], 'Survey not applicable', 'This survey is for people who use skincare or makeup, so we have ended it here. Thank you for your time.');
  s.end('age', [['age', 'is', 'Under 18']], ...NOTE_AGE);
  s.pb();
  s.h('Section B · Skincare routine');
  s.multi('steps', 'Which skincare steps are part of your routine?', ['Cleanser', 'Moisturiser', 'Sunscreen', 'Serum', 'Toner', 'Face mask', 'Eye cream', 'Exfoliator'], { isRequired: true });
  s.single('routine', 'How often do you follow your skincare routine?', ['Morning and night', 'Once a day', 'A few times a week', 'Rarely'], { isRequired: true });
  s.single('makeup', 'How often do you wear makeup?', ['Every day', 'A few times a week', 'Only for occasions', 'Rarely', 'Never'], { isRequired: true });
  s.skipTo('makeup', [['makeup', 'is', 'Never']], 'h_ingredients');
  s.pb();
  s.h('Section C · Makeup preferences');
  s.multi('products', 'Which makeup products do you use?', ['Foundation', 'Concealer', 'Lipstick', 'Kajal or eyeliner', 'Mascara', 'Blush', 'Highlighter', 'Eyeshadow', 'Setting spray'], { isRequired: true });
  s.multi('brands', 'Which brands do you buy?', ['Lakmé', 'Maybelline', 'L’Oréal Paris', 'MAC', 'Nykaa', 'Sugar', 'Mamaearth', 'The Ordinary', 'Cetaphil', 'Other'], { isRequired: true });
  s.single('finish', 'Which finish do you prefer?', ['Matte', 'Dewy', 'Natural', 'Glossy', 'No preference']);
  s.pb();
  s.h('Section D · Ingredients, price and satisfaction', 'h_ingredients');
  s.matrix('ingredients', 'How important is each of these when you choose a product?', ['Natural or organic', 'Fragrance-free', 'Dermatologist tested', 'Cruelty-free', 'Vegan', 'SPF protection', 'Paraben and sulphate free'], IMP5, { isRequired: true });
  s.yn('reaction', 'Have you ever had a reaction (rash or breakout) to a cosmetic product?', { isRequired: true });
  s.multi('reactwhich', 'Which kind of product caused it?', ['Cleanser', 'Moisturiser', 'Sunscreen', 'Foundation', 'Lip product', 'Eye makeup', 'Not sure'], { isRequired: true });
  s.yn('derm', 'Did you consult a dermatologist?', { isRequired: true });
  s.hidden('reactwhich', 'derm');
  s.show('reaction', [['reaction', 'is', 'Yes']], ['reactwhich', 'derm']);
  s.single('spend', 'How much do you spend on cosmetics each month?', ['Under ₹500', '₹500 – ₹1,500', '₹1,500 – ₹3,000', '₹3,000 – ₹6,000', 'Above ₹6,000'], { isRequired: true });
  s.likert('value', 'Higher-priced products are usually better for my skin.', { isRequired: true });
  s.multi('channel', 'Where do you buy cosmetics?', ['Brand stores', 'Pharmacies', 'Beauty retailers', 'Online marketplaces', 'Brand websites', 'Salons'], { isRequired: true });
  s.single('buyfreq', 'How often do you buy new products?', ['Every month', 'Every 2–3 months', 'Twice a year', 'Once a year'], { isRequired: true });
  s.rank('influence', 'Rank what influences your choice most', ['Ingredients', 'Reviews', 'Dermatologist advice', 'Social media creators', 'Price', 'Brand']);
  s.stars('sat', 'How satisfied are you with the products you use now?', { isRequired: true });
  s.nps('nps', 'How likely are you to recommend your favourite brand to a friend?', { isRequired: true });
  s.long('wish', 'What would you like cosmetics brands to improve? (optional)');
  return s.build();
}

// ───────────────────────────── 06 Brands ─────────────────────────────
function s06() {
  const s = makeSurvey('d06', {
    name: 'Demo 06 – Brands & Consumer Products',
    description: 'Brand awareness, loyalty, product preferences, purchase decisions and customer experience.',
    welcomeTitle: 'Brands & Consumer Products',
    welcomeMessage: 'Tell us which brands you know, buy and trust.',
    time: 'Takes about 6 minutes.',
    thanks: 'Thank you for sharing your brand opinions!',
    thanksMessage: 'Your answers have been submitted and will help brands understand their customers.',
  });
  const brands = ['Nike', 'Adidas', 'Samsung', 'Sony', 'Nestlé', 'Amul', 'Dove', 'Tata', 'Colgate', 'Levi’s'];
  s.h('Section A · Awareness');
  s.note('This survey asks about well-known consumer brands. There are no right or wrong answers.');
  s.multi('cats', 'Which product categories do you buy regularly?', ['Personal care', 'Home cleaning', 'Packaged food', 'Beverages', 'Electronics and appliances', 'Apparel and footwear', 'None of these'], { isRequired: true });
  s.end('cats', [['cats', 'is', 'None of these']], 'Survey not applicable', 'This survey is for people who regularly buy consumer products, so we have ended it here. Thank you for your time.');
  s.drop('age', 'What is your age group?', AGE, { isRequired: true });
  s.end('age', [['age', 'is', 'Under 18']], ...NOTE_AGE);
  s.short('top', 'Which brand comes to mind first when you think of everyday products? (optional)', { maxLength: 60 });
  s.multi('aware', 'Which of these brands have you heard of?', [...brands, 'None of these'], { isRequired: true });
  s.multi('bought', 'Which of these have you bought in the last 6 months?', brands, { isRequired: true });
  s.hidden('bought');
  s.show('aware', [['aware', 'isNotAnyOf', 'None of these']], ['bought']);
  s.pb();
  s.h('Section B · Loyalty and decisions');
  s.single('loyal', 'How often do you buy the same brand again?', ['Always', 'Most of the time', 'Sometimes', 'Rarely', 'Never'], { isRequired: true });
  s.single('switch', 'Would you switch if a competing brand were 20% cheaper?', ['Yes, immediately', 'Probably', 'Only if quality is the same', 'No'], { isRequired: true });
  s.likert('trust', 'I trust well-known brands more than new ones.', { isRequired: true });
  s.likert('pay', 'I am willing to pay more for a brand I trust.', { isRequired: true });
  s.matrix('drivers', 'How much does each factor influence your purchase?', ['Price', 'Quality', 'Brand name', 'Reviews', 'Packaging', 'Recommendations'], IMP5, { isRequired: true });
  s.rank('sources', 'Rank where you learn about new products', ['Friends and family', 'Social media', 'Online reviews', 'In-store displays', 'TV and ads', 'Search engines']);
  s.single('decide', 'How long do you usually take to decide on a purchase?', ['Minutes', 'A day', 'A few days', 'A week or more']);
  pbAndExperience(s);
  return s.build();
}
function pbAndExperience(s) {
  s.pb();
  s.h('Section C · Customer experience');
  s.yn('contacted', 'Have you contacted a brand’s customer care in the last year?', { isRequired: true });
  s.stars('care', 'How satisfied were you with the help you received?', { isRequired: true });
  s.single('solved', 'Was your issue resolved?', ['Yes, fully', 'Partly', 'No'], { isRequired: true });
  s.hidden('care', 'solved');
  s.show('contacted', [['contacted', 'is', 'Yes']], ['care', 'solved']);
  s.stars('exp', 'Overall, how would you rate your experience with the brands you buy?', { isRequired: true });
  s.nps('nps', 'How likely are you to recommend your most-used brand to a friend?', { isRequired: true });
  s.long('wish', 'What should brands do better? (optional)');
}

// ───────────────────────────── 07 Mobile phones ─────────────────────────────
function s07() {
  const s = makeSurvey('d07', {
    name: 'Demo 07 – Mobile Phones & Technology',
    description: 'Smartphone brands, features, performance, camera, battery, pricing and purchase intentions.',
    welcomeTitle: 'Mobile Phones & Technology',
    welcomeMessage: 'Tell us about the phone you use and what you want in your next one.',
    time: 'Takes about 6 minutes.',
    thanks: 'Thank you for sharing your smartphone experience!',
    thanksMessage: 'Your answers have been submitted and will help shape better phones.',
  });
  s.h('Section A · Your phone');
  s.note('This survey is for people who use a smartphone.');
  s.yn('owns', 'Do you currently use a smartphone?', { isRequired: true });
  s.end('owns', [['owns', 'is', 'No']], 'Survey not applicable', 'This survey is for smartphone users, so we have ended it here. Thank you for your time.');
  s.drop('age', 'What is your age group?', AGE, { isRequired: true });
  s.end('age', [['age', 'is', 'Under 18']], ...NOTE_AGE);
  s.drop('brand', 'Which brand is your current phone?', ['Apple', 'Samsung', 'Xiaomi or Redmi', 'OnePlus', 'Realme', 'Vivo', 'Oppo', 'Google Pixel', 'Motorola', 'Nothing', 'Other'], { isRequired: true });
  s.single('age_phone', 'How long have you used this phone?', ['Less than 1 year', '1–2 years', '2–3 years', 'More than 3 years'], { isRequired: true });
  s.single('paid', 'How much did you pay for it?', ['Under ₹10,000', '₹10,000 – ₹20,000', '₹20,000 – ₹40,000', '₹40,000 – ₹70,000', 'Above ₹70,000'], { isRequired: true });
  s.num('screen', 'On average, how many hours a day do you use your phone?', { isRequired: true, minValue: 0, maxValue: 24, placeholder: '0 – 24' });
  s.pb();
  s.h('Section B · Features and performance');
  s.matrix('features', 'How important is each feature when choosing a phone?', ['Camera quality', 'Battery life', 'Processor performance', 'Display', 'Software updates', 'Design and build', 'Storage', '5G support'], IMP5, { isRequired: true });
  s.rank('top', 'Rank these from most to least important', ['Camera', 'Battery', 'Performance', 'Display', 'Price']);
  s.multi('camera', 'What do you mainly use your camera for?', ['Casual photos', 'Videos', 'Social media', 'Scanning documents', 'Night photography', 'Portraits'], { isRequired: true });
  s.single('battery', 'How long does your battery last on a typical day?', ['Under 6 hours', '6–10 hours', '10–14 hours', 'More than 14 hours'], { isRequired: true });
  s.likert('smooth', 'My phone runs apps and games smoothly.', { isRequired: true });
  s.multi('issues', 'Which problems have you faced in the last year?', ['Overheating', 'Battery drain', 'Lag or freezing', 'Storage full', 'Poor camera in low light', 'Software bugs', 'None'], { isRequired: true });
  s.single('fix', 'What did you do about it?', ['Ignored it', 'Reset or updated the phone', 'Visited a service centre', 'Replaced the phone'], { isRequired: true });
  s.hidden('fix');
  s.show('issues', [['issues', 'isNotAnyOf', 'None']], ['fix']);
  s.stars('sat', 'Overall, how satisfied are you with your phone?', { isRequired: true });
  s.pb();
  s.h('Section C · Your next phone');
  s.single('intent', 'Do you plan to buy a new phone in the next 12 months?', ['Definitely', 'Probably', 'Not sure', 'Probably not', 'Definitely not'], { isRequired: true });
  s.skipTo('intent', [['intent', 'isAnyOf', 'Probably not', 'Definitely not']], 'h_final');
  s.pb();
  s.h('Section C2 · What you would buy');
  s.drop('budget', 'What is your budget?', ['Under ₹15,000', '₹15,000 – ₹30,000', '₹30,000 – ₹50,000', '₹50,000 – ₹80,000', 'Above ₹80,000'], { isRequired: true });
  s.multi('consider', 'Which brands would you consider?', ['Apple', 'Samsung', 'Xiaomi or Redmi', 'OnePlus', 'Realme', 'Vivo', 'Oppo', 'Google Pixel', 'Motorola', 'Nothing'], { isRequired: true });
  s.yn('foldable', 'Would you consider a foldable phone?', { isRequired: true });
  s.pb();
  s.h('Section D · Final thoughts', 'h_final');
  s.nps('nps', 'How likely are you to recommend your current phone brand to a friend?', { isRequired: true });
  s.long('wish', 'What is the one feature you wish phones had? (optional)');
  return s.build();
}

// ───────────────────────────── 08 Watches ─────────────────────────────
function s08() {
  const s = makeSurvey('d08', {
    name: 'Demo 08 – Watches',
    description: 'Smartwatches and traditional watches: brands, design, features, pricing and buying preferences.',
    welcomeTitle: 'Watches',
    welcomeMessage: 'Tell us about the watch on your wrist, or the one you would like to buy.',
    time: 'Takes about 5 minutes.',
    thanks: 'Thank you for sharing your watch preferences!',
    thanksMessage: 'Your answers have been submitted and will help watchmakers design better products.',
  });
  s.h('Section A · Do you wear a watch?');
  s.drop('age', 'What is your age group?', AGE, { isRequired: true });
  s.end('age', [['age', 'is', 'Under 18']], ...NOTE_AGE);
  s.single('type', 'Which watch do you wear most often?', ['Smartwatch', 'Traditional analog watch', 'Digital (non-smart) watch', 'Both smart and traditional', 'I do not wear a watch'], { isRequired: true });
  s.skipTo('type', [['type', 'is', 'I do not wear a watch']], 'h_buy');
  s.pb();
  s.h('Section B · Your watch');
  s.multi('brands', 'Which brands do you own?', ['Apple', 'Samsung', 'Fitbit', 'Garmin', 'Noise', 'boAt', 'Casio', 'Titan', 'Fossil', 'Seiko', 'Luxury brand (Rolex, Omega, etc.)', 'Other'], { isRequired: true });
  s.single('wear', 'How often do you wear it?', ['Every day', 'Most days', 'Occasionally', 'Rarely'], { isRequired: true });
  s.multi('smartfeat', 'Which smartwatch features do you use?', ['Fitness tracking', 'Notifications', 'Calls', 'Payments', 'Sleep tracking', 'Heart rate or ECG', 'GPS', 'Music control'], { isRequired: true });
  s.single('strap', 'Which strap do you prefer on a traditional watch?', ['Metal bracelet', 'Leather', 'Silicone', 'Fabric (NATO)'], { isRequired: true });
  s.drop('size', 'Which case size do you prefer?', ['Under 36 mm', '36–40 mm', '40–44 mm', 'Over 44 mm', 'No preference']);
  s.hidden('smartfeat', 'strap');
  s.show('wear', [['type', 'isAnyOf', 'Smartwatch', 'Both smart and traditional']], ['smartfeat']);
  s.show('size', [['type', 'isAnyOf', 'Traditional analog watch', 'Digital (non-smart) watch', 'Both smart and traditional']], ['strap']);
  s.matrix('design', 'How important is each of these when choosing a watch?', ['Dial style', 'Strap', 'Case size', 'Brand heritage', 'Water resistance', 'Battery life', 'Price'], IMP5, { isRequired: true });
  s.likert('style', 'A watch is a style statement for me.', { isRequired: true });
  s.stars('sat', 'How satisfied are you with your current watch?', { isRequired: true });
  s.pb();
  s.h('Section C · Pricing and buying', 'h_buy');
  s.single('paid', 'What is the most you would pay for a watch?', ['Under ₹2,000', '₹2,000 – ₹5,000', '₹5,000 – ₹15,000', '₹15,000 – ₹40,000', 'Above ₹40,000'], { isRequired: true });
  s.multi('channel', 'Where would you buy a watch?', ['Brand stores', 'Watch showrooms', 'Online marketplaces', 'Brand websites', 'Duty-free shops'], { isRequired: true });
  s.rank('influence', 'Rank what influences your choice most', ['Design', 'Brand', 'Features', 'Price', 'Reviews', 'Warranty']);
  s.single('intent', 'Do you plan to buy a watch in the next 12 months?', ['Definitely', 'Probably', 'Not sure', 'Probably not', 'Definitely not'], { isRequired: true });
  s.multi('kind', 'What kind of watch would you buy?', ['Smartwatch', 'Fitness band', 'Analog watch', 'Digital watch', 'Luxury watch'], { isRequired: true });
  s.hidden('kind');
  s.show('intent', [['intent', 'isAnyOf', 'Definitely', 'Probably']], ['kind']);
  s.nps('nps', 'How likely are you to recommend your favourite watch brand to a friend?', { isRequired: true });
  s.long('wish', 'What would make you buy a watch more often? (optional)');
  return s.build();
}

// ───────────────────────────── 09 Apple ─────────────────────────────
function s09() {
  const s = makeSurvey('d09', {
    name: 'Demo 09 – Apple Products & Ecosystem',
    description: 'iPhone, MacBook, iPad, Apple Watch and AirPods: ecosystem experience, loyalty and purchase intentions.',
    welcomeTitle: 'Apple Products & Ecosystem',
    welcomeMessage: 'Tell us how you use Apple products, and how well they work together.',
    time: 'Takes about 6 minutes.',
    thanks: 'Thank you for sharing your Apple experience!',
    thanksMessage: 'Your answers have been submitted. This is an independent research survey and is not affiliated with Apple Inc.',
  });
  s.h('Section A · Your Apple products');
  s.note('This is an independent research survey and is not affiliated with Apple Inc.');
  s.drop('age', 'What is your age group?', AGE, { isRequired: true });
  s.end('age', [['age', 'is', 'Under 18']], ...NOTE_AGE);
  s.single('aware', 'How familiar are you with Apple’s product range?', ['Very familiar', 'Somewhat familiar', 'Only know the basics'], { isRequired: true });
  s.single('friends', 'Which phone platform do most people around you use?', ['iPhone (iOS)', 'Android', 'About equal'], { isRequired: true });
  s.single('where', 'Where would you normally buy Apple products?', ['Apple Store', 'Apple authorised reseller', 'Online marketplace', 'Telecom operator', 'Second-hand'], { isRequired: true });
  s.single('dev', 'Which platform do you use most on your own phone?', ['iOS', 'Android', 'Other'], { isRequired: true });
  s.single('advice', 'Whose advice do you trust most when buying technology?', ['Friends and family', 'Online reviewers', 'Store staff', 'Official specifications', 'Nobody, I decide myself'], { isRequired: true });
  s.multi('own', 'Which Apple products do you use?', ['iPhone', 'MacBook', 'iPad', 'Apple Watch', 'AirPods', 'Apple TV or HomePod', 'None'], { isRequired: true });
  s.skipTo('own', [['own', 'is', 'None']], 'h_next');
  s.pb();
  s.h('Section B · Product experience');
  s.drop('iphone', 'Which iPhone do you use?', ['iPhone 11 or older', 'iPhone 12', 'iPhone 13', 'iPhone 14', 'iPhone 15', 'iPhone 16 or newer'], { isRequired: true });
  s.stars('iphone_sat', 'How satisfied are you with your iPhone?', { isRequired: true });
  s.single('mac', 'Which MacBook do you use?', ['MacBook Air', 'MacBook Pro', 'Older Intel MacBook'], { isRequired: true });
  s.multi('mac_use', 'What do you mainly use your MacBook for?', ['Study', 'Office work', 'Software development', 'Design and video editing', 'Everyday browsing'], { isRequired: true });
  s.multi('ipad_use', 'What do you mainly use your iPad for?', ['Reading and study', 'Note-taking', 'Drawing', 'Streaming', 'Work'], { isRequired: true });
  s.multi('watch_use', 'Which Apple Watch features do you use most?', ['Fitness rings', 'Notifications', 'Heart rate', 'Sleep tracking', 'Payments', 'Emergency features'], { isRequired: true });
  s.single('pods', 'Which AirPods do you use?', ['AirPods (standard)', 'AirPods Pro', 'AirPods Max'], { isRequired: true });
  s.stars('pods_sat', 'How satisfied are you with your AirPods?', { isRequired: true });
  s.hidden('iphone', 'iphone_sat', 'mac', 'mac_use', 'ipad_use', 'watch_use', 'pods', 'pods_sat');
  s.show('aware', [['own', 'isAnyOf', 'iPhone']], ['iphone', 'iphone_sat']);
  s.show('friends', [['own', 'isAnyOf', 'MacBook']], ['mac', 'mac_use']);
  s.show('where', [['own', 'isAnyOf', 'iPad']], ['ipad_use']);
  s.show('dev', [['own', 'isAnyOf', 'Apple Watch']], ['watch_use']);
  s.show('advice', [['own', 'isAnyOf', 'AirPods']], ['pods', 'pods_sat']);
  s.pb();
  s.h('Section C · Ecosystem');
  s.matrix('eco', 'How often do you use each ecosystem feature?', ['iCloud sync', 'Handoff and Continuity', 'AirDrop', 'iMessage and FaceTime', 'Find My', 'Apple Pay'], ['Never', 'Rarely', 'Sometimes', 'Often', 'Daily'], { isRequired: true });
  s.likert('better', 'My Apple devices work better together than devices from different brands.', { isRequired: true });
  s.single('lockin', 'How hard would it be to leave the Apple ecosystem?', ['Very easy', 'Somewhat easy', 'Somewhat hard', 'Very hard'], { isRequired: true });
  s.multi('stay', 'Why do you stay with Apple?', ['Device quality', 'Privacy and security', 'Ecosystem integration', 'Resale value', 'Software updates', 'Habit'], { isRequired: true });
  s.pb();
  s.h('Section D · Next purchase and loyalty', 'h_next');
  s.multi('buy', 'Which Apple products do you plan to buy in the next 12 months?', ['iPhone', 'MacBook', 'iPad', 'Apple Watch', 'AirPods', 'None'], { isRequired: true });
  s.single('again', 'Would you buy Apple again?', ['Definitely', 'Probably', 'Not sure', 'Probably not', 'Definitely not'], { isRequired: true });
  s.drop('budget', 'What would you spend on your next Apple product?', ['Under ₹20,000', '₹20,000 – ₹50,000', '₹50,000 – ₹1,00,000', 'Above ₹1,00,000', 'Not sure']);
  s.nps('nps', 'How likely are you to recommend Apple products to a friend?', { isRequired: true });
  s.long('wish', 'What would you like Apple to improve? (optional)');
  return s.build();
}

// ───────────────────────────── 10 RGOT ─────────────────────────────
function s10() {
  const s = makeSurvey('d10', {
    name: 'Demo 10 – RGOT Technology – Company Survey',
    description: 'Company awareness, services, website experience, expectations, satisfaction and brand perception for RGOT Technology.',
    welcomeTitle: 'RGOT Technology – Company Survey',
    welcomeMessage: 'Help RGOT Technology understand how you see the company and its services.',
    time: 'Takes about 5 minutes.',
    thanks: 'Thank you for your feedback on RGOT Technology!',
    thanksMessage: 'Your answers have been submitted and will help RGOT Technology improve its services.',
  });
  s.h('Section A · Awareness');
  s.note('RGOT Technology builds software and technology services. We would like to know how well it is known and how it is perceived.');
  s.single('aware', 'Have you heard of RGOT Technology?', ['Yes, I know the company well', 'Yes, I have heard the name', 'No, this is the first time'], { isRequired: true });
  s.skipTo('aware', [['aware', 'is', 'No, this is the first time']], 'h_expect');
  s.pb();
  s.h('Section B · Your connection with RGOT Technology');
  s.drop('role', 'How are you connected with RGOT Technology?', ['Customer', 'Prospective customer', 'Partner or vendor', 'Job seeker', 'Industry peer', 'Website visitor'], { isRequired: true });
  s.multi('source', 'How did you first hear about RGOT Technology?', ['Website', 'Search engine', 'Social media', 'Referral', 'Event or conference', 'News or blog', 'Other'], { isRequired: true });
  s.pb();
  s.h('Section C · Services and website');
  s.multi('services', 'Which RGOT services are you using or interested in?', ['Custom software development', 'Web and mobile apps', 'Cloud and DevOps', 'AI and machine learning', 'Data analytics', 'UI and UX design', 'IT consulting', 'Managed support'], { isRequired: true });
  s.yn('visited', 'Have you visited the RGOT Technology website?', { isRequired: true });
  s.matrix('web', 'How would you rate the website on each of these?', ['Design', 'Navigation', 'Content clarity', 'Page speed', 'Mobile experience'], ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'], { isRequired: true });
  s.likert('found', 'I could easily find the information I was looking for.', { isRequired: true });
  s.hidden('web', 'found');
  s.show('visited', [['visited', 'is', 'Yes']], ['web', 'found']);
  s.pb();
  s.h('Section D · Expectations and satisfaction', 'h_expect');
  s.rank('expect', 'Rank what you expect most from a technology partner', ['Quality of work', 'On-time delivery', 'Fair pricing', 'Support after launch', 'Innovation', 'Security']);
  s.single('response', 'How quickly do you expect a reply to an enquiry?', ['Within 1 hour', 'Same business day', 'Within 2 days', 'Within a week'], { isRequired: true });
  s.stars('sat', 'How satisfied are you with RGOT Technology’s service?', { isRequired: true });
  s.likert('deliver', 'RGOT Technology delivers what it promises.', { isRequired: true });
  s.hidden('sat', 'deliver');
  s.show('role', [['role', 'is', 'Customer']], ['sat', 'deliver']);
  s.pb();
  s.h('Section E · Brand perception and suggestions');
  s.multi('words', 'Which words describe RGOT Technology?', ['Innovative', 'Reliable', 'Professional', 'Affordable', 'Modern', 'Trustworthy', 'Complex', 'Expensive'], { isRequired: true });
  s.nps('nps', 'How likely are you to recommend RGOT Technology to a colleague?', { isRequired: true });
  s.long('suggest', 'What should RGOT Technology improve? (optional)');
  s.yn('contact', 'May the team contact you about your feedback?', { isRequired: true });
  s.email('contact_email', 'Which email address should they use?', { isRequired: true });
  s.hidden('contact_email');
  s.show('contact', [['contact', 'is', 'Yes']], ['contact_email']);
  return s.build();
}

const all = [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10];
const dumpIndex = process.argv.indexOf('--dump');
if (dumpIndex >= 0) {
  const dir = process.argv[dumpIndex + 1];
  mkdirSync(dir, { recursive: true });
  all.forEach((fn, i) => {
    const p = fn();
    writeFileSync(`${dir}/demo-${String(i + 1).padStart(2, '0')}.json`, JSON.stringify(p));
    const answerable = p.questions.filter((q) => q.type !== 'content' && q.isVisible !== false || (q.type !== 'content' && q.isVisible === false)).length;
    console.log(`${p.name}: ${p.questions.length} blocks, ${answerable} questions, ${p.questions.filter((q) => q.logic).length} logic rules`);
  });
}
