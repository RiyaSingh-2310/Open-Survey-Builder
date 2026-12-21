# Phase 1 Summary — Complete Controls Demo Survey, Progress-Bar Layout, Editor Persistence & Themed Date/Time Pickers

Date: 2026-12-21 · Scope: existing Open Survey Builder codebase (no second app, no schema change, **nothing committed, pushed or deployed**).

This is the single, consolidated Phase 1 document. It replaces the former `PHASE_1_MASTER_PLAN.md`, `DEMO_SURVEY_SPECIFICATION.md`, `QUESTION_TYPE_COVERAGE.md`, `SURVEY_LOGIC_SPECIFICATION.md`, `UI_IMPROVEMENT_SPECIFICATION.md`, `TEST_CASES_AND_EXPECTED_RESULTS.md` and `IMPLEMENTATION_REPORT.md` (their content is merged below). The visual guide `PHASE_1_VISUAL_GUIDE.html` and the `screenshots/` folder are kept. Phase 0 documentation and screenshots (`docs/FEATURE_DISCOVERY_PHASE_0/`) are untouched.

Status legend: **PASS** (observed working) · **FAIL** (observed not working) · **PARTIALLY SUPPORTED** · **NOT SUPPORTED** · **NOT TESTED**.
Every status is backed by something observed in the real app (real browser, real API, real database). No mock data or mock APIs were used.

## Contents
1. Headline results · 2. URLs · 3. Master plan and rules · 4. Demo survey specification · 5. Question-type coverage · 6. Unsupported / limited features · 7. Conditional logic · 8. Validation · 9. Progress-bar / navigation UI · 10. Themed date, time and date-range pickers · 11. Defects · 12. Desktop vs mobile · 13. Test cases and results · 14. API verification · 15. Editor save behaviour · 16. Implementation report (files, seed script, automated tests) · 17. Deployment status and checklist · 18. Limitations / blockers · 19. Screenshots

---

## 1. Headline results

| Item | Local (working tree) | Production (deployed old build, commit `72b8fd0`) |
|---|---|---|
| Demo survey created | **PASS** | **PASS** |
| Survey published with public URL | **PASS** | **PASS** |
| Progress bar directly under subtitle | **PASS** | **FAIL** (still above Previous/Next at the bottom — fix not deployed) |
| Previous left / Next-or-Submit right | **PASS** | **FAIL** (buttons sit together on the left) |
| Per-page validation on Next | **PASS** | **FAIL** (Next advances with invalid/empty values) |
| Real response submitted and stored | **PASS** (2 responses; latest stored through the new pickers) | **PASS** (1 response) |
| Themed date / time / date-range pickers | **PASS** (desktop + mobile) | **NOT LIVE** — production still renders native `<input type="date">` / `<input type="time">` (measured 2026-12-21) |

## 2. Survey URLs (separate surveys — local and production databases are not shared)

| Environment | Respondent (public) URL | Editor URL |
|---|---|---|
| Local | `http://localhost:8080/p/MfoLpX81UXg` | `http://localhost:8080/survey/e95e5c1e-2be2-4b6c-aeed-2d806ee94080` |
| Production | `https://open-survey-builder.vercel.app/p/1RgQho2o36k` | `https://open-survey-builder.vercel.app/survey/ed947cef-9409-4323-94e0-1303a94ae3a8` |

Local API: `http://localhost:3011/api` · Production API: `https://api-production-ea2740da.up.railway.app/api`. Both public endpoints (`GET /surveys/public/<code>`) were re-checked on 2026-12-21: HTTP 200, 42 blocks each. The editor URLs require sign-in.

Both surveys are titled **Open Survey Builder – Complete Controls Demo** with the requested description. 42 blocks (23 numbered requirements plus helper questions, section headings, page breaks and message blocks), 5 pages, 8 blocks carry logic rules.

How they were created: the survey shell (New survey → title → description → Save) was created through the normal UI on both environments. Because hand-adding 42 blocks, 8 logic rules and ~100 options by clicking is impractical, the blocks were then written with `scripts/demo/build-phase1-demo-survey.mjs`, which calls the **same authenticated REST endpoints the editor uses** (`PUT /surveys/:id`, publish endpoint). On local, editor options/validation/logic panels were additionally opened and edited by hand to confirm they round-trip.

## 3. Master plan and rules followed

**Goal.** Build one comprehensive demo survey on the existing Open Survey Builder, move the respondent progress bar under the subtitle with Previous/Next at opposite edges of the bottom navigation, make editor persistence explicit and verified, make all date/time/filter/dropdown controls visually consistent, and test everything locally and on production with real data.

**Phase 0 inputs used.**
- Production frontend = commit `72b8fd0` (old). Localhost has uncommitted work in the working tree (numeric operators, field validation, hidden-field helpers). Preserved; nothing reset, stashed, overwritten or committed.
- Autosave is disabled → manual Save only. Questions are one JSON column on `Survey`; answers one JSON column on `SurveyResponse`.
- Skip-logic UI exists but only `show_block` / `hide_block` execute. NPS, randomisation, termination are not implemented.
- 2 failing tests and unrelated type errors pre-exist.

| Rule | How it was respected |
|---|---|
| Use existing codebase, no second app | Edited existing renderers/pages/components only; helper script in `scripts/demo/` |
| Preserve uncommitted changes | Edits layered on top of the working tree; nothing reset/stashed/committed |
| Do not replace the theme / no unrelated design system | Existing Button/Popover/Select/Calendar/Progress + Tailwind tokens only |
| No unsupported controls faked | Unsupported items documented (§6) |
| No mock APIs | Real local backend (port 3011 + MySQL) and real production Railway API |
| No schema change | None — `appearance.progressBar` already existed; date/time answers keep their existing string formats |
| No data deletion / no overwriting surveys | New survey created on each environment; the seed script refuses to touch a same-titled survey unless `SURVEY_ID` is passed |
| No deploy | Nothing deployed |
| No credentials in files, screenshots or logs | Credentials read from environment / private temp file, deleted at the end; screenshots with the account sidebar are cropped |
| No notifications to real customers | None sent |

**Work breakdown.**

| Step | Output | Status |
|---|---|---|
| Read Phase 0 | context | done |
| Specify demo survey & logic | §4–§7 | done |
| UI spec & implementation (progress/navigation) | §9, `PublicSurvey.tsx` | done (local) |
| Themed pickers & UI consistency | §10 | done (local) |
| Seed survey (local) | local public/editor URL | done |
| Browser tests (local, desktop + mobile) | §12–§13, screenshots | done |
| Create survey on production via UI, seed via API, test | production URL, results | done |
| Automated tests | `tests/phase1-demo-logic.test.ts`, `tests/date-time-pickers.test.tsx` | done |
| Deploy | — | **not done: needs explicit approval** |

**Risks tracked.** Production runs the older frontend, so the new layout, validation, completion-blocking, numeric logic and themed pickers are absent there (confirmed by test). Re-running the seed script regenerates question UUIDs and orphans existing responses for that survey (not re-run after responses were submitted). Duplicate option ids across questions broke label clicks in production (fixed locally).

## 4. Demo survey specification

**Title:** Open Survey Builder – Complete Controls Demo
**Description:** Explore different question types, answer formats, validation rules, conditional questions and survey navigation through this interactive demonstration.
**Source of truth:** `scripts/demo/build-phase1-demo-survey.mjs`
**Appearance:** `progressBar: { enabled: true, position: 'top' }` · Welcome page "Start survey" · custom thank-you page.

The respondent sees serial numbers 1…N for answerable questions only (headings, notes and page breaks are not numbered), so numbering in the UI is offset from the 23 requested items by the helper questions.

### Page 1 — Personal information
| Req | Block | Control | Required | Validation |
|---|---|---|---|---|
| 1 | Full name | Short answer | Yes | min 2 / max 100 chars |
| 2 | Email address | Email | Yes | email format |
| 3 | Phone number | Phone | No | phone format |
| 4 | Residential address | Long answer | No | max 500 chars |
| 5 | What is your age range? | Single choice: Below 18, 18–24, 25–34, 35–44, 45–54, 55 and above | Yes | — |
| — | *Eligibility note (hidden)* | Text block | — | shown by R1 |
| 6 | Date of birth | Date (themed `DatePicker`) | No | valid calendar date |
| 7 | Preferred meeting time | Time (themed `TimePicker`) | No | valid time |
| 8 | Personal website | Link | No | URL format |

### Page 2 — Preferences
| Req | Block | Control | Required | Notes |
|---|---|---|---|---|
| 9 | Hobbies | Multiple choice: Reading, Travelling, Photography, Sports, Music, Cooking, Gaming, Technology, Other | No | |
| — | Please specify your other hobby (hidden) | Short answer | Yes when shown | R2 |
| — | Which technology area interests you most? (hidden) | Short answer | No | R3 |
| 10 | Highest education level | Dropdown (themed Radix `Select`) | No | |
| 11 | Preferred technologies | Multi-select | No | |
| 12 | Years of experience | Number | No | min 0, max 50 |
| — | More-than-5-years question (hidden) | Long answer | No | R4 |

### Page 3 — Ratings and advanced controls
| Req | Block | Control | Required |
|---|---|---|---|
| 13 | Technical skills | Linear scale 1–10 (Beginner → Expert) | No |
| — | Mentor question (hidden) | Long answer | No (AND rule) |
| 14 | Overall experience | Rating (5) | Yes |
| 15 | Recommend platform | Linear scale 0–10 (NPS emulation) | No |
| — | Improvement question (hidden) | Long answer | Yes when shown (R5) |
| 16 | Rate platform features | Matrix 5 rows × 5 columns | No |
| 17 | Rank work environments | Ranking | No |
| — | Contact-me question (hidden) | Single choice | No (OR rule) |

### Page 4 — Files, images and media
| Req | Block | Control |
|---|---|---|
| 18 | Upload your profile document | File upload |
| 19 | Select your preferred workspace | Single choice with option images (inline SVG data URIs) |
| 20 | Media demonstration | Text note + YouTube Embed block + Audio block (`mediaUrl`) |

### Page 5 — Feedback and consent
| Req | Block | Control | Required |
|---|---|---|---|
| 21 | Describe your professional background | Long answer | No |
| 22 | What improvements would you suggest? | Long answer | No |
| 23 | Do you agree to participate? | Single choice Yes / No | Yes |
| — | Termination message (hidden) | Text block | — (R6) |

### Content principles
- No fake controls: every block is a real insert-menu type (`Short answer`, `Long answer`, `Number`, `Email`, `Phone`, `Link`, `Date`, `Time`, `Single choice`, `Dropdown`, `Multiple choice`, `Multi-select`, `Rating`, `Linear scale`, `Ranking`, `Matrix`, `File upload`, `Image/Video/Audio/Embed`).
- Hidden-by-default blocks use `isVisible: false` and are revealed by rules stored on a carrier block (§7).
- Test values are fictional (`Jane Doe`, `Demo Respondent`, `@example.com`).

## 5. Question-type coverage

Source of the catalogue: the editor's **Insert block** menu (`screenshots/local-desktop-03b-question-type-selection-menu.png`).

**Insert-menu catalogue (observed).**
- **Input:** Short answer, Long answer, Number, Email, Phone number, Link, Date, Time
- **Choice:** Single choice, Dropdown, Multiple choice, Multi-select
- **Rating & ranking:** Rating (five-point), Linear scale (ten-point), Ranking, Matrix
- **Advanced:** File upload, Signature, Hidden field, Calculated field, Payment *(UNAVAILABLE)*, reCAPTCHA *(UNAVAILABLE)*
- **Structure:** Title, Heading 1–3, Text, Label, Divider, Page, Welcome page, Thank you page
- **Media:** Image, Video, Audio, Embed

**Requested item → implementation.**

| # | Requested | Implemented as | Local | Production | Notes |
|---|---|---|---|---|---|
| 1 | Full name (short text) | Short answer | PASS | PASS | min 2 / max 100 enforced locally only |
| 2 | Email | Email | PASS | PASS (format not enforced) | format enforced locally only |
| 3 | Phone | Phone number | PASS | PASS (format not enforced) | format enforced locally only |
| 4 | Address (long text) | Long answer | PASS | PASS | max 500 |
| 5 | Age range (radio) | Single choice | PASS | PASS | drives R1 |
| 6 | Date of birth | Date | PASS (themed picker) | PASS (native input) | |
| 7 | Preferred meeting time | Time | PASS (themed picker) | PASS (native input) | |
| 8 | Personal website | Link | PASS | PASS (format not enforced) | URL format enforced locally only |
| 9 | Hobbies (checkboxes) | Multiple choice | PASS | PASS | 9 options incl. Technology, Other |
| 10 | Education (dropdown) | Dropdown | PASS (themed select) | PASS | |
| 11 | Technologies (multi-select) | Multi-select | PASS | PASS | supported, so used |
| 12 | Years of experience | Number | PASS | PARTIALLY (range not enforced) | 0–50 enforced locally only |
| 13 | Technical skills (linear scale) | Linear scale 1–10 | PASS | PARTIALLY (duplicate-DOM-id bug, §11) | production duplicate-id bug |
| 14 | Overall experience | Rating | PASS | PASS | |
| 15 | NPS | Linear scale 0–10 | **PARTIALLY SUPPORTED** | PARTIALLY SUPPORTED | no NPS block / categorisation |
| 16 | Platform features matrix | Matrix | PASS | PASS (render only) | |
| 17 | Rank work environments | Ranking | PASS | PASS | initial order is stored even if untouched |
| 18 | Upload profile file | File upload | PARTIALLY SUPPORTED | NOT TESTED | control renders, answer stored as `fileUpload` metadata; binary storage not verified |
| 19 | Image selection | Single choice with option images | PARTIALLY SUPPORTED | PARTIALLY SUPPORTED | no dedicated image-choice block; images attached to options |
| 20 | Video / audio | Embed (YouTube) + Audio (`mediaUrl`) | PARTIALLY SUPPORTED | NOT TESTED | embed rendered; audio playback not verified; media fields written via API |
| 21 | Professional background | Long answer | PASS | PASS | |
| 22 | Improvements | Long answer | PASS | PASS | |
| 23 | Consent Yes/No | Single choice (required) | PASS | PASS | drives R6 |

**Types available but intentionally not used:** Signature (not requested); Hidden field / Calculated field (Phase 0: incomplete runtime — would be a "fake" demonstration); Payment / reCAPTCHA (marked UNAVAILABLE); dedicated NPS (**NOT SUPPORTED**).

**Rendering fixes made while testing.** Option/rating/likert/checkbox `id` and `htmlFor` now include the question id (duplicate-id bug); linear-scale badges show the option value (0–10) instead of `index + 1`.

## 6. Unsupported / limited features (documented, not faked)

- **NPS block**: **NOT SUPPORTED** as a dedicated type (no promoter/passive/detractor scoring). Emulated with a 0–10 linear scale → **PARTIALLY SUPPORTED**.
- **Survey termination / screen-out**: **NOT SUPPORTED** as a true "end survey" action. Emulated by *show message + `disable_completion`* (Submit disabled). Local only.
- **Randomisation**: **NOT SUPPORTED**. **Skip-to-page logic**: **NOT SUPPORTED** (only show/hide block and disable completion execute).
- **Dedicated image-choice block**: **NOT SUPPORTED** (option images used instead).
- Payment / reCAPTCHA appear in the insert menu as UNAVAILABLE; Hidden/Calculated fields exist but were intentionally not used.
- Editor scale preview (`ScalePreview`) shows 0–9 for the 1–10 linear scale: the editor preview uses `scaleStart/scaleEnd` while the respondent view renders from `options`. Respondent view is correct. **Known cosmetic defect, not fixed.**

## 7. Conditional logic

**What the engine actually supports.**

| Capability | Status |
|---|---|
| `show_block` / `hide_block` | PASS (executed at runtime) |
| `disable_completion` | Configurable in both builds; **enforced only in the local build** (Phase 1 change) |
| Operators `is`, `isNot`, `isAnyOf`, `isNotAnyOf`, `isEmpty`, `isNotEmpty` | PASS |
| Numeric operators `>`, `>=`, `<`, `<=` | PASS locally (working tree); **not in deployed build** |
| Match modes AND (`all`) / OR (`any`) | PASS locally; AND/OR toggle exists in production but numeric legs do not evaluate |
| Skip to page / jump logic | **NOT SUPPORTED** |
| Real survey termination / screen-out | **NOT SUPPORTED** |
| Randomisation | **NOT SUPPORTED** |

**Authoring constraint.** The editor's logic panel excludes the *trigger* and the *target* block from its lists, so a rule that shows block X cannot be stored on X or on the question it reads. Each rule is therefore stored on a third "carrier" block.

**Rules in the demo survey.**

| ID | Requirement | When | Then | Carrier | Local | Production |
|---|---|---|---|---|---|---|
| R1 | age < 18 → eligibility message | Age range is "Below 18" | show *eligibility note* | Hobbies | **PASS** | **PASS** |
| R2 | hobbies include Other | Hobbies is any of "Other" | show *specify other hobby* | Education | **PASS** | **PASS** |
| R3 | hobbies include Technology | Hobbies includes "Technology" | show *technology area* | Technologies | **PASS** | **PASS** |
| R4 | experience > 5 | Years of experience `>` 5 | show *advanced question* | Technical skills | **PASS** | **FAIL** (`>` ignored by deployed build; follow-up did not appear for years = 999) |
| R5 | recommendation < 5 → improvement | NPS is any of 0–4 (option match) | show *improvement question* | Matrix | **PASS** | **NOT TESTED** reliably (UI label click hit the wrong question, §11) |
| AND | combined | Years `>` 5 **AND** skills is any of 8, 9, 10 | show *mentor question* | Overall rating | **PASS** | **FAIL** (depends on `>`) |
| OR | combined | NPS any of 0–4 **OR** overall rating any of 1–2 | show *contact question* | Ranking | **PASS** | PARTIALLY (rating = 1 branch showed it; NPS branch not testable) |
| R6 | consent = No | Consent is "No" | show *termination message* + `disable_completion` | Improvements | **PASS** (message shown, Submit disabled, submit guard) | **PARTIALLY** (message shown, Submit stays enabled) |
| — | True survey termination | — | — | — | NOT SUPPORTED | NOT SUPPORTED |

R5 as requested says "platform rating < 5". The demo has two rating controls; the rule is attached to the 0–10 recommendation scale (NPS 0–4), and the 1–5 rating participates in the OR rule (rating 1–2).

**Termination branch (age < 18 / consent = No).** Not a real termination. Behaviour achieved locally:
1. Eligibility / termination message becomes visible.
2. For consent = No, the final **Submit** is disabled and the submit handler refuses (toast "This survey cannot be submitted").
3. Respondent can change the answer back to Yes and Submit becomes enabled again.

For age < 18 only the message is shown; the respondent is **not** blocked from continuing (no `disable_completion` was attached for age, by design — can be added to the same rule if product wants it).

**Evidence.** Logic panel (R4): `local-desktop-05-conditional-logic-panel.png` · R1: `local-desktop-13-rule-age-under-18.png` · NPS rules: `local-desktop-15-nps-rules.png` · R6: `local-desktop-19-consent-no-submit-disabled.png`, `production-desktop-19-consent-no-message.png` · Unit tests: `tests/phase1-demo-logic.test.ts`, `tests/question-visibility.test.ts`.

## 8. Validation results

| Check | Local | Production |
|---|---|---|
| Required fields block Next | PASS | FAIL (Next does not validate) |
| Optional fields left empty → submit works | PASS (stored response omits optional blocks) | NOT TESTED |
| Invalid email blocked | PASS | FAIL |
| Invalid phone blocked | PASS | FAIL |
| Invalid URL blocked | PASS | FAIL |
| Name shorter than min length blocked | PASS | FAIL |
| Number outside 0–50 blocked | PASS | FAIL |
| Invalid / out-of-range date or time blocked (new) | PASS (unit tests + browser: `Enter a valid time, for example 2:30 PM.`) | NOT LIVE (native inputs) |
| Valid values accepted | PASS | PASS |

## 9. Progress-bar / navigation UI

**Problem (production, measured).** On `https://open-survey-builder.vercel.app/p/1RgQho2o36k` (page 1): title y≈48/186 px, section heading y≈374 px, **progress bar y≈3107 px**, **Next button y≈3155 px**, buttons grouped at the left. Evidence: `production-desktop-10-respondent-top.png`, `production-desktop-20-final-page-progress-bottom.png`, `production-mobile-01-progress-bottom-next-left.png`.

**Required layout (implemented locally).**
```
┌─────────────────────────────────────────────┐
│ Survey title                                │
│ Survey subtitle / description               │
│ PAGE 2 OF 5                    40% COMPLETE │
│ ███████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │
│                                             │
│ Section heading (e.g. "Preferences")        │
│ Question 1 …                                │
│ Question 2 …                                │
│                                             │
│ [ Previous ]                       [ Next ] │   ← last page: [ Previous ]  [ Submit ]
└─────────────────────────────────────────────┘
```

| Requirement | Implementation | Local result |
|---|---|---|
| Order title → subtitle → progress → section → questions → nav | `PublicSurveyProgressBar` rendered inside the header block directly after the description when `position !== 'bottom'` | PASS |
| Shows current page / total, percentage, visual bar | existing component (`PAGE 2 OF 5`, `40% COMPLETE`) | PASS |
| Updates on navigation | `getProgressState(currentPage, totalPages)` | PASS (20 → 40 → 60 → 80 → 100 %, re-verified 2026-12-21) |
| Previous LEFT, Next/Submit RIGHT | `<div class="flex items-center justify-between gap-3" data-testid="survey-navigation">` | PASS |
| Previous hidden on page 1 | empty `<span aria-hidden>` keeps Next right-aligned | PASS |
| Submit only on final page; replaces Next | single branch on `pageIndex === lastPage` | PASS |
| Validate before navigating | `handleNext` runs `getFirstValidationError(currentPageQuestions, answers)`; toast "Please fix this page before continuing" and scroll to the first invalid question | PASS |
| Block submit while required answers missing | existing validation in `handleSubmit` (+ completion guard) | PASS |
| Mobile aligned, no overflow | tested at 390 px: nav `x=73 w=244` inside card, `scrollWidth == innerWidth` | PASS |
| No duplicate nav buttons | bottom progress only when `position === 'bottom'`; nav rendered once | PASS |
| Existing theme | same `Button`, `Progress`, Tailwind tokens | PASS |

`appearance.progressBar.position`: `'top'` (default) = under subtitle; `'bottom'` = below the question area (opt-in via *Settings → Appearance → Progress position*).

**Additional respondent fixes bundled with the layout work.** (1) Unique DOM ids for options (`<type>-<questionId>-<optionId>`); (2) scale badges display the option's numeric text; (3) `disable_completion` enforced: Submit disabled + submit-handler guard.

**Production: NOT DEPLOYED** — progress bar still sits at the bottom, buttons grouped on the left. Needs your explicit approval + a frontend deployment.

## 10. Themed date, time and date-range pickers (UI consistency)

Goal: replace browser-default date/time/dropdown controls with reusable components built from the existing design system (Radix Popover/Select, `react-day-picker` v8 via the existing `Calendar`, existing colour/border/radius tokens). No new design system, no theme change.

### 10.1 Components (all new, in `src/components/ui/`)

| Component | File | Key props | Behaviour |
|---|---|---|---|
| `DatePicker` | `date-picker.tsx` | `value` (`yyyy-MM-dd`), `onChange`, `min`, `max`, `placeholder`, `disabled`, `required`, `clearable`, `variant` (`field`/`pill`/`compact`), `id`, `aria-label`, `error`, `className` | Trigger shows `MMM d, yyyy`; popover with themed calendar, **month and year dropdowns** (`captionLayout="dropdown-buttons"`), "Today" / "Clear" footer; disabled days outside min/max; inline error via `FieldMessage` |
| `TimePicker` | `time-picker.tsx` | `value` (`HH:mm`, 24 h), `onChange`, `min`, `max`, `minuteStep` (5), `use12Hours` (true), `clearable`, `variant`, … | Trigger shows `h:mm AM`; popover with a typed input ("Type a time": accepts `14:30`, `2:30 pm`, `230pm`, `9`, `9am`; Enter commits) plus Hour / Min / AM-PM columns; Clear / Done; inline validation (`Enter a valid time, for example 2:30 PM.`, min/max messages) |
| `DateRangePicker` | `date-range-picker.tsx` | `value` (`{from,to}`), `onChange`, `min`, `max`, `maxDays`, `presets`, `variant` (default `pill`), `clearable`, … | Range calendar (1 month on mobile, 2 on desktop), Start → End summary pills, presets Today / Last 7 days / Last 30 days / This month, validation (`End date must be on or after the start date.`, `Choose a range of N days or fewer.`, `Select both a start and an end date.`), Clear / Done |
| shared | `picker-shared.tsx` | `PickerVariant`, `pickerTriggerClasses`, `pickerPopoverClasses`, `FieldMessage` (role="alert", destructive colour + icon) | One definition of trigger/popover/validation-message styling reused by all three; popover has `max-h-[var(--radix-popover-content-available-height)] overflow-y-auto` so it never overflows short viewports |
| portal context | `portal-container.tsx` | `PortalContainerProvider`, `usePortalContainer()` | Lets Radix Popover/Select portals render inside the public survey shell so they inherit the survey's font/colour variables |

Helpers in `src/lib/date-time.ts`: `parseDateValue` (strict round-trip), `formatDateValue/Display`, `parseTimeValue`, `formatTimeValue/Display`, `parseTimeInput`, `validateDateValue`, `validateTimeValue`, `validateDateRangeValue`, `isDateWithinRange`.
**Storage formats are unchanged** (`yyyy-MM-dd`, `HH:mm`), so no migration and old responses remain valid.

Variants reuse existing tokens: `field` = `h-14 rounded-[24px] bg-muted/10` (respondent fields), `pill` = `h-12 rounded-full border-border/70 bg-muted/[0.14]` (editor/filters), `compact` = `h-11 rounded-xl bg-muted/[0.08]` (settings rows).

### 10.2 Where the theme was applied

| Area | Change |
|---|---|
| Respondent Date question | `QuestionRenderer.tsx` → `DatePicker` (`variant="field"`) |
| Respondent Time question | `QuestionRenderer.tsx` → `TimePicker` |
| Respondent Dropdown question | `QuestionRenderer.tsx` → themed Radix `Select` (`h-14 rounded-[24px]` trigger, `rounded-[24px] p-2` content, `rounded-2xl` items) |
| Answer validation | `src/lib/answer-values.ts` — `validateTextAnswer` gains `date` and `time` cases (blocks Next/Submit with a message) |
| Editor date-time scheduling control | `datetime-picker.tsx` — native time input replaced by `TimePicker variant="compact"` |
| Responses → Submissions filters | `SubmissionsTableView.tsx` — new **"Submitted between" `DateRangePicker`** filter (max = today), combined with search/status filters; empty state text updated |
| Calendar | `calendar.tsx` — themed month/year dropdowns (`CalendarDropdown` on Radix Select), rounded nav/day buttons, range start/end styling |
| Popover / Select portals | `popover.tsx`, `select.tsx` use `usePortalContainer()`; `PublicSurveyLayout.tsx` provides the survey shell as container |
| Native `<select>` elements | `osb-select` class (appearance none + chevron, same as the already-themed settings cards) added in `DeliveryModesCard`, `AutomationRulesCard` (7), `DataRetentionCard`, `ComputedFieldsCard`, `DomainRouteEditor` (2). `SurveyAppearanceCard`, `FormSettingsCard`, `SurveyBrandingCard` already used it |
| Checkboxes, radios, buttons, validation messages | Already themed via existing shadcn `Checkbox`, `RadioGroup`, `Button` and the respondent renderers; validation messages now share `FieldMessage` styling in the pickers. No new design was introduced |

### 10.3 Bugs found and fixed while building the pickers
1. **Nested `<form>` in `TimePicker`**: React synthetic events bubble through portals to the parent survey `<form>`, so pressing Enter in the typed-time field submitted the survey. Replaced by a `div` + `onKeyDown` Enter handler. Verified: no submit toast.
2. **Popover/Select font mismatch**: portals render at `document.body` (Lato) instead of the survey's Inter. Fixed with `PortalContainerProvider` (verified in browser).
3. **Popover clipped on short viewports** (date-range popover top cut off at 548 px viewport height): added available-height max-height + scroll and `collisionPadding={8}`; re-measured popover now clamps to y = 8…305 inside the viewport.

### 10.4 Verification (actual results, 2026-12-21, local)

| Check | Desktop | Mobile (390 px, DevTools emulation) |
|---|---|---|
| Date picker opens, themed month/year dropdowns, select year 1990 → June → 20 → trigger shows `Jun 20, 1990` | PASS | PASS (popover 278 px wide, x 73–351, `scrollWidth` 390 = no overflow) |
| Time picker: invalid typed text → error `Enter a valid time, for example 2:30 PM.`; typed `9:45 AM` accepted; Hour/Min/AM-PM columns | PASS | PASS (popover x 73–299; flips above/below trigger as space allows) |
| Themed dropdown (education) | PASS | not separately screenshotted |
| Date-range picker (Submissions tab): presets; manual Dec 14 → Dec 16 → trigger `Dec 14, 2026 – Dec 16, 2026`, list `0 of 1 responses` + empty state; **Last 7 days** → `1 of 1 responses`; **Clear** → filter reset | PASS | PASS (single month, popover x 22–382, no horizontal overflow) |
| Future dates disabled in range picker (`max` = today) | PASS | PASS |
| Same font/colours/radius as surrounding theme | PASS | PASS |
| Stored answer format via real API after submitting with the pickers | `date = 1990-06-20`, `time = 09:45` | — |

Automated: `tests/date-time-pickers.test.tsx` (12 tests: date/time/range helpers, SSR rendering and validation of all three pickers, date/time answer validation) — all pass.

Known minor items: the time picker's hour/minute columns show a thin scrollbar in mobile emulation; the single-month range calendar is slightly narrower than its popover on mobile. Neither affects function. Mobile verification was by DevTools emulation, not a physical device.

**Production: NOT LIVE.** On `https://open-survey-builder.vercel.app/p/1RgQho2o36k` the date and time questions are still native `<input type="date">` / `<input type="time">` (checked in the browser on 2026-12-21). These UI changes exist only in the local working tree.

## 11. Defects found

1. **Duplicate DOM ids across questions (production, severe)**: option ids default to `option-N` in every question, and the deployed renderers used only the option id for `id`/`htmlFor`. Clicking a label in the 2nd scale/choice question toggled the first question's control (production: clicking NPS "2" set the technical-skills answer). **Fixed locally** by prefixing question ids.
2. NPS/linear-scale badge numbering showed `index+1` instead of the option value (0–10 displayed as 1–11). **Fixed locally.**
3. `disable_completion` was configurable but never enforced. **Fixed locally.**
4. Production form-insights counters show Starts 0 / Submissions 0 although the Submissions tab lists the stored response (local showed 1/1/1). Root cause **not investigated**.
5. Editor `ScalePreview` model drift (§6). Not fixed.
6. Native date/time inputs and browser-default dropdown broke visual consistency in the respondent view. **Fixed locally** (§10).
7. Pre-existing and unchanged: 2 failing tests (`question-inline-editor`, `responses-layout`) and unrelated `tsc` errors (Payment/Signature/Verification renderers, `question-visibility` `targetId`, `PublicSurvey` `passwordRequired`, `CustomDomainRoutePage`).

## 12. Desktop vs mobile

| Check | Desktop local | Mobile local (390 px) | Desktop prod | Mobile prod (390 px) |
|---|---|---|---|---|
| Progress under subtitle | PASS | PASS | FAIL | FAIL |
| Previous left / Next-Submit right | PASS | PASS | FAIL | FAIL (Next left) |
| No horizontal overflow | PASS | PASS (`scrollWidth` = 390) | PASS | PASS (390) |
| Themed date / time / range pickers | PASS | PASS | NOT LIVE | NOT LIVE |
| Full submit flow | PASS | NOT TESTED (navigated to final page only) | PASS | NOT TESTED |

Mobile was tested with Chrome DevTools device emulation (390×800, mobile), not on a physical device.

## 13. Test cases and results

Method: real Chrome-based browser (Cursor IDE browser), real local backend/MySQL and real production backend. Helper JS used only to type/click inside the page; stored data was verified directly against the REST API. Test data is fictional. No credentials appear in this file.

### A. Controlled functional tests

| # | Scenario | Expected | Local | Production | Evidence |
|---|---|---|---|---|---|
| 1 | Complete all required fields (name, email, age, rating, consent) | Pages advance, Submit succeeds | PASS | PASS | thank-you screenshots; stored responses |
| 2 | Leave optional fields empty | Submit succeeds; blocks missing from stored answers | PASS (address, education, suggestions, 4 hidden follow-ups absent) | NOT TESTED | local API response (21 answers / 28 input blocks) |
| 3 | Invalid email (`not-an-email`) | Next blocked with message | PASS | **FAIL** (advanced) | `local-desktop-12-validation-url-error.png` shows the same mechanism |
| 4 | Invalid phone (`abc`) | Next blocked | PASS | **FAIL** | — |
| 5 | Invalid URL (`notaurl`) | Next blocked | PASS | **FAIL** | `local-desktop-12-validation-url-error.png` |
| 6 | Number out of range (999, allowed 0–50) | Next blocked | PASS | **FAIL** | — |
| 7 | Navigate forward through 5 pages | progress 20→100 % | PASS (re-run after UI changes) | PASS | `local-desktop-11/14`, production runs |
| 8 | Navigate backward | previous page opens | PASS (re-run) | PASS | — |
| 9 | Answers remain populated after Previous | values/selections preserved | PASS (incl. date `Jun 20, 1990`, time `9:45 AM`) | PASS (name, email, phone, URL preserved) | — |
| 10 | R1 age < 18 | eligibility note appears | PASS | PASS | `local-desktop-13-rule-age-under-18.png` |
| 10 | R2 hobbies Other | text input appears | PASS | PASS | — |
| 10 | R3 hobbies Technology | follow-up appears | PASS | PASS | — |
| 10 | R4 years > 5 | advanced question appears | PASS | **FAIL** | `local-desktop-05-conditional-logic-panel.png` |
| 10 | R5 NPS 0–4 | improvement question appears | PASS | NOT TESTED reliably | `local-desktop-15-nps-rules.png` |
| 10 | AND rule | mentor question only when both legs true | PASS | **FAIL** | — |
| 10 | OR rule | contact question when either leg true | PASS | PARTIALLY (rating leg) | — |
| 11 | Consent = No | message shown, completion prevented | PASS | PARTIALLY (message only; Submit stays enabled) | `local-desktop-19-…`, `production-desktop-19-…` |
| 12 | Submit valid response | success page + stored response | PASS (also with new pickers) | PASS | `…-21-thank-you.png` |
| 12b | Re-submit the same session | server rejects duplicate | PASS (`Response has already been submitted`) | NOT TESTED | observed 2026-12-21 |
| 13 | Refresh and verify saved survey | same title/blocks/rules after reload | PASS | PASS | `local-desktop-05-…` |
| 14 | Submitted response visible in dashboard | listed | PASS (Summary 1/1/1 earlier; Submissions list) | PARTIALLY (Submissions list shows it; Summary counters 0) | `local-desktop-22-…`, `production-desktop-22a/22b-…` |
| 15 | Backend stored data matches | answers by questionId | PASS (21 and 22 answers) | PASS (13 answers) | §14 |

### B. UI layout tests

| # | Check | Local desktop | Local mobile | Prod desktop | Prod mobile |
|---|---|---|---|---|---|
| L1 | Order title → subtitle → progress → section → questions → nav | PASS | PASS | FAIL | FAIL |
| L2 | Progress text / percent updates | PASS | PASS | PASS (at bottom) | PASS (at bottom) |
| L3 | Previous left, Next/Submit right | PASS | PASS (Previous x≈73, Submit right edge 317) | FAIL | FAIL (Next left) |
| L4 | Previous hidden on page 1 | PASS | PASS | PASS | PASS |
| L5 | Submit only on last page | PASS | PASS | PASS | NOT TESTED |
| L6 | Horizontal overflow | none | none (scrollWidth 390) | none | none (390) |
| L7 | Duplicate nav buttons | none | none | none | none |
| L8 | Label click selects the correct question's option | PASS | NOT TESTED | **FAIL** (NPS click set skills answer) | NOT TESTED |
| L9 | Themed date/time/range pickers | PASS | PASS | NOT LIVE | NOT LIVE |

### C. Editor tests (local)

| # | Check | Result |
|---|---|---|
| E1 | Create survey via UI, set title/description, Save | PASS (local and production) |
| E2 | Insert-block menu lists real types | PASS (`local-desktop-03b-…`) |
| E3 | Block options show Required, labels, Delete, Duplicate, Hide, Conditional logic, Turn into | PASS |
| E4 | Validation popover (number min/max) | PASS (`local-desktop-04-…`) |
| E5 | Conditional-logic panel shows saved rule | PASS (`local-desktop-05-…`) |
| E6 | Reload editor → data intact | PASS (re-verified 2026-12-21: editor reloads, Answers → Submissions tab shows submitted responses) |
| E7 | Unsaved-changes warning | NOT TESTED in browser (code inspection only) |
| E8 | Submissions date-range filter | PASS (§10.4) |

### D. Automated tests
`npx vitest run` (2026-12-21) → **181 passed, 2 failed** (both failures pre-existing and unrelated: `question-inline-editor.test.tsx`, `responses-layout.test.tsx`). New in Phase 1: `tests/phase1-demo-logic.test.ts` (3 tests: numeric show rule, completion disabling, disabled rule ignored) and `tests/date-time-pickers.test.tsx` (12 tests). `tsc --noEmit`: no errors in any file touched by Phase 1; existing project-wide errors unchanged.

### E. Expected results after production deployment
All L-checks → PASS; scenarios 3–6, R4, AND, OR, R5, consent=No blocking → PASS; L8 → PASS; L9 → PASS. Re-run section A against the production URL.

## 14. API verification (real APIs, no mocks)

- **Local survey** fetched from the API after UI refresh: 42 blocks, 8 blocks with rules, published, public code `MfoLpX81UXg`; `GET /surveys/public/MfoLpX81UXg` → 200, 42 blocks, includes `date` and `time` blocks.
- **Local responses** (`GET /surveys/:id/responses`, authenticated, called from the signed-in browser session): **2** responses, both `status: submitted`. First: 21 answers (date `1995-06-15`, time `14:30`, ranking/matrix/fileUpload stored as structured objects, hidden follow-ups left optional absent). Second (submitted 2026-12-21T06:56:47Z through the new pickers): 22 answers, **date `1990-06-20`, time `09:45`** — same storage format as before.
- **Production survey** fetched from the API: 42 blocks, published, public code `1RgQho2o36k`; `GET /surveys/public/1RgQho2o36k` → 200. Response `status: submitted`, 13 answers, `submittedAt 2026-12-21T06:25:28Z`; answers match what was typed (name, email, phone, URL, age option, hobbies, number, ranking, rating options, address, other-text, consent).
- The local public code returns 404 on the production API and vice versa — confirming the databases are separate.
- Response dashboards: local Summary 1/1/1/100 % (before the second response); production Submissions tab 1 of 1 (Summary counters stale — defect 4).
- Test data uses obviously fake values (`@example.com`). No invitations/notifications sent. No credentials in any file, screenshot or log.

## 15. Editor save behaviour

- Save is manual (`autoSaveEnabled: false`) and persists the whole survey: `useSurveyState.handleSave` → `buildPersistablePayload` (title, description, pages, every block with order, options, validation, logic, appearance) → single update call. **PASS**: after browser refresh the local editor re-opened with title, blocks, validation popover values and the R4 logic rule intact; production editor re-opened the seeded survey.
- The Save button is disabled when the fingerprint equals the last saved state.
- Unsaved-changes warning already exists (`beforeunload` in `useSmartAutoSave.ts`, in-app navigation confirm in `Editor.tsx`). Verified by code inspection only → **NOT TESTED in browser**. No change made.
- No database schema change.

## 16. Implementation report

Nothing was committed, pushed or deployed. All changes are working-tree edits layered on the pre-existing uncommitted work (preserved).

### Files changed / added in Phase 1

| File | Change |
|---|---|
| `src/features/survey-response/pages/PublicSurvey.tsx` | Progress bar under the description when `position !== 'bottom'`; `handleNext` with per-page validation (toast + scroll to first invalid question); navigation row `justify-between` with Previous (left) / Next or Submit (right) and a spacer when Previous is hidden; `completionDisabled` memo + guard in `handleSubmit`; Submit disabled while `completionDisabled`; bottom progress only for `position === 'bottom'` |
| `src/features/survey-response/lib/question-visibility.ts` | New export `isCompletionDisabledForAnswers(questions, answers, extras?)` |
| `src/features/survey-editor/components/QuestionConditionalLogic.tsx` | Helper text for `disable_completion` |
| `src/features/survey-response/components/LikertScaleRenderer.tsx` | Unique ids; numeric badge shows option text |
| `src/features/survey-response/components/QuestionRenderer.tsx` | Rating ids; `DatePicker`, `TimePicker` and themed `Select` for date/time/dropdown |
| `src/features/survey-response/components/MultipleChoiceRenderer.tsx`, `CheckboxesRenderer.tsx` | Unique ids / `htmlFor` |
| `src/lib/answer-values.ts` | `date` / `time` validation |
| `src/lib/date-time.ts` (new) | Date/time/range parse, format and validate helpers |
| `src/components/ui/date-picker.tsx`, `time-picker.tsx`, `date-range-picker.tsx`, `picker-shared.tsx`, `portal-container.tsx` (new) | Reusable themed pickers (§10) |
| `src/components/ui/calendar.tsx`, `popover.tsx`, `select.tsx`, `datetime-picker.tsx` | Themed calendar dropdowns/range styling; portal container; time picker in editor date-time control |
| `src/features/survey-editor/components/PublicSurveyLayout.tsx` | Provides the survey shell as portal container |
| `src/features/survey-editor/components/SubmissionsTableView.tsx` | "Submitted between" date-range filter |
| `DeliveryModesCard`, `AutomationRulesCard`, `DataRetentionCard`, `ComputedFieldsCard`, `DomainRouteEditor` | `osb-select` class on native selects |
| `tests/phase1-demo-logic.test.ts`, `tests/date-time-pickers.test.tsx` (new) | Unit tests |
| `scripts/demo/build-phase1-demo-survey.mjs` (new) | Seeds the demo survey through the authenticated API |
| `docs/FEATURE_DEMO_SURVEY_PHASE_1/**` (new) | This document, visual guide and screenshots |

Files already modified before Phase 1 (`QuestionSettingsPopover.tsx`, `hidden-fields.ts`, `question-normalization.ts`, `survey.ts`, and the earlier `answer-values.ts` edits) are required for the validation/numeric behaviours shown locally and were preserved.

**Not changed:** database schema, backend code, editor save code, theme tokens, other surveys.

### Seed script
```
API_BASE=<api>/api SB_EMAIL=… SB_PASSWORD=… [SURVEY_ID=<id>] node scripts/demo/build-phase1-demo-survey.mjs [--publish]
```
- Without `SURVEY_ID` it creates a new survey and aborts if one with the same title already exists.
- With `SURVEY_ID` it updates only that survey (used after creating the empty survey through the UI).
- Credentials come only from the environment, never printed or stored.
- Question UUIDs are regenerated each run; **re-running orphans existing responses of that survey** — do not re-run on surveys holding responses you want to keep. Known improvement: deterministic ids.

### Operational notes
- Production now contains: one new survey ("Open Survey Builder – Complete Controls Demo"), one submitted test response (`@example.com` data), and two respondent sessions/views from testing. No other records were modified or deleted. Pre-existing production surveys (Prod Connectivity Check, Demo Survey, Untitled Survey) untouched.
- Local database: the demo survey now has 2 submitted test responses.
- Temporary helper server and credential temp file used for testing were removed.

## 17. Deployment status and checklist

**Status: nothing deployed. Production runs the old build (commit `72b8fd0`); none of the local UI/logic changes (progress bar placement, navigation layout, validation, completion blocking, numeric logic, themed pickers, date-range filter) are live there.** Production claims in this document describe only what was observed on the old build.

Checklist (do not run without explicit approval):
1. Review and commit the modified source files + new files (`src/components/ui/{date-picker,time-picker,date-range-picker,picker-shared,portal-container}.tsx`, `src/lib/date-time.ts`, tests) together with the earlier uncommitted work the working tree already contained.
2. `npx vitest run` — expect only the 2 pre-existing failures.
3. Build and deploy the frontend (Vercel). Backend/API unchanged; no migration; storage formats unchanged.
4. Re-run the production scenarios in §13 A–B (+ L9). The production demo survey already contains all rules; it needs no edit.

## 18. Limitations / remaining blockers

1. Production needs a frontend deployment (and the working-tree changes committed) before any new behaviour exists there. **Needs your explicit approval.**
2. Real survey termination, NPS block, image-choice block, skip-to-page logic: product work, not Phase 1.
3. File-upload binary storage and audio playback not verified.
4. Production insights-counter discrepancy not investigated.
5. Mobile verification used DevTools emulation only; the full submit flow was run on desktop only.
6. Unsaved-changes warning not exercised in a browser.
7. Production date/time inputs remain native until deployment.

## 19. Screenshots

All under `docs/FEATURE_DEMO_SURVEY_PHASE_1/screenshots/` (also embedded in `PHASE_1_VISUAL_GUIDE.html`). Production editor/dashboard screenshots are cropped to hide the account sidebar.

| Topic | Files |
|---|---|
| Editor (local) | `local-desktop-01-dashboard`, `-02-editor-top`, `-03-editor-question-options`, `-03b-question-type-selection-menu`, `-04-validation-settings-popover`, `-05-conditional-logic-panel` |
| Respondent experience (local desktop) | `local-desktop-10-respondent-welcome`, `-11-respondent-progress-top`, `-12-validation-url-error`, `-13-rule-age-under-18`, `-14-page3-progress-60`, `-15-nps-rules`, `-16-matrix`, `-17-image-selection`, `-18-embed-video`, `-19-consent-no-submit-disabled`, `-20-final-page-submit`, `-21-thank-you`, `-22-response-dashboard` |
| **Themed date picker** | `local-desktop-30-themed-date-picker`, `local-desktop-33-date-picker-year-dropdown`, `local-mobile-30-themed-date-picker` |
| **Themed time picker** | `local-desktop-31-themed-time-picker`, `local-desktop-32-time-picker-validation`, `local-mobile-31-themed-time-picker` |
| **Themed date-range picker** | `local-desktop-35-themed-date-range-picker`, `local-mobile-32-themed-date-range-picker` |
| **Themed dropdown** | `local-desktop-34-themed-dropdown` |
| Local mobile layout | `local-mobile-01-progress-top`, `-02-next-right-aligned`, `-03-final-previous-submit` |
| Production | `production-desktop-01-dashboard`, `-02-editor`, `-10-respondent-top`, `-19-consent-no-message`, `-20-final-page-progress-bottom`, `-21-thank-you`, `-22a-response-insights`, `-22b-response-submissions`, `production-mobile-01-progress-bottom-next-left` |
