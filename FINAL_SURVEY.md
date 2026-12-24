# FINAL_SURVEY.md — Open Survey Builder: final engineering report

**Single consolidated project document.** This is the only project-owned Markdown file in the repository (the MIT `LICENSE` is a separate, non-Markdown file). It replaces the ~70 phase reports, plans, specifications and guides that existed before the final audit; the condensed result is below (sections 1–28 are the curated, authoritative text, plus the README, API reference, environment/local-setup/rollback guides and the phase summaries). The complete earlier version is in git history (see the last section). If a kept phase summary says "not committed", "not deployed" or quotes older test counts, **section 39 is authoritative** for the 2026-12-24 readiness pass. Earlier sections remain the historical record.

| | |
|---|---|
| Frontend | https://open-survey-builder.vercel.app/ (Vercel, Vite + React 18 + TypeScript) |
| Backend | https://api-production-ea2740da.up.railway.app (Railway, Express 5 + Prisma 7 + MySQL) |
| Repository | `RiyaSingh-2310/Open-Survey-Builder`, branch `main` |
| Audited commit | `595150f` (HEAD = `origin/main`). Section 39 is the latest readiness status. |
| Overall status | **NOT FULLY PRODUCTION-READY** — supported workflows are deployed and verified in section 39. Payment, reCAPTCHA, Google sign-in, password reset, and direct production SQL remain BLOCKED. |

> Secrets policy: no credential, token, password or private e-mail appears in this file. Environment variables are listed by **name** only.


## Table of contents

1. Project overview · 2. Final architecture · 3. Original Phase 0 findings · 4. Phase 1 implementation and test results · 5. Phase 2 logic and branching results · 6. Phase 3 integration and compatibility results · 7. Phase 4 security and validation results · 8. Phase 5 final audit and closure · 9. Complete feature inventory · 10. Frontend and backend architecture · 11. Database schema and compatibility · 12. API endpoint and integration overview · 13. Authentication and authorization · 14. Security audit and resolved findings · 15. Known limitations and unresolved blockers · 16. Automated test results · 17. Browser testing results · 18. Desktop and mobile QA · 19. Build, TypeScript and ESLint results · 20. Environment configuration requirements · 21. Local setup and execution instructions · 22. Production architecture · 23. Automatic deployment configuration · 24. Backup and rollback instructions · 25. Final release checklist · 26. Final project status · 27. Exact remaining user actions · 28. Master quality audit, second pass · 29. Final production-readiness execution (latest) · Documentation history (where the removed historical reports live)


## 1. Project overview

### 1.1 What the product is

Open Survey Builder is a multi-tenant web application to **design, publish, run and analyse surveys**: a drag-and-drop style survey editor (more than 20 block types), a public respondent application with pagination / progress / validation / drafts, advanced logic (conditional visibility, branching, skip, jump, completion, **termination / screen-out**), **randomization** of questions and options, **NPS** questions with category-driven follow-ups, response management (Summary, Submissions, filters, CSV export, bulk delete), insights, teams and invitations, custom domains, password-protected forms, two-factor authentication, audio/video recordings and file uploads.

### 1.2 How the six phases fit together

| Phase | Purpose | Final status (this audit) |
|---|---|---|
| 0 | Discovery and architecture audit of the existing system | **COMPLETED** — original functionality re-verified intact |
| 1 | Demo survey + core respondent experience | **COMPLETED for the respondent side**; builder/editor browser re-test **BLOCKED** (no signed-in session) |
| 2 | Advanced logic, branching, termination, randomization, NPS | **TESTED** by unit / parity / real-HTTP tests and by the respondent browser run; editor-side browser checks **BLOCKED** |
| 3 | Integration & compatibility of the new features with existing consumers (Answers, CSV, insights, bulk delete) | **PARTIALLY COMPLETE** — server and unit level verified; 8 authenticated browser checks **BLOCKED** |
| 4 | Security, server-side validation, release readiness | **COMPLETED locally** (all findings closed in code; re-probed); staging **BLOCKED** |
| 5 | Closure, deployment preparation, handover | **PARTIALLY COMPLETE** — see section 8 |

### 1.3 Preserved README

<a id="src-readme"></a>

#### Original project README (preserved)

*Preserved source: former `README.md`.*

#### Survey Builder

A self-hosted, open-source form and survey builder for teams who want full control over their data. Built with a React frontend and a Node.js/Express backend backed by MySQL.

##### Features Showcase

**Dashboard** — all your surveys at a glance, with live response counts and sharing status.
<p align="center">
  <img src="screenshots/02-dashboard.png" width="800" alt="Dashboard">
</p>

**Block editor** — Notion-style canvas. Click any block to edit it in place; drag handles in the left gutter let you reorder.
<p align="center">
  <img src="screenshots/03-editor-canvas.png" width="800" alt="Block editor canvas">
</p>

**Block options** — a floating panel opens beside the active block with type switcher, required toggle, logic rules, duplicate, and hide controls.
<p align="center">
  <img src="screenshots/04-block-options-popover.png" width="800" alt="Block options popover">
</p>

**Block inserter** — press `/` anywhere on the canvas to pick from every available question and content type.
<p align="center">
  <img src="screenshots/05-block-inserter.png" width="800" alt="Block inserter palette">
</p>

**Design tab** — control colors, fonts, card style, spacing, and progress-bar position with a live preview.
<p align="center">
  <img src="screenshots/09-editor-design.png" width="800" alt="Design and theming">
</p>

**Form settings** — configure locale, completion redirect, access controls, max submissions, and the closed-state message.
<p align="center">
  <img src="screenshots/06-editor-settings.png" width="800" alt="Form settings">
</p>

**Response analytics** — per-question bar and distribution charts with a breakdown table, CSV export, and participant filters.
<p align="center">
  <img src="screenshots/08-editor-analysis-chart.png" width="800" alt="Response analytics chart">
</p>

**Respondent view** — clean, focused survey-taking experience served from a public link or custom domain.
<p align="center">
  <img src="screenshots/11-public-question.png" width="800" alt="Public survey respondent view">
</p>

---

##### Features

- **Inline block editor** — Notion/Tally-style canvas. Click a block to edit it in place; a floating settings popover handles type-specific options without cluttering the canvas.
- **Rich block types** — short/long text, number, email, phone, date, time, URL, multiple choice, checkboxes, dropdown, multi-select, linear scale, rating, matrix, ranking, file upload, image, video, audio, embed, divider, headings, hidden fields, calculated fields.
- **Conditional logic** — per-block IF/THEN rules with AND/OR multi-condition support, show/hide, jump-to-page, calculate, require-answer, and disable-completion actions. Expands inline below the block.
- **Version history** — automatic snapshots on every save; restore any previous revision from the editor header.
- **Team collaboration** — teams with owner/admin/member roles, shared surveys and folders, real-time active-user indicators.
- **Recordings** — optional screen + webcam recording per response, with a dedicated Recordings tab and playback UI.
- **Response analytics** — per-question charts, CSV export, response filtering and tagging.
- **Custom domains** — map any hostname to a specific form via DNS verification.
- **Email notifications** — configurable per-survey notification emails via SMTP (Brevo or any relay).
- **Data retention** — configurable auto-purge policies per survey.
- **Delivery modes** — link, embed snippet, popup.
- **Admin approval flow** — new accounts require admin approval before access is granted.

---

##### Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, DND Kit |
| Backend | Node.js, Express, Prisma ORM |
| Database | MySQL 8 |
| Auth | JWT (24h access token) |
| Email | Nodemailer (SMTP) |
| Dev mail | Mailpit (local catcher) |

---

##### Running with Docker (recommended)

The entire stack — MySQL, backend, and frontend — is defined in `docker-compose.yml`.

###### 1. Environment variables

Copy and fill in the required values:

```bash
cp .env.example .env
```

Required:

```env
JWT_SECRET=<long random string>
SMTP_USER=<brevo or other SMTP username>
SMTP_PASS=<SMTP password>
```

Optional overrides (defaults shown):

```env
DATABASE_URL=mysql://survey:survey@db:3306/open_survey
FRONTEND_URL=http://localhost:3000
VITE_API_URL=http://localhost:3001/api
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_FROM=noreply@yourdomain.com
```

###### 2. Start

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001/api
- Mailpit (dev email UI): not started by default — use `--profile dev` to enable it

```bash
# With local email catcher (nothing leaves the machine)
docker compose --profile dev up --build
# Mail UI at http://localhost:8025
```

###### 3. First login

The first registered user is automatically given admin status and approved. Subsequent users require manual approval from the admin panel.

---

##### Running locally (without Docker)

###### Prerequisites

- Node.js 18+
- MySQL 8+

###### Setup

See section 21.2.1 (local setup) for the full checklist. Short version:

```bash
# Frontend dependencies
npm install

# Backend dependencies
npm --prefix server install

# Copy and configure environment
cp .env.example .env
# Set DATABASE_URL=mysql://..., JWT_SECRET, SMTP_* values

# Run database migrations
cd server && npx prisma migrate deploy && cd ..

# Start frontend dev server (Vite, port 8080)
npm run dev

# Start backend dev server (port 3001) — in a separate terminal
npm --prefix server run dev
```

Deployment: section 23 · API: section 12.3.1 · MySQL notes: git history

---

##### Project Structure

```
├── src/                        # Frontend (React)
│   ├── features/
│   │   ├── auth/               # Login, registration
│   │   ├── dashboard/          # Survey list, folder management
│   │   ├── survey-editor/      # Block editor, settings, responses, recordings
│   │   │   ├── components/     # Editor canvas, inline editor, popovers, cards
│   │   │   ├── hooks/          # useSurveyState, useAnswersTab, useSmartAutoSave
│   │   │   ├── lib/            # editor-blocks, editor-shortcuts, survey-appearance
│   │   │   └── pages/          # Editor.tsx (main editor page)
│   │   ├── survey-response/    # Public survey-taking interface
│   │   └── user/               # Profile, account settings
│   ├── hooks/                  # Shared hooks (surveys, teams, recordings)
│   ├── providers/auth/         # AuthProvider, authService, JWT handling
│   ├── services/team/          # Team mutation and query services
│   ├── types/                  # Shared TypeScript types (survey, database, etc.)
│   └── lib/                    # api.ts, logger.ts, survey-routes.ts
│
├── server/                     # Backend (Node.js / Express)
│   ├── src/
│   │   ├── controllers/        # auth, survey, team, custom-domains, insights, revisions
│   │   ├── validators/         # Zod request validators
│   │   ├── mailer.ts           # Nodemailer SMTP wrapper
│   │   └── app.ts              # Express app and route registration
│   ├── prisma/
│   │   ├── schema.prisma       # Database schema
│   │   └── migrations/         # Migration history
│   └── tests/                  # Backend Supertest suite
│
└── docker-compose.yml
```

---

##### Testing

```bash
# Frontend unit tests (Vitest)
npm test

# Backend integration tests (Supertest)
npm --prefix server test
```

Backend test coverage includes: auth approval, survey ownership, invitation flow, recording upload, team invariants, public form access boundaries, sensitive error leakage, custom domains, survey insights, partial submissions, password-gated forms.

---

##### Editor architecture

The editor uses an **inline block editing** model:

- Each block is rendered as a borderless card on the canvas (`QuestionInlineEditor`).
- Clicking a block selects it and opens a small **floating settings popover** to the left — block type, required toggle, type-specific options (badge style, scale labels, etc.), delete/duplicate/hide, turn into, bulk insert.
- **Conditional logic** opens as a full-width panel that expands directly below the active block, giving enough room for multi-condition rules.
- Blocks can be reordered via drag-and-drop (DND Kit) using the handle in the left gutter.
- A `BlockInserter` palette (triggered by the `+` button or `/` shortcut) lets you insert any block type at any position.

###### Keyboard shortcuts (when a block is selected)

| Shortcut | Action |
|---|---|
| `Esc` | Deselect block |
| `Del` | Delete block |
| `⌘D` | Duplicate block |
| `⌘⇧H` | Toggle block visibility |
| `⌘⇧L` | Toggle conditional logic panel |
| `⌘⇧O` | Bulk insert options (choice blocks) |
| `/` | Open block inserter |

---

##### API overview

All endpoints are prefixed with `/api`. Authentication uses a `Bearer` token in the `Authorization` header.

| Method | Path | Description |
|---|---|---|
| `POST` | `/auth/register` | Register a new user |
| `POST` | `/auth/login` | Login, returns JWT |
| `GET` | `/surveys` | List surveys for the authenticated user |
| `POST` | `/surveys` | Create a survey |
| `GET` | `/surveys/:id` | Get a single survey |
| `PUT` | `/surveys/:id` | Update a survey |
| `DELETE` | `/surveys/:id` | Delete a survey |
| `GET` | `/surveys/:id/revisions` | List version history |
| `POST` | `/surveys/:id/revisions/:revId/restore` | Restore a revision |
| `GET` | `/surveys/:id/responses` | List responses |
| `POST` | `/surveys/respond` | Submit a response (public) |
| `POST` | `/surveys/recordings/upload` | Upload a recording |
| `GET` | `/surveys/recordings/:id/file` | Stream a recording file |
| `GET` | `/surveys/public/:publicCode` | Get a published survey (public) |
| `GET` | `/teams` | List teams |
| `POST` | `/teams` | Create a team |
| `POST` | `/teams/:id/invite` | Invite a member |
| `GET` | `/custom-domains` | List custom domains |
| `POST` | `/custom-domains` | Register a custom domain |

The frontend uses a single `apiFetch` utility (`src/lib/api.ts`) that injects the JWT, handles base URL prefixing, and normalizes errors.


## 2. Final architecture

### 2.1 Final architecture in one page

```
Browser ──► https://open-survey-builder.vercel.app            (Vercel: static Vite build, SPA rewrite)
              │   vercel.json rewrites  /api/*  /health  /uploads/*   (same-origin for the browser)
              ▼
        Railway service "api"   (server/Dockerfile → node 20, Express 5, Prisma 7 + MariaDB adapter)
              │  DATABASE_URL                       │  UPLOADS_DIR=/data/uploads  (Railway volume)
              ▼                                     ▼
        Railway MySQL service                   avatars, branding, recordings
```

* **Frontend** (`src/`): React 18, React Router 6, TanStack Query, shadcn/Radix + Tailwind, features grouped under `src/features/{auth,survey-editor,survey-response,survey-analysis,…}`. The respondent flow engine is `src/features/survey-response/lib/survey-flow.ts`.
* **Backend** (`server/src/`): Express 5 (`app.ts` wires middleware + routes), controllers per domain, `lib/survey-flow.ts` (server twin of the client flow engine), `lib/answer-validation.ts` (server-side validation), `middleware/{auth,rate-limit,public-rate-limits}.ts`, Prisma client in `prisma.ts`.
* **Parity rule:** the client and server flow engines must stay behaviourally identical; `tests/phase4-server-validation-parity.test.ts` and `server/tests/*flow*` enforce it.
* **No schema migration** was introduced by Phases 1–5 (2 migrations exist: `20260326120000_mysql_init`, `20260327120000_user_two_factor`). `SurveyResponse.status` is a free string: `draft | partial | submitted | terminated`.

## 3. Original Phase 0 findings

Phase 0 was the read-only discovery of the existing system (feature inventory in section 9, architecture in section 2). Key results are summarised below; the full working documents are in git history.

<a id="src-docs-feature-discovery-phase-0-phase-0-summary"></a>

### 3.1 — Phase 0 summary

*Preserved source: former `docs/FEATURE_DISCOVERY_PHASE_0/PHASE_0_SUMMARY.md`.*

#### Phase 0 Summary

Discovery only. No application source was modified, no survey was created/published/deleted, no response was submitted, nothing was deployed. Evidence tags: **[V]** verified · **[A]** assumption.

##### 1. Are we working on the same existing codebase?
**Yes.** The project is `/Users/riya_singh/Desktop/Rgot/Open-Survey-Builder` (git `main`, HEAD `72b8fd0`, identical to `origin/main` on GitHub). `localhost:8080` (Vite) and `localhost:3011` (API) are run from this directory. The production frontend is a byte-identical build of the same HEAD commit (hashed asset names and SHA-256 of the Editor and PublicSurvey chunks match). [V]

##### 2. Is `localhost:8080` running correctly?
**Yes**, with a caveat. The frontend loads, the API health check returns ok, login/dashboard/editor/public pages work against the local MySQL database. [V] The dev server runs **HEAD plus 9 uncommitted modified files** (validation, numeric logic operators, hidden-block hiding, hidden-field capture, jump-to-invalid-page), so it is *not* identical to production. Also note that the local API only works when started with `127.0.0.1` in `DATABASE_URL` (the `localhost` form triggers a Prisma pool error). [V from previous task]

##### 3. Is production running the expected app?
**The frontend: yes** — it is exactly commit `72b8fd0`. [V] **The backend: probably** — `/health`, `/api/system/capabilities` and nine other unauthenticated probes return the same results as the local API, and the Vercel→Railway proxy works. The deployed backend commit and database schema could not be verified. [A] Production's authenticated UI was **not inspected** (no credentials supplied).

##### 4. Are local and production connected to the expected APIs?
- Local browser → `http://localhost:8080/api` → Vite proxy → `127.0.0.1:3011` → local MySQL `open_survey`. [V]
- Production browser → `https://open-survey-builder.vercel.app/api` (production builds always use same-origin `/api`) → Vercel rewrite → `https://api-production-ea2740da.up.railway.app/api` → Railway database. [V for the proxy; A for the database]
- They use different databases, so surveys and accounts created locally never appear in production.

##### 5. Why might previous changes not have appeared?
1. **They are uncommitted.** All fixes from the previous task (validation, hidden fields, logic operators…) exist only in the working tree. Production runs HEAD, so it has none of them, and nothing has been deployed. [V]
2. **Earlier fixes were committed** (serial numbers, bulk insert, AND/OR logic, progress bar) and are in production's build — but only matter for surveys that contain such blocks. [V]
3. **No survey existed in the target environment**, or the survey wasn't saved: the editor has autosave **off**, so edits appear only after pressing **Save**; "New survey" creates a record immediately but its contents stay local until saved. [V]
4. **Different data**: local and production databases are separate. [V]
5. **Expired session / API down locally**: the production tab had no valid session, and the local API previously failed to connect until the DB host was set to `127.0.0.1`. [V]
6. **No in-editor preview**: changes to a draft are visible to respondents only after publishing and opening `/p/:code`. [V]

##### 6. Which controls actually exist?
36 insertable blocks: short/long text, number, email, phone, link, multiple choice, dropdown, checkboxes, multi-select, date, time, rating, linear scale, ranking, matrix, file upload, signature, hidden field, calculated field, payment, reCAPTCHA, title, H1–H3, text, label, divider, page break, image, video, audio, embed, welcome, thank-you. Not present: NPS, picture-choice authoring, randomization, termination. (Table: SURVEY_BUILDER_FEATURE_INVENTORY.)

##### 7. Which are fully functional?
Verified in a browser (locally; production unverified but running the same frontend code): short/long text, single choice, checkboxes, dropdown, multi-select, number, linear scale, rating, matrix, ranking, file upload (attach), welcome/thank-you, text blocks, H1, page breaks, Required, show/hide logic with AND/OR, progress bar, Next/Previous, publishing, response submission, Answers summary/submissions, appearance settings, email-and-password login with admin approval. (26 PASS rows in the inventory.)

##### 8. Which are missing or partial?
- **UI only (configurable but never executed):** hidden-field and calculated-field blocks/cards, jump/skip logic, require-answer / calculate / disable-completion actions, automation rules, auto-jump toggle.
- **Partial:** email/phone/URL (no format validation at HEAD), image-selection (no authoring UI for option images), image/video blocks (editor upload makes temporary `blob:` URLs — source-level finding), audio block (editor writes `embedUrl`, renderer reads `mediaUrl` — source-level finding), embed, headings H2/H3, local draft toggle, version history, share/embed.
- **Not implemented:** NPS block, randomization, termination logic, in-editor preview, autosave (disabled), payment, reCAPTCHA, Google sign-in.
- **Not verified:** date, time, signature, label, divider, CSV export, response deletion, access controls (password/close/max/duplicate), notifications, recordings, teams, custom domains, 2FA, password reset, admin panel, partial submissions.

##### 9. How does survey creation work internally?
New survey → `POST /api/surveys` → row in `Survey` (questions = empty JSON array, immediately persisted). The editor keeps the whole survey in React state (`useSurveyState`) and sends the **entire document** with `PUT /api/surveys/:id` when **Save** is pressed (revision snapshot written). Questions are items in one `questions` JSON column — there are no per-question endpoints or tables. Publishing toggles `isPublished` and creates a random `publicCode`. Respondents open `/p/:code`, a draft `SurveyResponse` + session is created, they answer client-side (visibility from `question-visibility.ts`), and `POST /api/surveys/respond` stores `answers` JSON. Details: CODEBASE_ARCHITECTURE, API_AND_DATABASE_FLOW.

##### 10. Current limitations
- Server-side validation of answers and question definitions is absent; required/format rules are browser-only.
- Only show/hide logic is executed; no branching to pages, no termination, no calculations.
- Manual save only; losing a tab loses unsaved edits.
- No preview, no randomization, no NPS.
- Respondent file uploads are base64 inside the response JSON (2 MB/file, 6 MB total, 10 MB request limit).
- In-memory rate limiting; production backend version and environment unverifiable from the repo.
- Two frontend tests were failing in the last full run (`question-inline-editor`, `responses-layout`) — not re-run in Phase 0. Working tree is not committed.
- Phase 0 could not log in to production: authenticated production behaviour is unverified.

##### 11. Recommendation for PHASE 1
Do **not** build the Complete Demo Survey yet. Suggested Phase 1 = **"Stabilise the builder, close the gap between local and production"**, in this order, each item needing your approval before work starts:
1. **Decide on the 9-file working-tree diff**: review, fix the 2 failing tests, commit, and (only with your explicit approval) deploy so production matches local.
2. **Confirm production behaviour read-only**: supply credentials through a secure channel (or log in yourself in the browser tab) so the regular account can be walked through production, and confirm the Railway commit.
3. **Fix the authoring defects found by source review** after confirming them in a browser: image/video `blob:` URLs (needs a real upload endpoint), audio `embedUrl` vs `mediaUrl`, option image authoring.
4. **Make "visible" features honest**: either implement or hide jump logic, automation rules, hidden/calculated fields, `autoJumpSingleQuestionPages`, `saveLocalDraft`.
5. **Add safety nets**: enable autosave or an unsaved-changes warning, an in-editor Preview that does not create responses, and server-side answer validation.
6. Only then (Phase 2) build the demo survey using controls that are verified PASS, plus any newly fixed ones.

Phase 1 has **not** been started.

## 4. Phase 1 implementation and test results

Phase 1 created a documented demo survey and the core respondent experience. Final re-verification of the respondent lifecycle is in sections 8 and 17; the builder-side re-test is BLOCKED (no signed-in session). Condensed summary:

<a id="src-docs-feature-demo-survey-phase-1-phase-1-summary"></a>

### 4.1 — Phase 1 summary and test results

*Preserved source: former `docs/FEATURE_DEMO_SURVEY_PHASE_1/PHASE_1_SUMMARY.md`.*

#### Phase 1 Summary — Complete Controls Demo Survey, Progress-Bar Layout, Editor Persistence & Themed Date/Time Pickers

Date: 2026-12-21 · Scope: existing Open Survey Builder codebase (no second app, no schema change, **nothing committed, pushed or deployed**).

This is the single, consolidated Phase 1 document. It replaces the former `PHASE_1_MASTER_PLAN.md`, DEMO_SURVEY_SPECIFICATION, `QUESTION_TYPE_COVERAGE.md`, `SURVEY_LOGIC_SPECIFICATION.md`, `UI_IMPROVEMENT_SPECIFICATION.md`, `TEST_CASES_AND_EXPECTED_RESULTS.md` and `IMPLEMENTATION_REPORT.md` (their content is merged below). The visual guide `PHASE_1_VISUAL_GUIDE.html` and the `screenshots/` folder are kept. Phase 0 documentation and screenshots (`docs/FEATURE_DISCOVERY_PHASE_0/`) are untouched.

Status legend: **PASS** (observed working) · **FAIL** (observed not working) · **PARTIALLY SUPPORTED** · **NOT SUPPORTED** · **NOT TESTED**.
Every status is backed by something observed in the real app (real browser, real API, real database). No mock data or mock APIs were used.

##### Contents
1. Headline results · 2. URLs · 3. Master plan and rules · 4. Demo survey specification · 5. Question-type coverage · 6. Unsupported / limited features · 7. Conditional logic · 8. Validation · 9. Progress-bar / navigation UI · 10. Themed date, time and date-range pickers · 11. Defects · 12. Desktop vs mobile · 13. Test cases and results · 14. API verification · 15. Editor save behaviour · 16. Implementation report (files, seed script, automated tests) · 17. Deployment status and checklist · 18. Limitations / blockers · 19. Screenshots

---

##### 1. Headline results

| Item | Local (working tree) | Production (deployed old build, commit `72b8fd0`) |
|---|---|---|
| Demo survey created | **PASS** | **PASS** |
| Survey published with public URL | **PASS** | **PASS** |
| Progress bar directly under subtitle | **PASS** | **FAIL** (still above Previous/Next at the bottom — fix not deployed) |
| Previous left / Next-or-Submit right | **PASS** | **FAIL** (buttons sit together on the left) |
| Per-page validation on Next | **PASS** | **FAIL** (Next advances with invalid/empty values) |
| Real response submitted and stored | **PASS** (2 responses; latest stored through the new pickers) | **PASS** (1 response) |
| Themed date / time / date-range pickers | **PASS** (desktop + mobile) | **NOT LIVE** — production still renders native `<input type="date">` / `<input type="time">` (measured 2026-12-21) |


*Condensed: the rest of this phase report (URLs, per-feature matrices, screenshot index) is in git history — see the last section.*

## 5. Phase 2 logic and branching results

Phase 2 delivered conditions (AND/OR/groups), actions (show/hide/disable/skip/jump/complete/terminate), randomization (questions and options, seeded, fixed items) and NPS with category follow-ups. Runtime re-verification: section 8.2 and 17; unit/parity coverage: section 16. Condensed summary:

<a id="src-docs-feature-advanced-logic-phase-2-phase-2-summary"></a>

### 5.1 — Phase 2 summary

*Preserved source: former `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/PHASE_2_SUMMARY.md`.*

#### Phase 2 Summary — Advanced Survey Logic, Branching, Termination & Randomization

**Status: IMPLEMENTED AND TESTED LOCALLY. NOT COMMITTED, NOT PUSHED, NOT DEPLOYED.**
Waiting for explicit approval before any production change.

Environment used: local Vite (`:8080`) + local Express API (`:3011`) + the existing local MySQL database, real browser (Cursor IDE browser, desktop and 390 px mobile emulation). No mock APIs, no fake success results. Production (Vercel / Railway) was not touched.

Status vocabulary: **PASS** (executed and observed) · **FAIL** · **PARTIALLY SUPPORTED** · **NOT TESTED** · **NOT DEPLOYED**.

---

##### 1. Features implemented

| # | Feature | Status |
|---|---|---|
| 1 | Real **termination** (end screen, no continue, no normal submit, refresh-proof, stored `terminated` status, configurable title/message, existing data kept) | PASS |
| 2 | **Skip logic / page branching** (forward only, no loops, correct progress, path-aware Previous, skipped/hidden questions never block validation) | PASS |
| 3 | Operators: is, is not, is any of, is none of, is empty, is not empty, `>`, `>=`, `<`, `<=` | PASS (unit + browser) |
| 4 | **AND / OR** and one level of **condition groups** | PASS |
| 5 | Actions: show, hide, disable completion, terminate, skip to page, skip to question | PASS |
| 6 | **Randomization** of options (with *keep position*) and of question order (groups, same page only), seeded and stable across back / refresh | PASS |
| 7 | Dedicated **NPS** question (0–10, promoter / passive / detractor, optional follow-up per category, NPS analytics) | PASS |
| 8 | Editor configuration in the existing panels, with validation messages | PASS (see §5 for per-screen status) |
| 9 | Server-side enforcement of termination (client cannot fake or bypass it) | PASS |
| 10 | Terminated rows visible in Submissions with a badge; excluded from Summary / NPS aggregates | PASS |
| 11 | Phase 2 test survey with fictional respondents | PASS |


*Condensed: the rest of this phase report (URLs, per-feature matrices, screenshot index) is in git history — see the last section.*

## 6. Phase 3 integration and compatibility results

Phase 3 adapted every consumer of response data (summary counts, submissions, CSV incl. escaping and formula-injection protection, NPS export, insights, notifications, bulk delete) to the new statuses and answer shapes, and proved legacy-survey compatibility. Eight authenticated browser checks remain BLOCKED (section 8.3). Condensed summary:

<a id="src-docs-feature-integration-phase-3-phase-3-summary"></a>

### 6.1 — Phase 3 summary

*Preserved source: former `docs/FEATURE_INTEGRATION_PHASE_3/PHASE_3_SUMMARY.md`.*

#### Phase 3 Summary — Integration, Compatibility & Edge-Case Hardening

**Status: TESTED LOCALLY, PARTIALLY COMPLETE (signed-in browser checks BLOCKED). Not committed, not pushed, not deployed. Production untouched. Not production-ready – waiting for explicit approval.**

##### 1. Implementation summary

Phase 3 added no feature. It made the Phase 1–2 capabilities consistent everywhere responses are consumed, and fixed the inconsistencies the audit found. No Prisma migration.

* **Terminated responses** now behave correctly in the Answers area, CSV, insights (drop-off), deletion and notifications (see item 4/5).
* **CSV** is hardened (quote escaping, formula-injection guard) and gains an NPS summary block.
* **Insights**: new optional `form_terminate` event so a screened-out respondent is not counted as a drop-off.
* **Editor**: a warning for jump / terminate rules that have no conditions.
* **Legacy**: audited and unit-tested; the only meaning change is that legacy `jump_to_page` rules now execute (documented).
* **Parity test** between the client and the server termination engines (no drift).

##### 2. Every feature tested and its result

| Area | Result | Evidence |
|---|---|---|
| Surveys without logic / sparse old JSON | PASS | unit |
| Legacy show/hide, `conditionOperator`, `conditionalLogic` | PASS | unit |
| Legacy `jump_to_page` (valid forward / backward / missing target / no conditions / no actions) | PASS (behaviour change documented) | unit |
| No infinite loops (forward-only; 1000-page survey) | PASS | unit |
| Hidden / skipped required questions never block | PASS | unit + browser |
| Old responses without status/metadata stay readable | PASS | unit |
| Client ↔ server termination parity | PASS | seeded fuzz test |
| NPS 0/6 detractor, 7/8 passive, 9/10 promoter; required and optional follow-ups; DB storage | PASS | browser + DB |
| NPS score = %P − %D (20 and 0) on real rows | PASS | real app functions on DB rows |
| Required NPS follow-up blocks Next | PASS | browser |
| Randomization – two live sessions, different orders, stable after refresh, fixed items, answers on the right ids | PASS | two browsers + DB |
| Skip to question, numeric termination, choice termination, refresh after termination | PASS | browser + DB |
| Tampered / duplicate / replayed submissions | PASS (403 / 422 / 400) | real API |
| Terminated responses in Summary, NPS, CSV, notifications, insights, delete, limits | PASS | unit + server tests |
| 390 px mobile: NPS, randomized group, termination | PASS | browser screenshots |
| Signed-in Answers tab visuals, CSV download, NPS editor edit/save/reload, editor warning in UI | **BLOCKED / NOT TESTED** | no login available |
| Webhook / automation execution | NOT APPLICABLE – nothing executes them | code search |

##### 3. Legacy findings
See LEGACY_COMPATIBILITY_AUDIT. Two intentional behaviour changes for old surveys: a legacy forward `jump_to_page` now jumps (L1), and a jump / terminate rule without conditions now applies to everyone (L3, flagged in the editor). Everything else is unchanged. Production surveys could not be inspected.

##### 4. CSV behaviour
Completed responses only; four columns unchanged; quotes doubled; formula-leading values prefixed with `'`; NPS blocks add Promoters / Passives / Detractors / NPS-score rows; terminated respondents never appear (checked on real rows: the “Screen me out” answers and the 500-cup answers are absent). The real file download in the signed-in UI was BLOCKED.

##### 5. Automation / webhook behaviour
Automation and webhook rules are stored configuration only – no client or server code executes them for any status, so a terminated response cannot trigger one. E-mail notifications fire only for `submitted` (a terminated or tampered-then-terminated response sends nothing). There is intentionally no termination event for webhooks. Details: EXPORT_AND_AUTOMATION_AUDIT.

##### 6. NPS and randomization browser results
NPS-A (0, 7, 8, 9, 10) → NPS **20**; NPS-B (0, 6, 7, 9, 10) → NPS **0**. Two isolated browsers received different group orders (Echo-Delta-Charlie-Alpha-Bravo vs Bravo-Delta-Charlie-Echo-Alpha); fixed items and the “Other” option kept their place; the order was identical after refresh. Details: NPS_AND_RANDOMIZATION_TEST_REPORT.

##### 7. API / DB verification
Responses stored with `status` `submitted` / `terminated`, `metadata.nps`, `metadata.termination`, `metadata.randomization.seed`; tamper requests → 403 / 422 / 400; replay of a terminated response → 403; read-only DB inspection only; no schema change.

##### 8. Desktop and mobile
Desktop and 390 px: termination, NPS follow-up, randomized group pass with no horizontal overflow. Signed-in Answers area on either size: BLOCKED.

##### 9. Bugs found and fixed
C1 terminated-only survey empty page; C2 wrong “last received”; C3 CSV escaping / injection / NPS rows; D1 terminated rows could not be deleted; D2 terminated counted as drop-off; A2 silent no-condition rules (warning). See INTEGRATION_TEST_REPORT §9.

##### 10. Remaining limitations
* Signed-in browser verification BLOCKED (see above) – needs the user to sign in.
* Server does not enforce required fields / strip answers of skipped pages (only termination is verified).
* The completion-rate helper and `overview.terminated` exist but are not displayed.
* New frontend + old backend: `form_terminate` gets HTTP 400, ignored by the client → deploy the server first.
* No webhook execution exists; no termination event.
* Pre-existing failing tests and type/lint errors remain (3 tests, 99 `tsc` errors, 46 eslint errors).
* Production data and production backend version remain unverifiable from the repository.

##### 11. Files created / modified (Phase 3 only)

Created: `docs/FEATURE_INTEGRATION_PHASE_3/*` (6 Markdown files, `PHASE_3_VISUAL_GUIDE.html`, 6 screenshots), PROJECT_PHASE_TRACKER, `scripts/demo/build-phase3-test-surveys.mjs`, `src/features/survey-editor/lib/response-populations.ts`, `tests/phase3-flow-parity.test.ts`, `tests/phase3-legacy-compat.test.ts`, `tests/phase3-terminated-consumers.test.tsx`, `server/tests/phase3-terminated-consumers.test.ts`.

Modified: `server/src/controllers/survey.ts` (delete), `server/src/controllers/survey-insights.ts`, `server/src/validators/survey-insights.ts`, `src/features/survey-response/lib/insights-client.ts`, `src/features/survey-response/pages/PublicSurvey.tsx` (one tracking call), `src/features/survey-response/lib/survey-flow.ts` (warning), `src/features/survey-editor/components/SummaryCard.tsx`, `NoResponsesView.tsx`, `AnswersTab.tsx`, `src/features/survey-editor/hooks/useAnswersTab.ts`, `src/features/survey-editor/lib/CSVExporter.ts`.

##### 12. Screenshots
`docs/FEATURE_INTEGRATION_PHASE_3/screenshots/` – no e-mails, tokens or credentials are visible in any image.

##### 13. Tracker
PROJECT_PHASE_TRACKER.

##### 14. Full test suite results
Frontend 306 pass / 2 fail (pre-existing); server 127 pass / 1 fail (pre-existing); 86 new Phase 3 tests all pass; `tsc` 99 (unchanged, pre-existing) frontend / 0 server; eslint 68 problems pre-existing, none in Phase 3 files; frontend and server builds succeed.

##### 15. Local vs production
**Local:** implemented and tested as listed. **Production:** NOT DEPLOYED, production database not accessed, no commit, no push. Phase 4 (staging / QA / release readiness) has not started.

## 7. Phase 4 security and validation results

Phase 4 added server-side answer validation (`SERVER_ANSWER_VALIDATION`), re-evaluated termination on the server, security findings F-01…F-19 and the release-readiness plans. Final status of every finding: section 14.1. Condensed summary:

<a id="src-docs-feature-release-readiness-phase-4-phase-4-summary"></a>

### 7.1 — Phase 4 summary

*Preserved source: former `docs/FEATURE_RELEASE_READINESS_PHASE_4/PHASE_4_SUMMARY.md`.*

#### Phase 4 Summary — Staging, Security, Full QA & Release Readiness

**Release decision: PARTIALLY READY.** Local quality gates pass with no regression, but four mandatory items are blocked or missing: signed-in browser checks (Phase 3 closure), a staging environment, production data compatibility, and the public rate-limit decision. Nothing is committed, pushed or deployed; production was not touched. Phase 5 was not started.

##### 1. Phase 3 closure
Still **PARTIALLY COMPLETE**. No signed-in session exists (`sb_auth_token` absent in both local tabs); no session was logged out or overwritten. The 7 browser checks are BLOCKED; unit/SSR evidence is reported as such. → PHASE_3_CLOSURE_REPORT. To unblock: sign in at `http://localhost:8080/login`.

##### 2. Server-side validation (the main code change)
Before: the API only verified termination. A real-API probe showed required answers, hidden answers, skipped-page answers, bad formats, unknown ids and duplicates were all stored as a normal "submitted" response; malformed ids returned 500.
After: new `server/src/lib/answer-validation.ts` validates and cleans **final** submissions (422 / 400 with question ids; skipped/hidden/unknown/duplicate entries dropped), enforces `disable_completion`, and has a rollout switch `SERVER_ANSWER_VALIDATION`. 34 real-API cases before/after + 46 automated tests, including a 500-case parity fuzz against the browser's own functions (mutation-checked). No schema change; existing data untouched.

##### 3. Security findings (read-only audit)
Fixed in the working tree: server-side validation (F-01), non-user JWT accepted as login (F-02), public survey payload leaking owner id / notification recipients / automation rules / retention (F-03), unbounded rate-limit map (F-04), missing CORS header (F-05), 500 on malformed ids (F-07).
Open: **F-08 public rate limit (decision, high)**, F-12 default production origin in CORS, F-06 CSP/HSTS, F-09 in-memory limiter, F-10 `debug_token.js`, F-11 stray tracked files, F-13 stale config test, F-17 health check without DB. → SERVER_VALIDATION_AND_SECURITY_AUDIT.

##### 4. Regression
Respondent flow verified in a real browser on desktop and mobile (no overflow, validation, progress, hidden-required, skip, termination, refresh-restore, submit, retry). Editor, Answers, analytics, CSV and bulk-delete are covered by automated tests only; browser verification is BLOCKED. Back button not tested. → FULL_REGRESSION_TEST_REPORT.

##### 5. Quality gates vs baseline

| Gate | Baseline | Phase 4 |
|---|---|---|
| Frontend tests | 306 / 2 fail | **313 / 2 fail** |
| Server tests | 127 / 1 fail | **166 / 1 fail** |
| Frontend `tsc` | 99 | **99** |
| Server `tsc` | 0 | **0** |
| ESLint | 68 | **68** |
| Builds (frontend, server) | OK | **OK** |

Pre-existing (unchanged): the 3 failing tests, 99 `tsc` errors, 68 ESLint problems. New regressions: none. Fixed in Phase 4: see §3. Remaining blockers: see §7.

##### 6. Production compatibility and staging
Production surveys/DB cannot be inspected read-only → **BLOCKED** (SQL for the owner supplied, untested). **No staging exists**; an infrastructure list, env checklist, DB-isolation plan, deployment order and rollback plan are prepared; nothing was created. → PRODUCTION_COMPATIBILITY_AUDIT, STAGING_READINESS_PLAN, DEPLOYMENT_AND_ROLLBACK_PLAN.

##### 7. Deployment blockers
1. Phase 3 signed-in checks (needs user login).
2. No staging environment (needs approval to create).
3. Production data compatibility unknown (needs read-only data).
4. F-08 rate-limit decision (and verification of the client IP seen behind Vercel).
5. Explicit approval to commit / deploy.
6. Deploy order constraint: API first (`monitor`), then frontend, then `enforce`.

##### 8. Files
**Created:** `server/src/lib/answer-validation.ts`; `server/tests/phase4-answer-validation.test.ts`; `server/tests/phase4-rate-limit-prune.test.ts`; `tests/phase4-server-validation-parity.test.ts`; `docs/FEATURE_RELEASE_READINESS_PHASE_4/` (9 documents, 9 screenshots, `evidence/`).
**Modified:** `server/src/controllers/survey.ts`; `server/src/middleware/auth.ts`; `server/src/middleware/rate-limit.ts`; `server/src/app.ts`; `server/src/lib/survey-flow.ts` (Phase 2 file, refactored: `walkSurvey` + exports); PROJECT_PHASE_TRACKER.
**Not touched:** frontend source, Prisma schema/migrations, `vercel.json`, Railway config, any `.env`.

##### 9. Screenshots (`screenshots/`)
01 terminated state restored after refresh (desktop) · 02 required validation (desktop) · 03 numbers page: required + progress 40 % (desktop) · 04 choices page: progress 60 %, hidden-required (desktop) · 05 submission success (desktop) · 07 validation + progress (mobile) · 08 termination screen (mobile) · 09 skip-to-question, 2 of 3 pages (mobile) · 10 submission success (mobile).

##### 10. Next step
Wait for approval. Suggested order: (a) user signs in → agent closes Phase 3 checks; (b) decision on F-08/F-12; (c) approval to create staging; (d) owner runs the read-only SQL; (e) only then a commit/PR and Phase 5 planning.

## 8. Phase 5 — final audit and closure

### 8.1 What this final audit did (2026-12-21)

1. Re-read the complete history and re-ran every quality gate instead of trusting earlier numbers.
2. Found that the owner had **already committed and pushed everything as `e18aa81` to `main` at 14:49 IST**. Vercel deployed it automatically 13 seconds later; the Railway API had **not** been updated 30 minutes afterwards (last check 15:19 IST) (details in section 23).
3. Re-ran the real-HTTP probes (34 enforce cases, 17 monitor cases, rate-limit probe, security header / CORS / health checks) against a freshly started API using the updated dependencies; results are identical to the Phase 4/5 evidence.
4. Ran a real-browser respondent regression at **390 × 844** and **1440 × 900** (load, randomization, required validation, skip/jump, submit, termination, refresh restore) and found a **new bug** (8.4 #1) which was fixed and re-verified.
5. Audited dependencies (`npm audit`), patched all semver-compatible vulnerabilities including a **critical** server one, and documented the rest.
6. Verified the Vercel project through the owner's authenticated Vercel CLI (read-only calls); could **not** verify Railway (no CLI/API token available) — reported as such.
7. Consolidated all documentation into this file.

### 8.2 Phase-by-phase re-audit result

| Phase | Re-audit evidence | Result |
|---|---|---|
| 0 | Frontend 316/316 and server 195/195 tests; respondent flow, public API, auth guards and health endpoints exercised by real HTTP; builds pass | **PASS** (original functionality intact). Editor / dashboard pages BLOCKED in browser (no session) |
| 1 | Respondent lifecycle in the browser: load, welcome, randomized order with fixed-first/last, required validation, navigation, progress, submit (201), thank-you, refresh restore, draft hygiene (fixed) | **PASS** respondent; **BLOCKED** builder lifecycle (create/edit/save/reload/publish/duplicate, all question types in the editor) |
| 2 | Server flow tests + parity tests (client = server) + browser: skip to question, jump, termination (HTTP 200, status `terminated`, end screen persists after reload), randomization with fixed items, NPS | **PASS** (runtime); editor side BLOCKED |
| 3 | Consumer tests (`phase3-terminated-consumers`, CSV escaping / formula-injection tests) pass; API tamper / duplicate / unauthorized cases pass; Answers tab, CSV download, NPS editor, logic editor, bulk delete in a real browser | server/unit **PASS**; **8 authenticated browser checks BLOCKED** |
| 4 | Enforce-mode probe 34/34 identical to the earlier evidence; monitor-mode probe 17 cases accepted with 14 log lines, no personal data; F-06/08/09/10/11/12/13/17/20/21 re-verified (section 14) | **PASS** locally |
| 5 | Section 8.3–8.7, 23, 26, 27 | **PARTIALLY COMPLETE** |

### 8.3 Check-by-check results of this audit

| Area | Result | Evidence |
|---|---|---|
| Frontend unit/integration tests | **PASS** | `npx vitest run`: 316 passed / 0 failed (75 files) |
| Backend unit/API/security tests | **PASS** | `cd server && npx vitest run`: 195 passed / 0 failed (38 files) |
| Frontend / backend builds | **PASS** | `npm run build` (3637 modules, chunk-size advisory only); `cd server && npm run build` (tsc) |
| Production-mode start of the built server | **PASS** | `NODE_ENV=production node dist/index.js`: `/health` 200, `/health/ready` 200 `{status:ok,database:ok}`, HSTS + CSP headers present |
| Docker image build | **BLOCKED** | Docker is not installed on this machine; the same steps (`npm ci`, `prisma generate`, `npm run build`, `migrate deploy`, `npm start`) were run individually |
| Server answer validation enforce / monitor | **PASS** | 34 + 17 real-HTTP cases (identical to earlier evidence); unknown question ids and answers to hidden/skipped questions are **dropped, not stored** (documented design: lenient on stale clients, strict on structure and required fields) |
| Rate limiting | **PASS** | 50 respondents × 10 events behind one IP: 0 false 429; single-session flood stops at 120; unlock limited to 10 then 429; spoofed `X-Forwarded-For` does not change the bucket |
| Authz | **PASS** | 401 on all owner endpoints without a token; response-session token rejected as Bearer; other response's token 403; 2FA challenge token rejected as a session |
| Desktop 1440 × 900 respondent | **PASS** | `scrollWidth = clientWidth = 1440`, termination page restored after reload |
| Mobile 390 × 844 respondent | **PASS** | `scrollWidth = clientWidth = 390`; no clipped controls; screenshots in `docs/FINAL_PROJECT_RELEASE/screenshots/` |
| Browser console / API errors during the run | **PASS** | 0 `console.error`, 0 failed requests except the intentional validation (blocked Next) and the pre-fix "already submitted" repro |
| Authenticated browser checks (Answers desktop + mobile, CSV, NPS editor, logic editor, counts, terminated rows, bulk delete, editor lifecycle) | **BLOCKED** | no signed-in session; the owner declined/cancelled the sign-in prompt twice; credentials are never guessed |
| Production legacy-data audit | **BLOCKED** | no read-only production credentials or snapshot; see 11.4 |
| Staging | **BLOCKED** | not created (paid infrastructure needs approval) |
| Railway API auto-deploy | **NOT EVIDENCED** | see 23 |

### 8.4 Bugs found and fixed in this audit (uncommitted working-tree changes)

| # | Severity | Bug | Fix | Test |
|---|---|---|---|---|
| 1 | Medium (respondent UX / data hygiene) | After a **successful submit** the public form never cleared its local draft, and a late effect could re-create it. Reloading the page resumed the *already submitted* response; the next submit or termination then failed with **"Response has already been submitted"**. Reproduced in a real browser (draft still present 3 s after a 201). | `useSurveyResponseLogic` gained `markSubmitted()` (clears the draft and blocks late draft writes); `PublicSurvey` calls it after `submitResponse` | `tests/use-survey-response-session.test.ts` (new case) + browser re-run: draft gone after submit, reload shows a fresh survey |
| 2 | Low | Two stale frontend tests (asserted UI copy / a `max-w-6xl` class that earlier commits deliberately removed) | assertions updated to the shipped design (`max-w-none`, no "Respondent answer field" caption); nothing deleted or skipped | frontend now 316/316 |
| 3 | Low (type safety) | `duplicateProtection.appliesTo` type lacked the value the editor and server really use (`submitted_and_partial`); `SurveySidebar` passed a prop the component does not accept; `ComputedFieldsCard` boolean value typing | types / props corrected, no behaviour change | `tsc` 15 → 12, tests green |
| 4 | **Critical / High (dependencies)** | `npm audit` (production deps): server had 1 critical (`proxy-addr`) plus `body-parser`, `multer`, `qs`, `semver`; frontend had `react-router-dom` open-redirect and `uuid` | `npm audit fix` on the server (53 packages updated within semver, 32 removed) and `npm update react-router-dom react-router @remix-run/router uuid` on the frontend | server 195/195, frontend 316/316, both builds, live probes re-run on the updated tree. **Remaining advisories: section 14.4** |
| 5 | Hygiene | Tracked stray `src/components/ui/sonner.tsx.bak` (identical to `sonner.tsx`, referenced nowhere) | deleted | build + tests |
| 6 | Deployment | No Railway health check configured | `server/railway.toml`: `healthcheckPath = "/health/ready"`, `healthcheckTimeout = 120` (takes effect on the next Railway deploy; a failing check keeps the previous deployment serving) | verified `/health/ready` locally against the built server |

### 8.5 Findings about the live production state (read-only observations)

| Observation | Impact |
|---|---|
| **Vercel serves the new frontend (`e18aa81`) while the Railway API still runs the old code** (checked repeatedly 14:55–15:19 IST: `/health/ready` → 404, API headers lack the new CSP). | Version skew. The new frontend sends `submissionMode:'terminated'` and `form_terminate` insight events; the **old API ignores `submissionMode:'terminated'` and would store a screened-out respondent as a normal `submitted` response**. No production survey uses termination rules yet, so no data is affected today — **do not create termination rules in production until the API is deployed**. |
| The old production API still returns owner-private fields (`userId`, `teamId`, `notifications`, `retention`) in the **public** survey payload (one read-only public GET). | The Phase 4 fix F-03 is not live until the API deploys. |
| Production survey sample (public code `oI57qn7S1hg`): 1 text question, no logic, no pages. | Compatible, but **one sample is not a compatibility audit** (11.4). |


## 9. Complete feature inventory

The authoritative feature catalogue (final), the original Phase 0 inventory and the feature test matrix are in git history; the final catalogue follows. New in Phases 1–5: NPS question, randomization, termination / screen-out, jump / skip / complete actions, AND/OR condition groups, numeric operators, validation limits, server-side validation, endpoint-specific rate limits, readiness endpoint.

<a id="src-docs-final-project-release-final-feature-catalog"></a>

### 9.1 — Final feature catalog

*Preserved source: former `docs/FINAL_PROJECT_RELEASE/FINAL_FEATURE_CATALOG.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### Final Feature Catalog

Source of truth: code in the working tree (`src/types/survey.ts`, `src/features/**`, `server/src/**`) and the Phase 0–5 test evidence. "Verified" = executed in a test or browser run (see FINAL_TEST_REPORT); signed-in editor items are marked BLOCKED.

##### 1. Question blocks and controls (36 insertable block types)

| Group | Block types |
|---|---|
| Text input | `shortText`, `longText`, `number` (min / max value), `email`, `phoneNumber`, `link`, `date`, `time` (+ date range via date-time picker) |
| Choice | `multipleChoice`, `dropdown`, `checkboxes`, `multiSelect` — options with media, “Other”, `fixed` position, badge style (off / letters / numbers) |
| Scales | `rating`, `linearScale` (start / end / step, labels), Likert 5 / 7 / 10, **`nps`** (0–10) |
| Structured | `ranking`, `matrix` |
| Special | `fileUpload`, `signature`, `payment`, `recaptcha` (UI-level), `hiddenField`, `calculatedField` |
| Content blocks | `title`, `heading`, `heading1`–`heading3`, `textBlock`, `label`, `divider`, `pageBreak`, `image`, `video`, `audio`, `embed` |
| Common controls | required / optional, description, placeholder, min / max length, media, visibility, conditional logic, per-question settings popover, inline editor |

##### 2. Logic

* **Operators:** `is`, `isNot`, `isAnyOf`, `isNotAnyOf`, `isEmpty`, `isNotEmpty`, `greaterThan`, `greaterThanOrEqual`, `lessThan`, `lessThanOrEqual`.
* **Combination:** top-level `match: all | any` plus nested **groups** each with `all | any` (AND/OR).
* **Actions:** `show_block`, `hide_block`, `jump_to_page`, `jump_to_block`, `terminate_survey` (custom title / message), `disable_completion`.
* **Legacy:** `conditionalLogic {dependsOn, operator: equals | notEquals | isAnswered | isNotAnswered}` still evaluated.
* **Rules are evaluated when the respondent leaves the trigger page** (latest page among the rule's source questions). Jumps go forward only. A rule **without conditions applies to every respondent** (the editor warns).
* **Termination flow:** matching `terminate_survey` rule → respondent sees the screened-out page; the client submits `submissionMode: terminated`; the **server re-evaluates the rule** and refuses a "terminated" claim that no rule supports, and refuses a normal submission that must have terminated. Stored as `status: terminated` with `metadata.termination`. Terminated responses are excluded from completed counts, CSV and summaries; they are counted as “screened out” and appear in Submissions with a badge.
* **Branching:** `jump_to_page` / `jump_to_block` skip pages; answers belonging to skipped pages are dropped (client and server).

##### 3. Randomization

Seeded shuffle (xmur3 + mulberry32); the seed is the response id (stored in `metadata.randomization.seed`), so the order is **stable across refresh / Previous / restore and different between respondents**. `randomizeOptions` shuffles options; `randomizationGroup` shuffles questions that share a group **within a page**; options with `fixed` and content blocks keep their position.

##### 4. NPS

Score 0–10 (stored as the number). Categories: **detractor 0–6, passive 7–8, promoter 9–10**. Optional follow-up prompt per category (defaults: promoter “What did we do well?”, passive “What could we do better?”, detractor “What went wrong, and how can we improve?”), each can be required; the follow-up is stored under `<questionId>::followup`. **NPS = % promoters − % detractors** (range −100…+100), computed from completed responses only; `metadata.nps` stores `{score, category}` per question. CSV adds Promoters / Passives / Detractors / NPS summary rows.

##### 5. Editor workflow (verified except signed-in parts)

Create → add / edit blocks (inline editor, settings popover, block inserter) → logic card per question → welcome / thank-you pages, appearance, branding, share metadata, delivery modes, retention, notifications → autosave / manual save with revisions (list / restore) → publish → share link `/p/<publicCode>`. Warnings: jump / terminate rule without conditions.

##### 6. Respondent workflow (verified)

Welcome → Start (creates a response session, signed 2-hour token) → pages with progress → required / format validation → conditional visibility → branching / termination → draft restore on refresh and after browser Back / Forward → Submit (duplicate and tampered submissions rejected) → thank-you / redirect. Mobile 390 px: no horizontal overflow.

##### 7. Answers and analytics

Summary (counters, completion, screened-out, last received, per-question charts, NPS card), Submissions (table, status badges, filters, sorting, pagination, response details, bulk delete), CSV export (completed only; quotes escaped; formula-injection guard), insights (views, starts, submits, terminate events, question drop-off). Signed-in verification: **BLOCKED**.

##### 8. API architecture

REST under `/api` (Express 5): `auth/*` (register, login, 2FA, reset, profile), `surveys/*` (CRUD, public GET by code, `response-session`, `respond`, `public/:code/access|insights`, revisions, responses, insights, recordings), `teams/*`, `invitations/*`, `custom-domains/*`, `upload*`, `system/capabilities`, health: `/health`, `/api/health`, **`/health/ready`**, **`/api/health/ready`**.
Controls: JWT (HS256, 24 h) for users; scoped 2-hour tokens for response sessions and password-protected forms; rate limits (see RATE_LIMIT_DECISION); zod / manual validation; server answer validator.

##### 9. Database behaviour

MySQL 8 via Prisma (MariaDB adapter). `Survey.questions` is JSON (the full block definition, including `logic`); `SurveyResponse.answers` JSON list of `{questionId, value}`; `status` ∈ draft / partial / submitted / terminated (free string); `metadata` JSON (randomization seed, NPS, termination); `SurveyInsightEvent.eventType` free string (`form_view`, `form_start`, `question_reached`, `form_submit`, `form_terminate`). Two migrations (`mysql_init`, `user_two_factor`); **none added** in Phases 1–5. The container runs `prisma migrate deploy` on start.

##### 10. Security controls

See FINAL_SECURITY_AUDIT: session-token separation, ownership checks, public payload minimisation, server validation, CORS allow-list, rate limits, security headers, upload controls, generic errors, no secrets in logs.

##### 11. Deployment architecture

See FINAL_DEPLOYMENT_REPORT §1.

## 10. Frontend and backend architecture

### 10.1 Frontend (`src/`)

* Entry: `main.tsx` → `App.tsx` (React Router); providers for auth (`src/providers/auth`), React Query, theme, team context. API access through `src/lib/api.ts` (`apiFetch`) with base URL logic in `src/lib/api-url.ts` (`VITE_API_URL` or same-origin `/api`).
* Feature modules: `features/auth` (login, 2FA), `features/survey-editor` (editor, Logic, Answers, Settings, Preview), `features/survey-response` (public respondent app, flow engine, randomization, drafts), `features/survey-analysis` (insights).
* Respondent draft handling: `features/survey-response/lib/response-draft-storage.ts` + `hooks/survey/useSurveyResponseLogic.ts` (draft per public code; cleared on submit — fixed in this audit).
* Tests (Vitest, SSR `renderToStaticMarkup`, plus pure-logic suites) in `tests/`.

### 10.2 Backend (`server/src/`)

* `app.ts` — middleware (CORS allow-list, security headers, JSON limits, rate limits) and all routes (list in section 12). `config.ts` — environment parsing (`trustProxyHops`, origins, secrets). `controllers/` — auth, survey, team, domain, insights. `lib/` — `survey-flow.ts`, `answer-validation.ts`, `duplicate-protection.ts`, public-form access, CSV/automation helpers. `middleware/` — `auth.ts`, `rate-limit.ts`, `public-rate-limits.ts`.
* Tests (`server/tests`, Vitest + supertest, Prisma mocked): 38 files / 195 tests.

### 10.3 Detailed architecture documents
The detailed code-base architecture and API/database-flow write-ups are in git history (see the last section); the live route and API reference is in section 12.


## 11. Database schema and compatibility

### 11.1 Schema summary (Prisma, MySQL 8 — `server/prisma/schema.prisma`)

Models: `User` (email, passwordHash, status `pending|approved|rejected`, role `user|admin`, 2FA fields), `Team`, `TeamMember` (roles), `Folder`, `Survey` (public code, JSON questions/settings/appearance/branding/notifications/retention/hiddenFields, publish flags), `SurveyResponse` (`status` free string, `answers` JSON, `metadata` JSON, participant, soft delete / purge fields), `QuestionRecording`, `ResponseDeletion`, `TeamInvitation`, `SurveyRevision`, `SurveyInsightEvent`, `CustomDomain`, `DomainRoute`, `PasswordResetToken`. Migrations: `20260326120000_mysql_init`, `20260327120000_user_two_factor`. **No migration was added in Phases 1–5**; `prisma migrate deploy` (run by the Docker `CMD` on every start) is a no-op for this release.

### 11.2 Compatibility rules the code relies on

* `SurveyResponse.status = 'terminated'` is a normal string value — no enum change. Consumers (summary counts, completion rate, CSV, insights, bulk delete) were updated in Phase 3 to treat it separately from `submitted`.
* Questions are stored as JSON; new fields (conditions, actions, `termination`, NPS settings, randomization) are optional, so legacy surveys without them behave exactly as before. Legacy `jump_to_page` rules without conditions are supported by the flow engine (Phase 3 `legacy-compat` tests).
* Answers may be stored in older shapes (string, array, object). The server validator accepts the known shapes and only rejects structurally invalid bodies (`answers` not a list of `{questionId, value}`).

### 11.3 Local vs production data

Production data known from earlier phases: a small MySQL restored from a verified local dump (3 users, 2 surveys, 3 responses at restore) plus smoke-test rows; no larger legacy dataset was ever available. See git history for the *Production deployment status* and *Database verification* documents.

### 11.4 Production legacy-data audit — **BLOCKED**

No read-only production credentials, snapshot or dump is available to the assistant, and none may be created. Prepared and ready:

* `server/scripts/legacy-compat-audit.ts` — read-only audit (surveys, `jump_to_page`, rules without conditions, termination rules, response statuses / metadata / answer shapes); prints aggregate JSON, exit code 2 on blockers. Run it against a **snapshot or a read-only database user**.
* `docs/FINAL_PROJECT_RELEASE/evidence/production_readonly_queries.sql` — four read-only `SELECT` queries (syntax verified on local MySQL) for the same questions.
* Local run output for reference: `docs/FINAL_PROJECT_RELEASE/evidence/legacy_compat_audit_LOCAL_output.json`. Local data must not be used to claim production compatibility.

## 12. API endpoint and integration overview

### 12.1 Route overview (from `server/src/app.ts`)

| Area | Endpoints (all prefixed `/api` unless noted) | Auth |
|---|---|---|
| Health | `GET /health`, `GET /health/ready`, `GET /api/health`, `GET /api/health/ready`, `GET /api/system/capabilities` | public |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/2fa/login`, `/auth/request-reset`, `/auth/reset-password`; `GET/PUT /auth/profile`, `POST /auth/password`, `GET /auth/export`, `DELETE /auth/profile`; 2FA `status/setup/enable/disable`; admin `GET /auth/admin/pending`, `PUT /auth/admin/profiles/:id` | login/register rate-limited; rest `auth` |
| Surveys (owner) | `GET/POST /surveys`, `GET/PUT/DELETE /surveys/:id`, folders `/surveys/folders…`, `GET /surveys/:id/responses`, `DELETE /surveys/:id/responses`, `/surveys/:id/insights`, `/surveys/:id/revisions…`, recordings | `auth` |
| Public respondent | `GET /surveys/public/:code`, `POST /surveys/public/:code/access`, `POST /surveys/public/:code/insights`, `POST /surveys/:id/response-session`, `GET /surveys/respond/session/:responseId`, `POST /surveys/respond` (+ recording upload) | optional auth + public rate limits + response-session token |
| Teams | `/teams…`, `/teams/:id/members…`, `/teams/:id/invitations…`, `/invitations…` | `auth` |
| Custom domains | `GET /custom-domains/resolve` (public), CRUD `/custom-domains…`, routes | `auth` |
| Uploads | `POST /upload`, `POST /upload/branding`; static `/uploads/*` | `auth` + rate limit |

### 12.2 Integration notes

* Submission body: `{ surveyId, responseId, answers:[{questionId,value}], metadata, submissionMode? }` + header `x-response-session-token`. `submissionMode` is `partial` or `terminated`; the server re-evaluates termination rules itself (`403 SURVEY_TERMINATED`, `422 NO_TERMINATION_RULE`).
* Status values: `draft`, `partial`, `submitted`, `terminated`.
* Error contract: JSON `{ message, code? }`; validation failures 422 with `issues`.

<a id="src-docs-api"></a>

### 12.3.1 — API reference

*Preserved source: former `docs/API.md`.*

#### API Documentation

Base path: `/api` (except `/health` and static `/uploads/avatars/*`).

Auth: `Authorization: Bearer <jwt>` unless marked public. JWTs expire in 24h (single access token; no refresh-token store).

##### System

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | public | Liveness |
| GET | `/api/system/capabilities` | public | Feature flags / capability matrix |

##### Auth

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | public | Create account (first user becomes admin) |
| POST | `/api/auth/login` | public | Login → `{ token, user }` |
| POST | `/api/auth/request-reset` | public | Request password reset email |
| POST | `/api/auth/reset-password` | public | Reset password with token |
| GET | `/api/auth/profile` | JWT | Current user |
| PUT | `/api/auth/profile` | JWT | Update profile |
| POST | `/api/auth/password` | JWT | Change password |
| GET | `/api/auth/export` | JWT | Export account data |
| DELETE | `/api/auth/profile` | JWT | Delete account |
| GET | `/api/auth/admin/pending` | admin JWT | Pending approvals |
| PUT | `/api/auth/admin/profiles/:id` | admin JWT | Approve/reject user |

##### Folders

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/folders` | JWT | List folders |
| POST | `/api/folders` | JWT | Create folder |
| PUT | `/api/folders/:id` | JWT | Update folder |
| DELETE | `/api/folders/:id` | JWT | Delete folder |

##### Surveys

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/surveys` | JWT | List surveys |
| POST | `/api/surveys` | JWT | Create survey |
| GET | `/api/surveys/:id` | JWT | Get survey |
| PUT | `/api/surveys/:id` | JWT | Update survey |
| DELETE | `/api/surveys/:id` | JWT | Delete survey |
| GET | `/api/surveys/public/:publicCode` | optional | Published survey payload |
| POST | `/api/surveys/public/:publicCode/access` | public | Unlock password-gated form |
| POST | `/api/surveys/public/:publicCode/insights` | public | Track insight event |
| POST | `/api/surveys/respond` | optional | Submit / upsert response |
| POST | `/api/surveys/response-session` | optional | Start partial response session |
| GET | `/api/surveys/response-session/:id` | optional | Get response session |
| GET | `/api/surveys/:id/responses` | JWT | List responses |
| DELETE | `/api/surveys/:id/responses` | JWT | Soft/hard delete responses |
| GET | `/api/surveys/:id/revisions` | JWT | Version history |
| POST | `/api/surveys/:id/revisions/:revisionId/restore` | JWT | Restore revision |
| GET | `/api/surveys/:id/insights` | JWT | Analytics aggregates |
| GET | `/api/surveys/:surveyId/recordings` | JWT | List recordings |
| POST | `/api/surveys/recordings/upload` | optional | Upload recording (multipart) |
| GET | `/api/surveys/recordings/:id/file` | JWT/session | Stream recording |
| DELETE | `/api/surveys/recordings/:id` | JWT | Delete recording |

##### Teams

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/teams` | JWT | List teams |
| POST | `/api/teams` | JWT | Create team |
| PUT | `/api/teams/:id` | JWT | Update team |
| DELETE | `/api/teams/:id` | JWT | Delete team |
| GET | `/api/teams/:id/members` | JWT | List members |
| PUT | `/api/teams/:id/members/:memberId` | JWT | Update role |
| DELETE | `/api/teams/:id/members/:memberId` | JWT | Remove member |
| POST | `/api/teams/:id/invitations` | JWT | Invite |
| GET | `/api/teams/:id/invitations` | JWT | List team invitations |
| GET | `/api/invitations` | JWT | Invitations for current user |
| POST | `/api/invitations/:id/accept` | JWT | Accept |
| POST | `/api/invitations/:id/reject` | JWT | Reject |

##### Uploads

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/upload` | JWT | Avatar upload |
| GET | `/uploads/avatars/*` | public | Static avatar files |

##### Notes

- Custom domain controller code exists under `server/src/controllers/custom-domains.ts` but is **not mounted** in `app.ts` in the upstream project; the README endpoints for `/custom-domains` are not live until wired.
- CSV export is performed on the frontend from response payloads returned by the API.

## 13. Authentication and authorization

* **Passwords:** `bcryptjs` hash (cost 10). New accounts start with `status = "pending"` and must be approved by an admin (`/api/auth/admin/*`) — this is why a throw-away test account cannot simply be created for browser tests.
* **User session JWT:** `HS256`, `{ userId }`, 24 h, no refresh token and no server revocation (accepted risk, product decision). `jwt.verify` is pinned to `algorithms: ['HS256']`.
* **Two-factor authentication:** password step returns a **5-minute challenge token** `{ userId, purpose: '2fa-login' }`; `/api/auth/2fa/login` exchanges it for a session. Since **F-20** (fixed) `auth` / `optionalAuth` reject any token carrying a `purpose` or `scope` claim, so a challenge token can no longer be used as a session. `TWO_FACTOR_ENABLED` defaults to true. Backup codes are stored hashed.
* **Respondent tokens:** the response-session token (`scope: response-session`, 2 h) is bound to one response id + survey id and sent in `x-response-session-token`; the password-protected-form access token (`scope` public-form, 2 h) is bound to the public code. Neither is accepted as a user session.
* **Authorization:** every owner endpoint (`/api/surveys`, `/:id`, responses, insights, recordings, revisions, folders, teams, domains, upload) sits behind `auth`; survey access additionally checks ownership or team role (`owner`/`admin` for management actions). Public endpoints: `GET /surveys/public/:code` (sanitised payload), `POST /surveys/:id/response-session`, `POST /surveys/respond`, `GET /surveys/respond/session/:id`, insight events, password unlock, `GET /health*`, `GET /custom-domains/resolve`.
* **Rate limits** (per process, in memory): login / register / password reset / invitation / upload have their own limits; public endpoints use the endpoint-specific limits of section 8.6.
* **Evidence:** 401 for every owner endpoint without a token, 403 for foreign/absent response tokens, challenge token rejected as session — see the real-HTTP cases in 16.3 and `server/tests/phase5-security.test.ts`.


## 14. Security audit and resolved findings

### 14.1 Final status of every tracked finding

| ID | Topic | Final status (re-verified 2026-12-21) |
|---|---|---|
| F-01 | Server-side answer validation | **FIXED** — enforce / monitor re-probed with real HTTP |
| F-02 / F-20 | Token confusion — 2FA challenge accepted as session | **FIXED** — unit tests + HTTP (`Invalid token`) |
| F-03 | Public payload leaked owner fields | **FIXED in code**; **live production still leaks until the API deploys** (8.5) |
| F-04 / F-09 | Limiter memory growth | **FIXED** — sweep + 50 000 bucket ceiling |
| F-05 | CORS header for response-session token | **FIXED** |
| F-06 | CSP / HSTS | **FIXED** — API: CSP + HSTS (production runtime) + Permissions-Policy + CORP (verified on the built server). Frontend: HSTS, nosniff, referrer, permissions headers **live on Vercel** (verified); CSP is **report-only** by design |
| F-07 | Non-string ids → 500 | **FIXED** (400 `INVALID_REQUEST`) |
| F-08 | Public rate limit too small / IP behind proxy unverified | **FIXED in code**; the real Vercel → Railway client-IP chain is **UNVERIFIED** until staging/production (section 8.6, 27) |
| F-10 | `server/debug_token.js` | **FIXED** — inspected, unreferenced, deleted |
| F-11 | Stray tracked files | **FIXED** — plus `src/components/ui/sonner.tsx.bak` found and deleted in this audit |
| F-12 | CORS allow-list | **FIXED** — explicit origins only; no wildcard + credentials; legacy fallback only when nothing configured |
| F-13 | Stale config test | **FIXED** |
| F-14 | SVG sanitiser is regex based | **ACCEPTED** (auth + rate limit + MIME allow-list + size cap + inert CSP) |
| F-17 | Health / DB health | **FIXED** — `/health/ready`, `/api/health/ready` |
| F-21 | Unlimited public reads | **FIXED** |

### 14.2 Re-verified in this audit

JWT algorithm restriction and scope separation (tests + HTTP); password-protected survey unlock limits; ownership checks; public payload sanitisation (local); rate limiting and trusted-proxy configuration (`TRUST_PROXY_HOPS`, default 1); CORS allow / deny (allowed origin 204 with credentials, `https://evil.example` 403); security headers on the built server; health and readiness; no secrets in tracked files (`git ls-files` scan: only `.env.example` files, migrations and the evidence SQL); no debug scripts; generic error bodies; monitor-log content (survey id, code and counts only).

### 14.4 Dependency audit (`npm audit --omit=dev`, 2026-12-21)

| Package set | Before | After this audit | Remaining |
|---|---|---|---|
| Server (production) | 1 critical, 7 high, 2 moderate | **0 critical, 5 high** | `prisma` / `@prisma/config` / `effect` (CLI-config ReDoS; the only "fix" is a downgrade to `prisma@6.12`, rejected), `nodemailer` (SMTP CRLF injection — only reachable through the mailer, which sends to validated account e-mails and is not wired for password reset), `zod` 3 (memory exhaustion on oversized constrained collections — needs the breaking zod 4 upgrade; request bodies are size-limited) |
| Frontend (runtime bundle) | `react-router-dom` open redirect, `uuid` | both **patched** | build-time tooling advisories (`vite`/`esbuild`, `postcss`, `glob`, `cross-spawn`, `typescript-eslint`) do not ship in the browser bundle; `zod` (needs zod 4) |

These remaining items are **accepted risks with rationale**, not hidden: each needs a breaking upgrade that should be done and tested on staging.


## 15. Known limitations and unresolved blockers

### 15.1 Consolidated list (final)

**Blockers (need the owner):**

1. **Sign in** at `http://localhost:8080/login` so the 8 authenticated browser checks can run (Answers desktop + mobile, CSV download/content, NPS editor save/reload, logic editor warnings, summary + submission counts, terminated rows, bulk delete confirmation, builder lifecycle).
2. **Railway API deployment** — the API is not running the pushed code (section 23).
3. **Production data compatibility** — read-only snapshot or credentials (11.4).
4. **Production environment confirmation** (names only): `DATABASE_URL`, `JWT_SECRET` (≥ 32 chars), `NODE_ENV=production`, `FRONTEND_URL`, `ALLOWED_ORIGINS=https://open-survey-builder.vercel.app`, `UPLOADS_DIR=/data/uploads` on a mounted volume, `SERVER_ANSWER_VALIDATION`, optional `TRUST_PROXY_HOPS`; one API replica (in-memory limiter).
5. **Verified database backup** before the API deployment (restore procedure verified locally only).
6. **Staging** — optional but recommended; needs approval (≈ US$5–12/month).

**Known limitations (not defects):** 12 remaining frontend TypeScript errors (type-level only; one is in unreachable code — `CustomDomainRoutePage` is not routed), 42 ESLint errors / 22 warnings (pre-existing style rules such as `no-explicit-any`), 5 high server advisories needing breaking upgrades (14.4), frontend CSP report-only, JWT sessions not revocable, in-memory rate limits (single replica), Vercel preview deployments proxy `/api` to the **production** API through `vercel.json` (previews are SSO-protected), no CI workflow in the repository.

## 16. Automated test results

### 16.1 Final quality report (executed 2026-12-21, after the last code change)

| Check | Result | Evidence |
|---|---|---|
| Frontend tests | **PASS** — 316 passed / 0 failed (75 files) | `npx vitest run` |
| Backend tests | **PASS** — 195 passed / 0 failed (38 files) | `cd server && npx vitest run` |
| Frontend build | **PASS** | `npm run build` — 3637 modules, warning: chunk size > 500 kB (pre-existing) |
| Backend build | **PASS** | `cd server && npm run build` (`tsc`) |
| Frontend TypeScript | **12 errors** (baseline at start of the program 99; at start of this audit 15) | `npx tsc --noEmit -p tsconfig.app.json`; all in type-level code, none changes runtime behaviour |
| Backend TypeScript | **PASS — 0 errors** | `cd server && npx tsc --noEmit` |
| ESLint | **42 errors, 22 warnings** (baseline 68 problems → 64) | `npx eslint .`; pre-existing style rules, nothing suppressed |
| Security checks | **PASS** with documented accepted risks | 14.1, 14.4 |
| Desktop QA | **PASS** (respondent) / **BLOCKED** (editor, Answers) | screenshots `docs/FINAL_PROJECT_RELEASE/screenshots/` |
| Mobile QA | **PASS** (respondent) / **BLOCKED** (editor, Answers) | same |
| API integration | **PASS** | real-HTTP probes, 16.3 |

**Baseline comparison:** the original baseline at the start of Phase 5 was frontend 313 pass / 2 fail, server 166 pass / 1 fail, frontend tsc 99, ESLint 68. The 2 frontend failures were stale assertions (fixed here, 8.4 #2); the server failure was F-13 (fixed in Phase 5). No test was deleted, skipped or weakened; +28 server tests (`phase5-security`) and +1 frontend regression test (draft hygiene) were added.

### 16.2 Remaining TypeScript errors (12)

`src/components/QuestionCard.tsx` (legacy component, prop typing), `AnswersTab.tsx` (`onSelectGroup` prop not accepted by `ResponsesList`), `FormSettingsCard.tsx` (select union), `QuestionCard.tsx` (feature) `inputType` comparison, `QuestionSettingsPopover.tsx` (`'text'` vs `'string'` value type), `expression-runtime.ts` (boolean in return), `CustomDomainRoutePage.tsx` (props not accepted by `PublicSurvey`; the page is **not routed anywhere**, so it is dead code), `PublicSurvey.tsx` ×5 (generic `Json` union typing of the survey payload). None changes runtime behaviour; fixing them needs typed payload models and should be done with the editor tests available.

### 16.3 Real-HTTP evidence (fresh API instance on updated dependencies)

| Test | Result |
|---|---|
| Server validation, **enforce**, 34 cases (valid paths, required, hidden-required, number format, unknown ids, malformed bodies, termination, tampering, auth) | **identical** to the earlier evidence (`evidence/enforce_group1-3.json`): 201 on valid, 422 `VALIDATION_FAILED`, 400 `INVALID_ANSWERS` / `INVALID_REQUEST`, 403 `SURVEY_TERMINATED`, 422 `NO_TERMINATION_RULE`, 403 foreign tokens, 401 without token |
| Server validation, **monitor**, 17 cases | all accepted (201); 14 `[answer-validation:monitor]` log lines containing only `surveyId`, `ok`, `code`, issue counts |
| Rate-limit probe | 500 events / 50 sessions behind one IP: 0 × 429; 125-event single session: 120 pass then 5 × 429; unlock 10 then 2 × 429; other form unaffected; spoofed `X-Forwarded-For` does not change the bucket |
| Headers / health on the built server (`NODE_ENV=production`) | `/health` 200, `/health/ready` 200 with database ok, CSP + HSTS present |
| Live production (read-only GETs) | Vercel `/health` 200 with new security headers; Railway `/health` 200 but `/health/ready` **404** (old API) |

## 17. Browser testing results

### 17.1 Browser testing performed in this audit (Cursor browser, local app + local API)

| Scenario | Viewport | Result |
|---|---|---|
| Respondent: load survey, welcome, Start | 390 × 844 | PASS |
| Randomization: questions shuffled, "Other (fixed last)" option stays last, FIXED-FIRST/LAST questions anchored | 390 | PASS |
| Required validation: Next blocked without the required choice | 390 | PASS (page unchanged, "required" message shown) |
| Skip rule: "Skip to the final questions" jumps to the target page (page 2), then the final page | 390 | PASS |
| Submit: `POST /api/surveys/respond` **201**, thank-you page, 0 console errors | 390 | PASS |
| Draft hygiene after submit (bug 8.4 #1) | 390 | **FAIL before fix → PASS after fix** (draft removed, reload shows a fresh survey) |
| Termination: "Screen me out" → `POST /respond` **200**, "Screened out" page, draft kept as `terminated` | 390 | PASS |
| Termination persists after reload; no horizontal overflow | 1440 × 900 | PASS |
| NPS respondent (promoter/passive/detractor follow-ups) | 390 and 1440 | PASS (Phase 5 run, screenshots 01–02) |
| Browser Back / Forward | 1440 | PASS (documented: the app keeps one history entry; Back leaves the survey, Forward + Start resumes the draft) |
| **Builder / editor, Answers tab, CSV, NPS editor, logic editor, bulk delete** | 1440 and 390 | **BLOCKED — requires the owner's sign-in** |

Screenshots (evidence, kept): `docs/FINAL_PROJECT_RELEASE/screenshots/01…05-*.png`; earlier phase screenshots: `docs/demo-screenshots/`, `docs/phase4-evidence/`, `docs/phase5a-evidence/`, `docs/FEATURE_*/screenshots/`.

![NPS mobile](docs/FINAL_PROJECT_RELEASE/screenshots/01-respondent-nps-mobile-390.png)
![NPS desktop](docs/FINAL_PROJECT_RELEASE/screenshots/02-respondent-nps-desktop-1440.png)
![Validation mobile](docs/FINAL_PROJECT_RELEASE/screenshots/03-respondent-validation-mobile-390.png)
![Terminated mobile](docs/FINAL_PROJECT_RELEASE/screenshots/04-respondent-terminated-mobile-390.png)
![Terminated desktop](docs/FINAL_PROJECT_RELEASE/screenshots/05-respondent-terminated-desktop-1440.png)

## 18. Desktop and mobile QA

| Check | Desktop 1440 × 900 | Mobile 390 × 844 |
|---|---|---|
| No horizontal overflow (respondent) | PASS (`scrollWidth` = 1440) | PASS (`scrollWidth` = 390) |
| No clipped buttons / fields, readable text (respondent: welcome, questions, NPS, terminated, thank-you) | PASS | PASS |
| No console errors, no failed API calls during the run | PASS | PASS |
| Modal / popover / dropdown behaviour in the **editor** | **BLOCKED** (sign-in) | **BLOCKED** (sign-in) |
| Answers tab layout, tables, filters | **BLOCKED** (sign-in) | **BLOCKED** (sign-in) |

Emulation was set with `Emulation.setDeviceMetricsOverride` and cleared after each run so the owner's browser view is unchanged. Earlier phases recorded additional desktop/mobile evidence for the editor (see the Phase 1–4 documents in git history), but it was **not re-run** in this audit and is therefore not counted as re-verified.


## 19. Build, TypeScript and ESLint results

| Item | Command | Result (2026-12-21) |
|---|---|---|
| Frontend build | `npm run build` | PASS (3637 modules, ~3.8 s) |
| Backend build | `cd server && npm run build` | PASS |
| Frontend TypeScript | `npx tsc --noEmit -p tsconfig.app.json` | 12 errors (details 16.2) |
| Backend TypeScript | `cd server && npx tsc --noEmit` | 0 errors |
| ESLint | `npx eslint .` | 42 errors / 22 warnings (rules: `no-explicit-any` 36, `react-refresh/only-export-components` 13, `react-hooks/exhaustive-deps` 9, `no-case-declarations` 3, others 3) — pre-existing style rules; none suppressed |
| Frontend tests | `npx vitest run` | 316 passed / 0 failed (75 files) |
| Backend tests | `cd server && npx vitest run` | 195 passed / 0 failed (38 files) |
| Docker image build | — | BLOCKED (no Docker on this machine) |


## 20. Environment configuration requirements

### 20.1 Variables by service (names only — values are never documented)

**Railway API service:** `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV=production`, `PORT` (injected), `FRONTEND_URL`, `ALLOWED_ORIGINS` (comma-separated exact origins; `CORS_ORIGINS` alias), `UPLOADS_DIR=/data/uploads`, `SERVER_ANSWER_VALIDATION` (`enforce` default | `monitor` | `off`), `TRUST_PROXY_HOPS` (default 1), `RATE_LIMIT_DIAGNOSTICS` (staging only), `PUBLIC_RATE_LIMIT_*_MAX` (optional overrides), `TWO_FACTOR_ENABLED`, SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`; optional).

**Vercel project:** *no environment variables are required or set* (verified: the project has none). The browser calls same-origin `/api/*`; `vercel.json` rewrites it to the Railway API. `VITE_API_URL` is only for non-Vercel hosting.

**Railway MySQL:** managed service; the API reaches it through `DATABASE_URL`. **Volume:** mounted at `/data/uploads` on the API service.

<a id="src-docs-final-project-release-final-environment-configuration-guide"></a>

### 20.2.1 — Environment configuration guide (Phase 5 snapshot)

*Preserved source: former `docs/FINAL_PROJECT_RELEASE/FINAL_ENVIRONMENT_CONFIGURATION_GUIDE.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### Environment Configuration Guide

Variable **names and requirements only** — no values. Production values must be read by the owner in Railway / Vercel; they were never read by the agent.

##### 1. API (Railway / staging / local)

| Variable | Required | Production | Staging | Local |
|---|---|---|---|---|
| `DATABASE_URL` | yes | production MySQL | **separate** staging MySQL | local MySQL |
| `JWT_SECRET` | yes | ≥ 32 chars, not a placeholder (enforced) | **different** random secret | any |
| `NODE_ENV` | yes | `production` (Dockerfile) | `production` | `development` |
| `PORT` | no | platform | platform | 3011 |
| `FRONTEND_URL` | prod | exact production frontend origin | exact staging origin | `http://localhost:8080` |
| `ALLOWED_ORIGINS` / `CORS_ORIGINS` | **set explicitly** | production origin(s) only | staging origin(s) only | localhost ports merged automatically |
| `UPLOADS_DIR` (`UPLOAD_DIR`) | prod | persistent volume path (`/data/uploads`) | **own** volume | `./uploads` |
| `SERVER_ANSWER_VALIDATION` | no | `monitor` for the first deploy, then `enforce` | `monitor`, then `enforce` | default `enforce` |
| `TRUST_PROXY_HOPS` | no | default `1`; change only after the staging check | as measured | – |
| `RATE_LIMIT_DIAGNOSTICS` | no | **off** | `true` during the chain check | – |
| `PUBLIC_RATE_LIMIT_*_MAX` | no | defaults (see RATE_LIMIT_DECISION) | independent overrides allowed | – |
| `SMTP_*`, `PASSWORD_RESET_ENABLED` | optional | per owner | optional | Mailpit |
| `TWO_FACTOR_ENABLED` | optional | default on | default on | – |

Rules enforced by `server/src/config.ts`: `DATABASE_URL` and `JWT_SECRET` required; production rejects short / placeholder secrets; origins are normalised (`scheme://host[:port]`), wildcards and non-http(s) entries are dropped; in production the built-in legacy origin is used **only** when no origin variable is set (logs a warning).

##### 2. Frontend (Vercel)

| Setting | Value |
|---|---|
| `VITE_API_URL` | **leave unset** (same-origin `/api`, rewritten by `vercel.json`) |
| `vercel.json` rewrites | currently point to the **production** API → staging needs its own config file |
| `vercel.json` headers | HSTS, nosniff, referrer policy, permissions policy, `X-Frame-Options: SAMEORIGIN` (except `/p/*`), CSP **report-only** |

##### 3. Checklist the owner must confirm in the dashboards (cannot be read from the repository)

- [ ] Railway production: `ALLOWED_ORIGINS` (or `FRONTEND_URL`) contains the exact Vercel production origin → then the fallback is not needed.
- [ ] `JWT_SECRET` is ≥ 32 random characters and differs from staging / local.
- [ ] `UPLOADS_DIR` points at the mounted persistent volume; a recent file still serves after a redeploy.
- [ ] Number of API replicas = 1 (in-memory rate limiter).
- [ ] Auto-deploy settings: which branch triggers Railway / Vercel deployments (see COMMIT_PLAN §3).
- [ ] A recent database backup exists and has been restored at least once into a scratch database.
- [ ] No secret is stored in the repository, docs or screenshots (verified for the working tree in COMMIT_PLAN §1).

##### 4. Isolation rules for staging

Staging must not share the production database, volume, `JWT_SECRET`, SMTP sender or rate-limit state, and its CORS list must not contain the production origin. Before the first staging start compare the **host part** of the staging and production `DATABASE_URL` (do not print the full values).


## 21. Local setup and execution instructions

### 21.1 Quick start (local)

```bash
# 1. MySQL 8 locally (see `scripts/mysql/README`) and server/.env from server/.env.example
cd server && npm ci && npx prisma generate && npx prisma migrate deploy
npm run dev            # API on the PORT in server/.env (this machine: 3011)
# 2. Frontend
cd .. && npm ci && npm run dev    # Vite on http://localhost:8080, proxies /api to the local API
# 3. Tests
npx vitest run && (cd server && npx vitest run)
```

Verify the real ports before testing (`server/.env` → `PORT`, `vite.config.ts` → `server.port` and proxy target). Optional: `docker compose` (see the README), Mailpit for SMTP.

<a id="src-docs-local-setup"></a>

### 21.2.1 — Local setup

*Preserved source: former `docs/LOCAL_SETUP.md`.*

#### Local Development Setup

##### Prerequisites

- Node.js 18+
- MySQL 8.0+ (local install or Docker)
- npm

##### 1. Clone / open this working copy

Work only in this local clone. Do not push migration changes to the upstream GitHub repo unless you intentionally maintain a fork.

##### 2. Environment

```bash
cp .env.example .env
```

Minimum values:

```env
JWT_SECRET=dev-secret-at-least-32-characters-long
DATABASE_URL=mysql://survey:survey@localhost:3306/open_survey
FRONTEND_URL=http://localhost:8080
```

Copy the same `DATABASE_URL` / `JWT_SECRET` into `server/.env` if you run the API with cwd `server/`.

##### 3. Database

###### Option A — Docker Compose MySQL only

```bash
docker compose up db -d
```

###### Option B — existing MySQL

Create database/user matching `DATABASE_URL`, then:

```bash
cd server
npm install
npx prisma migrate deploy
```

##### 4. Install & generate

```bash
npm install
npm --prefix server install
npm --prefix server run prisma:generate
```

##### 5. Run

Terminal 1 — API:

```bash
npm --prefix server run dev
```

Terminal 2 — frontend (Vite on port 8080):

```bash
npm run dev
```

Set frontend API base if needed:

```env
VITE_API_URL=http://localhost:3001/api
```

##### 6. Optional seed

```bash
npm --prefix server run seed:mock-survey
```

##### 7. Tests

```bash
npm test
npm --prefix server test
```

Backend unit tests mock Prisma and do not require a live MySQL instance. End-to-end MySQL verification needs a real `DATABASE_URL`.

## 22. Production architecture

### 22.1 Production architecture (as verified)

* **Vercel** project `open-survey-builder` (GitHub `RiyaSingh-2310/Open-Survey-Builder`, production branch `main`, root directory `.`, framework Vite, build `npm run build`, output `dist`, Node 26.x, **no env vars**, deployment protection on previews). Rewrites: `/api/*`, `/health`, `/uploads/*` → Railway; everything else → `/index.html` except `/assets`. Security headers from `vercel.json` are live.
* **Railway** project `open-survey-builder`: API service (Dockerfile build, root directory must be `server/`), MySQL service, volume `api-volume` at `/data/uploads`. The Docker `CMD` creates the upload directories, runs `prisma migrate deploy` and starts `node dist/index.js`.
* **Data flow:** browser → Vercel (same-origin `/api`) → Railway API → MySQL; uploads served from the volume through `/uploads/*`.
* **Not verifiable from the repository / this machine:** the Railway service settings and variables (no CLI/API token), volume mount state, replica count, backups.

## 23. Automatic deployment configuration

Intended workflow: **GitHub push → Railway API deployment → API health verification → Vercel frontend deployment → frontend/API integration verification.**

### 23.1 Vercel — VERIFIED (read-only, through the owner's authenticated Vercel CLI)

| Item | Evidence | Status |
|---|---|---|
| Repository connected | project link: GitHub `RiyaSingh-2310/Open-Survey-Builder` | PASS |
| Production branch | `main` | PASS |
| Root directory / build / output / framework | `.` / `npm run build` / `dist` / Vite | PASS |
| Environment variables | none (same-origin `/api` through rewrites) | PASS (nothing required) |
| SPA rewrites + API rewrites + security headers | `vercel.json`; live `curl -I https://open-survey-builder.vercel.app/health` shows HSTS, `X-Frame-Options`, CSP-Report-Only | PASS |
| **Automatic deployment on push** | deployment `dpl_9U6aP2qh82W9aoGr8Ra6Ka4XbsjT`: `source: git`, `target: production`, branch `main`, commit `e18aa81`, created **14:49:18 IST — 13 s after the commit**, state READY, aliases updated | **PASS — evidenced** |
| Other branches | previews are created per branch/PR; `vercel.json` rewrites send their `/api` calls to the **production** API; preview URLs are behind Vercel SSO protection (`all_except_custom_domains`) | **RISK, documented** — a staging copy of `vercel.json` is required for real staging |

### 23.2 Railway — NOT EVIDENCED (settings) · new build now observed running

> **Update 2026-12-21 15:40 IST:** the live API now returns `/health/ready` 200 and the new security headers (`live_api_verify.sh`: 13 PASS / 0 FAIL), i.e. the owner deployed a build containing the Phase 1–5 API changes. The Railway settings themselves (source, branch, root directory, variables, volume) are still not inspectable from here, and the exact deployed commit is not visible. See 23.4 and 28.3.

* No Railway CLI or token is available here, so the service's GitHub connection, branch, root directory and variables **could not be inspected**.
* Behavioural evidence: **30 minutes after the push (check at 15:19 IST)** the live API still has no `/health/ready` (404) and still sends the old header set, i.e. **it has not deployed `e18aa81`**.
* Earlier documentation records that GitHub → Railway auto-deploy had been **temporarily disconnected** after competing builds, with deployments done by `railway up` from `server/`.
* **Prepared in this audit:** `server/railway.toml` (Dockerfile builder, restart policy, **new** `healthcheckPath = "/health/ready"`, `healthcheckTimeout = 120`) — this takes effect on the next Railway deployment. The service must have **Root Directory = `server`** (the Dockerfile and `railway.toml` live there).
* **Exact owner action to enable/verify automation:** Railway dashboard → project `open-survey-builder` → service `api` → **Settings → Source**: connect repo `RiyaSingh-2310/Open-Survey-Builder`, branch `main`, root directory `server`; **Settings → Deploy**: confirm Dockerfile builder and that the health-check path shows `/health/ready`; **Variables**: check the list in 20.1. Then redeploy the latest commit (this is the production deployment trigger that was deliberately **not** performed by the assistant).

### 23.3 Safe deployment order (and why the current state is skewed)

1. **Backup** the Railway MySQL (no schema change, but never deploy without a restore point).
2. Set `SERVER_ANSWER_VALIDATION=monitor` on the API (the code default is `enforce`; `monitor` keeps the first deploy observable), confirm `ALLOWED_ORIGINS`.
3. **Deploy the API** (Railway). Wait for the health check `/health/ready` = 200.
4. Verify through Vercel: `GET /api/health/ready`, a normal submission, a termination, an NPS survey, login.
5. Frontend (Vercel) — **already deployed ahead of the API**; if the API cannot be deployed soon and termination rules are needed, use Vercel **Instant Rollback** to the previous production deployment (`open-survey-builder-b2sl6ycrh…`, commit `72b8fd0`) until the API is live.
6. Review the `[answer-validation:monitor]` log lines, then set `SERVER_ANSWER_VALIDATION=enforce` and repeat the smoke tests.
7. Logs / error rates, uploads persistence (upload an avatar, redeploy, confirm it survives), existing surveys and responses readable.

Compatibility: **new API + old frontend** is safe (validation is lenient about unknown ids / hidden answers; old clients never send termination); **new frontend + old API** is **not** safe for termination (8.5) — hence API first.

### 23.4 Railway API runbook (prepared against commit `4408efb`; nothing below has been executed)

**Verified from the repository (local, read-only):**

| Item | Finding |
|---|---|
| Required service settings | Source repo `RiyaSingh-2310/Open-Survey-Builder`, branch `main`, **Root Directory `server`** (repo-root `Dockerfile` is the nginx frontend image; `server/Dockerfile` + `server/railway.toml` are the API). Not inspectable here. |
| Build | `server/Dockerfile` two-stage: `npm ci` → `prisma generate` → `npm run build` (`tsc` → `dist`). |
| Start | `CMD`: create `${UPLOADS_DIR:-/data/uploads}/{avatars,recordings}` → `npx prisma migrate deploy` → `npm start` (`node dist/index.js`). Listens on `0.0.0.0:$PORT` (Railway injects `PORT`). |
| Health check | `server/railway.toml`: `/health/ready`, timeout 120 s, restart ON_FAILURE ×5. |
| Readiness | `/health/ready` and `/api/health/ready` run `SELECT 1`: **200** `{status:ok,database:ok}` only when the DB answers; **503** `{status:degraded,database:unavailable}` otherwise (tested with an unreachable `DATABASE_URL`: 503 after ≈20 s — correct but slow; an optional 5 s timeout around the query would make it fail fast). `/health` is liveness only. |
| Database safety | The only DB command at deploy is `prisma migrate deploy` (applies pending migrations only; never reset / `db push` / seed). No migration was added by this work (`mysql_init`, `user_two_factor` only). `user_two_factor` is additive (`ADD COLUMN` ×4, no drops). The live API already serves 2FA routes (`/api/auth/2fa/status` → 401) and reports `twoFactor.enabled`, so that migration is almost certainly applied already; **unverified** without DB/Railway access. (`docker-compose.yml` has a `db push` fallback — local only, not used by Railway.) |
| Runtime data job | `retention-cleanup` runs 15 s after every boot and hourly: only for surveys whose `retention` setting is enabled it soft-deletes expired responses (writes a `responseDeletion` backup row) and permanently deletes soft-deleted responses past `purgeAfter`. Pre-existing and unchanged since `72b8fd0`, but it is the one thing that can change production data after a (re)start. |
| Uploads | `UPLOADS_DIR=/data/uploads` (Dockerfile default). Code uses `avatars/`, `branding/`, `recordings/` under it (`branding` is created by the uploader at start-up; recordings are served only through the authenticated route). The container runs as root, so a root-owned empty volume is writable. **Mount the existing volume at `/data/uploads`; do not create a new one, or existing files appear lost.** |
| Monitor mode | `SERVER_ANSWER_VALIDATION=monitor` stores answers unchanged and logs `[answer-validation:monitor]` (counts only). Server-side **termination verification still runs in monitor mode** (independent of the mode). |

**Variables (names only — set/verify in Railway, never paste values anywhere):**
`DATABASE_URL` (required), `JWT_SECRET` (required, ≥ 32 chars, not a default), `NODE_ENV=production`, `PORT` (injected), `FRONTEND_URL` and/or `ALLOWED_ORIGINS` = `https://open-survey-builder.vercel.app`, `UPLOADS_DIR=/data/uploads`, `SERVER_ANSWER_VALIDATION=monitor`; optional: `TRUST_PROXY_HOPS` (default 1), `PUBLIC_RATE_LIMIT_*_MAX`, `TWO_FACTOR_ENABLED`, SMTP variables (`SMTP_*`; without them password reset stays disabled). Keep a single replica (rate limits are per process).

**API-first procedure (owner performs steps 1–4):**
1. Railway: take a MySQL backup/snapshot; note the current deployment ID (rollback target).
2. Check Settings → Source (repo, `main`, Root Directory `server`), Deploy (Dockerfile, health check `/health/ready`), Volume (`/data/uploads`), Variables (list above).
3. Deploy the latest `main` (`4408efb`) — this is the production trigger the assistant does not press.
4. Watch the deploy log: `prisma migrate deploy` should report no pending migrations (or only `user_two_factor`), then `Server running`.
5. Run `docs/FINAL_PROJECT_RELEASE/evidence/live_api_verify.sh [API_BASE] [PUBLIC_CODE]` (read-only). Railway counts as deployed **only when it exits 0**.
6. Then (approved, with a dedicated test survey): response-session + termination submission through the Vercel domain, NPS survey, login.
7. Review `[answer-validation:monitor]` logs, then switch to `enforce` and repeat step 6.

**Rollback:** API — Railway → Deployments → previous deployment → Redeploy/Rollback (no schema change to undo; the migration is additive). Frontend — Vercel Instant Rollback to the `72b8fd0` deployment (only needed if termination rules are in use and the API cannot be rolled forward). Never restore the database unless data corruption is shown.

**Executable as soon as access exists:** the 8 authenticated browser checks (Answers tab desktop/390 px, CSV content, NPS editor save/reload, logic-editor warnings, summary vs submission counts, terminated rows, bulk-delete confirmation, builder lifecycle) need a manual sign-in at `http://localhost:8080/login`; the production compatibility audit is `server/scripts/legacy-compat-audit.ts` + `evidence/production_readonly_queries.sql` (read-only; exit 2 on blockers) and needs a read-only `DATABASE_URL`.


## 24. Backup and rollback instructions

### 24.1 Backup and rollback — summary

* **Database:** no migration in this release, so rollback never needs a schema change. Before the API deployment take a MySQL dump (`mysqldump --single-transaction`) or a Railway volume snapshot. The restore procedure was **verified locally**: a 587 KB dump restored into a scratch database with identical row counts (Survey 15/15, SurveyResponse 154/154, User 7/7, SurveyInsightEvent 521/521) and an identical id checksum. A **production** backup has not been confirmed (BLOCKED, owner).
* **Behaviour switches (instant, no redeploy of code):** `SERVER_ANSWER_VALIDATION=monitor` (or `off` only as a short emergency measure — never permanent), `TRUST_PROXY_HOPS`, `PUBLIC_RATE_LIMIT_*_MAX`.
* **Frontend rollback:** Vercel → Deployments → Promote/Instant-Rollback the previous production deployment.
* **API rollback:** Railway → Deployments → redeploy the previous successful deployment (the health check keeps a failing new deployment from replacing a healthy one).
* **Data:** no destructive step exists in this release; do not delete surveys/responses to "roll back".

<a id="src-docs-final-project-release-final-rollback-and-recovery-guide"></a>

### 24.2.1 — Rollback and recovery guide (Phase 5 snapshot)

*Preserved source: former `docs/FINAL_PROJECT_RELEASE/FINAL_ROLLBACK_AND_RECOVERY_GUIDE.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### Rollback and Recovery Guide

The release contains **no database migration**, therefore no rollback ever needs a migration "down" step.

##### 1. Rollback layers (fastest first)

| Situation | Action | Time | Data impact |
|---|---|---|---|
| Validation rejects legitimate respondents | set `SERVER_ANSWER_VALIDATION=monitor` and restart the API (never leave `off` as a permanent workaround) | seconds | none |
| Public rate limit too tight | raise `PUBLIC_RATE_LIMIT_*_MAX` (e.g. `100000`) and restart | seconds | none |
| Wrong client-IP bucket | set `TRUST_PROXY_HOPS` back to `1` and restart | seconds | none |
| Frontend defect | Vercel → Deployments → previous production deployment → **Promote** | instant | none |
| API defect | Railway → previous deployment → **Redeploy** (old image). Do this **after** promoting the old frontend, otherwise the new frontend's terminated submissions hit an old API | 1–2 min | none: responses written by the new API stay readable (same JSON shape; `terminated` is a free-text status) |
| Data corruption (not expected) | restore the pre-release database backup into a **scratch** database first, compare, then decide; restoring in place loses responses collected after the backup — needs explicit approval | – | possible loss |

CORS lock-out (a wrong `ALLOWED_ORIGINS` blocks the frontend): fix the variable and restart; until then the legacy fallback does **not** apply because an explicit list exists.

##### 2. Backup and restore procedure (verified locally, NOT yet on production)

Verified on 2026-12-21 against the local database (`evidence` summarised in FINAL_TEST_REPORT §3): dump 587 KB, restore into a scratch database, row counts and an id checksum identical, scratch database dropped.

```bash
# 1. dump (consistent snapshot, no table locks); credentials via environment, never on the command line
MYSQL_PWD="$DB_PASSWORD" mysqldump -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" \
  --single-transaction --routines --triggers --no-tablespaces "$DB_NAME" > backup-$(date +%Y%m%d-%H%M).sql

# 2. verify by restoring into a NEW scratch database (never into the live one)
mysql -u <admin> -e "CREATE DATABASE restore_check"
mysql -u <admin> restore_check < backup-YYYYMMDD-HHMM.sql

# 3. compare counts / checksum with the source
SELECT COUNT(*) FROM Survey;  SELECT COUNT(*) FROM SurveyResponse;
SELECT MD5(GROUP_CONCAT(id ORDER BY id)) FROM SurveyResponse;

# 4. drop the scratch database; store the dump encrypted and OUTSIDE the repository (backup*.sql is git-ignored)
```

Production: use Railway's database backup / volume snapshot feature **and** a manual dump taken before step 3 of the deployment order. A backup is "verified" only after step 2 succeeded once. Status today: **procedure verified, production backup NOT confirmed.**

##### 3. Failed-step protocol during a production deployment

Stop immediately → save the Railway / Vercel logs and the failing request ids → do not continue blindly → decide the rollback layer from the table above → any destructive step (restoring a database, deleting data) requires explicit approval.

##### 4. After a rollback

Update PROJECT_PHASE_TRACKER (production status), keep the evidence, open a defect with the logs, and re-run the staging suite before the next attempt.

## 25. Final release checklist

| # | Gate | Status |
|---|---|---|
| 1 | Frontend + backend tests green | **DONE** (329/329, 199/199 — section 28.2) |
| 2 | Builds green | **DONE** |
| 3 | No unresolved critical/high **code** finding | **DONE** (5 high dependency advisories accepted, 14.4) |
| 4 | Security headers / CORS / health verified | **DONE** locally; Vercel and Railway live checks pass (28.3) |
| 5 | Authenticated browser checks | **BLOCKED** (owner sign-in) |
| 6 | Production data compatibility audit | **BLOCKED** (read-only access needed) |
| 7 | Verified production DB backup | **BLOCKED** (owner) |
| 8 | Production env vars checked | **BLOCKED** (owner; list in 20.1) |
| 9 | Railway service connected to GitHub `main`, root `server` | **BLOCKED** (owner; 23.2) |
| 10 | Staging (optional) | **NOT CREATED** |
| 11 | API deployed before/with the frontend | **MET** — the Railway API runs the new build (behaviour verified, 28.3) |
| 12 | Post-deploy smoke tests (health, auth, submission, termination, NPS, uploads, existing data) | **PENDING** (checklist in 23.3) |
| 13 | Single Markdown report | **DONE** (this file) |
| 14 | Audit fixes committed and pushed | **PENDING** — the owner pushes (section 27) |


## 26. Final project status

**PARTIALLY COMPLETE.** The code, tests, documentation and local verification are finished; the project is **not** marked fully complete because mandatory items need the owner:

| Phase | Status |
|---|---|
| 0 | COMPLETED (re-verified) |
| 1 | COMPLETED (respondent) · editor re-test BLOCKED |
| 2 | TESTED (runtime) · editor re-test BLOCKED |
| 3 | PARTIALLY COMPLETE — 8 authenticated checks BLOCKED |
| 4 | COMPLETED locally · staging BLOCKED |
| 5 | PARTIALLY COMPLETE |

| Environment | Status |
|---|---|
| Local | **TESTED LOCALLY** — tests 329/329 + 199/199, builds pass, probes pass |
| Staging | **BLOCKED** (not created) |
| Production frontend (Vercel) | **DEPLOYED** (`e18aa81`, auto-deployed) — live smoke checks of headers and `/health` pass; authenticated flows not verified |
| Production API (Railway) | **DEPLOYED** — new build proven behaviourally (28.3); exact commit and Railway settings not inspectable |
| Release readiness | **NOT READY** until the owner items below are closed (see 28.5–28.7) |


## 27. Exact remaining user actions

1. **Review and push the audit fixes** (uncommitted): `src/hooks/survey/useSurveyResponseLogic.ts`, `src/features/survey-response/pages/PublicSurvey.tsx`, `src/types/survey.ts`, `src/components/survey/SurveySidebar.tsx`, `src/features/survey-editor/components/ComputedFieldsCard.tsx`, 3 test files, `server/railway.toml`, `server/.env.example`, both `package-lock.json`, deleted `sonner.tsx.bak`, the consolidated documentation (this file added, ~70 Markdown files removed), 3 new screenshots. A suggested split: (a) dependency lockfiles, (b) draft/submit bug fix + tests, (c) type/test hygiene, (d) deployment config, (e) documentation consolidation.
2. **Deploy the audit fixes** (frontend via push to `main`; API via Railway) only after review and a database backup; keep `SERVER_ANSWER_VALIDATION=monitor` until logs are reviewed, then `enforce` (23.2). The Railway API already runs the Phase 1–5 build (28.3).
3. **Connect Railway to GitHub `main` with root directory `server`** so future pushes deploy automatically; confirm the health-check path.
4. **Sign in** at `http://localhost:8080/login` in the Cursor browser and tell the assistant to run the 8 authenticated browser checks (no credentials need to be shared).
5. **Provide read-only access** (snapshot or read-only DB user) or run `server/scripts/legacy-compat-audit.ts` yourself and share the aggregate JSON (11.4).
6. **Confirm production variables** (names in 20.1; at minimum `ALLOWED_ORIGINS` and `JWT_SECRET`) and that one API replica runs.
7. **Decide on staging** (≈ US$5–12/month) — it is the only way to verify the real Vercel → Railway client-IP chain for rate limiting (`TRUST_PROXY_HOPS`, F-08).
8. Plan the breaking dependency upgrades (zod 4, nodemailer, prisma CLI) on staging.


## 28. Master quality audit — second pass (2026-12-21, after the Railway API deploy)

> **Superseded in part by section 29**: the section 28.4 fixes were later committed as `eae8520` and deployed; the `npm audit`, `tsc` and ESLint figures below are historical, and the "not run" items were executed in section 29.

Working tree at the time of writing: HEAD `92d632d` (docs-only commit on top of `4408efb`) **plus uncommitted changes listed in 28.4** (nothing in this section has been committed, pushed or deployed by the assistant). Local MySQL + local API (`:3011`) + Vite (`:8080`) were used for every functional test; production was only read (GET/HEAD/OPTIONS).

### 28.1 Overall status

**PARTIALLY COMPLETE.** Local functionality, security fixes and responsive layout are verified by execution; production behaviour beyond health/CORS/headers/401 cannot be exercised without an approved production test survey and an authenticated production session (10 live checks BLOCKED), and 8 builder checks plus the auth screens were not run in a browser (see the table; "Not run" is deliberately separate from "Blocked").

### 28.2 Testing summary (actual counts)

| Area | Planned | Passed | Failed | Blocked | Not run | Notes |
|---|---|---|---|---|---|---|
| Frontend (vitest) | 329 | 329 | 0 | 0 | 0 | 77 files; +13 tests this pass (mobile drawer ×2, theme tokens ×9, NPS numeric preview, linear-scale preview) |
| Backend (vitest) | 199 | 199 | 0 | 0 | 0 | 38 files; +4 tests (malformed JSON, oversize JSON, JSON 404, magic-byte upload) |
| API (live local probes) | 56 | 56 | 0 | 0 | 0 | 34 validation/termination/authorization probe cases + 10 IDOR calls + 7 auth/negative + 5 upload; **3 issues found first** (malformed JSON → 500, HTML disguised as PNG accepted, HTML 404 for unknown API route), fixed and re-verified |
| Survey Builder (browser) | 18 | 10 | 0 | 0 | 8 | Passed: add 10 block types, duplicate, delete, save + persistence, publish, Answers/Summary, Submissions, CSV export, public submit from the browser, no overflow at 3 sizes. Not run: drag/reorder, option add/edit/delete, required-toggle persistence, the other 11 block types, logic editor UI, bulk delete UI, Settings deep-dive, Recordings |
| Conditional logic | 12 | 6 | 0 | 0 | 6 | Server-side probe cases re-run (skip, walk, hidden-required, injected skipped answers, required-after-skip). Browser re-execution of the other 6 not run (unit-test coverage exists, section 16) |
| Termination | 4 | 3 | 0 | 1 | 0 | Server 403 `SURVEY_TERMINATED`, server 422 `NO_TERMINATION_RULE`, screen-out page renders. Live production termination BLOCKED (needs an approved test survey) |
| Database | 8 | 6 | 0 | 2 | 0 | Local connectivity, production `/health/ready` 200, DB-down → 503 (≈20 s), migration policy (`migrate deploy` only), `user_two_factor` is additive, stored response values. BLOCKED: production migration state, production read-only compatibility audit |
| Security | 29 | 28 | 0 | 1 | 0 | IDOR ×10, CORS ×2, anonymous 401 ×4, `alg:none` JWT, SQL-ish login, password policy, uploads ×5, CSV formula neutralised, API + frontend headers, third-party avatar leak. 2 failures found first (upload magic bytes, avatar third-party leak), fixed. BLOCKED: production public-payload sanitisation (no public code of a test survey) |
| Responsive UI | 24 | 21 | 0 | 0 | 3 | 3 viewports × 6 routes (dashboard, editor ×4 tabs, profile) = 18 overflow checks + public survey ×3. Auth screens (login/sign-up) at 3 sizes not run. **Before the fix the dashboard overflowed to 443 px at 390 px and the editor was crushed by a permanent 248 px sidebar** |
| Local E2E | 8 | 8 | 0 | 0 | 0 | UI login (throw-away local account), dashboard, create 44-question demo survey through the API, builder edit/save, publish, public submit in the browser (stored as expected), Answers + CSV, server-side required-field rejection |
| Live production | 21 | 11 | 0 | 10 | 0 | Pass: frontend up, API up, new build running (behavioural), `/health`, `/health/ready`, MySQL via readiness, CORS allow/deny, headers, auth endpoints 401, protected 401, frontend→Vercel rewrite→API compatibility. BLOCKED: public endpoint/sanitisation, rendering, logic, termination, submission, persistence, upload, console errors, network failures |

Quality gates (final run, this working tree): frontend tests 329/329 · backend tests 199/199 · backend `tsc` 0 errors · frontend `tsc` 12 errors (all pre-existing, baseline 99) · ESLint 42 errors / 22 warnings (pre-existing; baseline 68 problems) · both builds pass · `npm audit --omit=dev`: frontend 12 (1 critical, 6 high, 5 moderate — unchanged), backend 5 high (breaking upgrades, unchanged).

### 28.3 Deployment status (verified identifiers)

| Part | Verified state |
|---|---|
| Vercel frontend | Latest production deployment `dpl_Ck1nevW9AxtBqD6rpGvdUdEXVt4C` (Ready, 15:33:21 IST, 10 s after commit `92d632d`; commit id inferred from timing, `source: git`). It contains **none** of the uncommitted changes in 28.4. |
| Railway API | **New build is running** — proven by `/health/ready` 200 `{"status":"ok","database":"ok"}` (was 404), CSP/CORP/Permissions-Policy/HSTS headers present, `docs/FINAL_PROJECT_RELEASE/evidence/live_api_verify.sh` → 13 PASS, 0 FAIL (1 SKIP: public-payload check needs a public code). The exact commit/deployment id is **not visible** (no Railway access, no version endpoint) — treat as "a build containing the Phase 1–5 API changes". It does **not** contain the API fixes in 28.4. |

### 28.4 Bugs fixed in this pass (uncommitted)

| # | Verified issue | Fix |
|---|---|---|
| 1 | Two design languages: Tailwind hard-coded a teal/orange legacy palette (`abyss #00506D`, `flame`, `carbon`, `ice`…) while the app and the survey theme are monochrome; the public Welcome/Thank-you cards were teal and ignored the survey's own appearance | `tailwind.config.ts` legacy names now resolve to CSS variables defined once in `src/index.css`; `WelcomePage`/`ThankYouPage` use `--survey-primary/-border/-text/-font-heading` (custom survey themes still win) |
| 2 | Below 768 px a permanent 248 px sidebar crushed the content; dashboard overflowed horizontally (443 px at 390 px); header controls overflowed | `Sidebar` is an off-canvas drawer on mobile (backdrop, Esc, closes on navigation, `inert` when closed); header gets a menu button and compact layout; editor tabs fit one row |
| 3 | Editor error screen (e.g. 403 for someone else's survey) was a dead end in red | Neutral error state with **Back to dashboard** |
| 4 | Dashboard empty state said "Create Survey" (button is "New survey"); "Never saved" shown on the dashboard | Copy fixed; save status only shown in the editor |
| 5 | Header avatars fetched images from `api.dicebear.com` using the user's name/e-mail as seed (third-party data leak) | Initials rendered locally |
| 6 | Icon-only buttons without accessible names (create folder/survey, avatars) | `aria-label`s added; tab buttons expose `aria-current` |
| 7 | Public survey tab title was always "Survey Builder" | Uses the survey's SEO title / name |
| 8 | Profile e-mail overflowed its card on mobile | `break-all` + `min-w-0` |
| 9 | Submissions preview rendered a numeric answer (NPS sent as a number by API clients) as blank | Numbers/booleans formatted; test added |
| 10 | Builder sketch of a 1–10 linear scale showed 0–9 while respondents see 1–10 | Sketch starts at 1 for option-based scales; test added |
| 11 | API: malformed JSON body → **500**; oversize body → generic error; unknown `/api/*` route → Express HTML page | 400 `INVALID_JSON`, 413 `PAYLOAD_TOO_LARGE`, JSON 404 `NOT_FOUND`; tests added |
| 12 | API: uploads were accepted on the client-supplied Content-Type alone (an HTML file labelled `image/png` was stored) | Magic-byte check (PNG/JPEG/GIF/WebP) for avatar and branding uploads; invalid file deleted; tests updated/added |

Changed files: `tailwind.config.ts`, `src/index.css`, `src/components/ui/sidebar.tsx`, `src/components/profile/PersonalInfoTab.tsx`, `src/features/dashboard/pages/Dashboard.tsx`, `src/features/survey-editor/{pages/Editor.tsx, components/{SurveyLayout,SurveyNavigationHeader,ThankYouPage,WelcomePage,SurveyFolders,UnorganizedSurveys,QuestionInlineEditor}.tsx, lib/submission-rows.ts}`, `src/features/survey-response/pages/PublicSurvey.tsx`, `server/src/{app,uploads}.ts`, and tests (`tests/sidebar-mobile-drawer.test.tsx`, `tests/theme-tokens.test.ts` new; `tests/editor-save-status-wiring.test.ts`, `tests/submission-rows.test.ts`, `tests/question-inline-editor.test.tsx`, `server/tests/error-safety.test.ts`, `server/tests/uploads.avatar.test.ts` updated). **Items 1–10 need a frontend (Vercel) deploy, items 11–12 an API (Railway) deploy** — both only after you review, commit and push.

### 28.5 Remaining issues

| Severity | Issue |
|---|---|
| Medium | Production beyond health/CORS/headers/401 is unverified: no approved production test survey and no authenticated production session (provide a public code of a dedicated test survey, or approve one). |
| Medium | Production DB state of the `user_two_factor` migration and the retention-cleanup job's effect on production data are unverified (read-only access needed). |
| Medium | Frontend CSP is still `Content-Security-Policy-Report-Only` (not enforced). |
| Medium | 5 high backend / 1 critical + 6 high frontend `npm audit` findings need breaking upgrades (prisma, nodemailer, zod 4, …) — plan on staging. |
| Low | `/health/ready` takes ≈20 s to return 503 when the DB is unreachable (correct but slow; an optional 5 s timeout would fail fast). |
| Low | Uploaded SVG sanitisation is regex based (served with `nosniff` + a locked-down CSP); an allow-list sanitiser is safer. |
| Low | Rate limits are per-process (single replica) and the Vercel→Railway client-IP chain is unverified (needs staging). |
| Low | Largest JS chunk is 747 kB (192 kB gzip, editor); public respondent route is 67 kB. |
| Low | 12 pre-existing frontend `tsc` and 42 ESLint errors remain (reduced from 99 / 68 in the baseline). |
| Info | Local test account and two local test surveys were created for this pass (throw-away data in the local database only; no production data touched). |

### 28.6 Manual actions required from you

1. Review, commit and push the changes in 28.4; Vercel deploys the frontend automatically, but the **API changes (11–12) need a Railway deploy** (Railway still cannot be confirmed to auto-deploy from `main`).
2. After that deployment run `docs/FINAL_PROJECT_RELEASE/evidence/live_api_verify.sh` again (add a test survey's public code as 2nd argument to include the payload-sanitisation check).
3. Provide or approve a **dedicated production test survey** (public code) so the 10 BLOCKED live checks can be run; sign in to production yourself in the Cursor browser if authenticated production checks are wanted.
4. Provide a read-only database snapshot/user (or run `server/scripts/legacy-compat-audit.ts`) for the production compatibility audit and the `user_two_factor` check.
5. Decide whether to enforce the frontend CSP and whether to create a staging environment.

### 28.7 Final recommendation

**Not yet "ready for production use" in the strict sense of this audit**: the application is functionally sound and verified locally, and the live API/frontend pair is healthy, but (a) the fixes above are not deployed, (b) production behaviour with real surveys is unverified, and (c) the remaining dependency vulnerabilities and the unenforced CSP are open. It is reasonable to continue using the current deployment for non-critical surveys, with `SERVER_ANSWER_VALIDATION=monitor` reviewed before switching to `enforce`.



---

## 29. Final production-readiness execution (2026-12-21, latest and authoritative)

Scope of this section: everything executed after section 28. Nothing here was committed, pushed or deployed by the assistant; **no production data, configuration or service was modified** (production was only read with GET/HEAD/OPTIONS and the owner's authenticated read-only Vercel CLI). All functional tests ran against a local MySQL, local API (`:3011`, `tsx watch`) and the Vite dev/preview server, with throw-away local accounts and surveys.

### 29.1 Overall status

**PARTIALLY COMPLETE — NOT declared production-ready.** Every acceptance criterion that can be evidenced without production access is evidenced and green. Two things keep the status from being COMPLETE and are external to the code: (1) the fixes below are in the working tree only (no authorization to commit/push/deploy was given in this session), (2) production-only checks need credentials/approvals that do not exist here (section 29.9). Do not describe the project as production-ready until both are closed.

### 29.2 Gate results (final run, this working tree)

| Gate | Result |
|---|---|
| Frontend `tsc` (`tsconfig.app.json`, `tsconfig.node.json`) | **0 errors** (was 12) |
| Backend `tsc` | **0 errors** |
| ESLint (whole repo) | **0 errors**, 19 warnings (was 42 errors / 22 warnings). Remaining warnings: 7 `react-hooks/exhaustive-deps` (adding the dependencies would change effect timing in auth/recording/editor-state code; left alone deliberately) and 12 `react-refresh/only-export-components` (dev-only HMR hints on shadcn files) |
| Frontend vitest | **336 / 336** passed (80 files; +7 vs section 28: block-search ×4, require-answer ×2, Next/Submit regression ×1) |
| Backend vitest | **202 / 202** passed (39 files; +3 `require_answer` server tests). Also re-run on **Node 20.20.2** (the Railway image is `node:20-slim`) after a clean `npm ci` + `prisma generate` + `npm run build` in a temp copy: 202 / 202, build OK |
| Builds | Frontend `vite build` OK (3.3 s, 28 asset files, 1.7 MB `dist`); backend `tsc` build OK |
| `npm audit` | Frontend **0** vulnerabilities (was 1 critical / 6 high / 5 moderate); backend **0** (was 5 high). `npm ci` verified clean for both lockfiles |

### 29.3 Dependency upgrades (all compatible, regression-tested)

Frontend: `react-router-dom` 6 → 7.18.8, `zod` 3 → 4.6.7, `@hookform/resolvers` 3 → 7.0.24, `vite` → 6.4.6, `postcss` → 8.5.35, `typescript-eslint` → 8.76, `@tailwindcss/typography` → 0.5.20 (+ an `overrides` pin for `postcss-selector-parser`); unused `glob` removed. Backend: `nodemailer` 8 → 10.6.10, `zod` 3 → 4.6.7, `vitest` 3 → 4.1.12, `ts-node-dev` removed (unused; `tsx` is the dev runner), `overrides: { effect: 3.22.6 }`. Both lockfiles were regenerated. `bun.lockb` (a stale second lockfile) was removed from git tracking (`git rm --cached`; a copy is kept outside the repo) so that npm is the single source of truth.

Tooling note (for whoever regenerates the lock): with vitest 4.1.12, `npm install`/`npm audit fix` crash inside arborist ("Cannot read properties of null (reading 'edgesOut')") on an existing tree. Workaround that was used and verified: install with `--legacy-peer-deps` on a clean tree, then re-sync the lock with a plain `npm install` and confirm with `npm ci`.

### 29.4 Bugs found and fixed in this pass (all uncommitted)

| # | Severity | Verified issue | Fix / evidence |
|---|---|---|---|
| 1 | **High** | **Multi-page surveys submitted themselves on arriving at the last page.** The "Next" (`type=button`) and "Submit" (`type=submit`) buttons occupied the same slot, so React reused one `<button>`, flipped it to `submit` while the click was still being dispatched, and the browser submitted the form. A respondent clicking Next from page N-1 was submitted without seeing (or answering) the last page. Found because the new skip-to-question test ended on "Response submitted" after a single click (network log: `question_reached` immediately followed by `POST /api/surveys/respond`). | Distinct React keys on both buttons (`PublicSurvey.tsx`). Real-browser proof after the fix: the Skip path shows "Page 2 of 2 … Previous / Submit" and stays there; the 33-block survey now needs Next → Submit and stores 16 answers. Regression test `tests/public-survey-next-submit.test.ts` (markup contract; the behaviour itself is proven in the browser). The currently deployed frontend (`eae8520`) has the same code as before the fix, so **production very likely has this bug** (not exercised in production, to avoid creating data). |
| 2 | **High** | The logic action **"Require answer" could be authored but was never enforced** (client or server), so a rule "Route is Normal → require *Middle question*" let the respondent continue and submit with the question empty. | `getLogicRequiredQuestionIds` / `applyLogicRequirements` (client; used for page validation and final validation) and the same rule in the server answer validator (`checkFinalSubmission`, so API tampering is rejected with 422). Tests: `tests/require-answer-logic.test.ts` (2), `server/tests/require-answer.logic.test.ts` (3); browser proof L5 in 29.5. |
| 3 | Medium | Block-inserter search ranked by array order: typing "Multiple choice" inserted "Single choice". | `searchEditorBlocks` (label exact > prefix > contains > keyword); arrow keys/Enter follow the on-screen order; `tests/block-inserter-search.test.ts` (4). |
| 4 | Medium | Answers tab: clicking a response card did nothing (`selectedResponseGroup` / `onCardClick` not wired). | Wired in `AnswersTab.tsx`. |
| 5 | Medium | "Open logic" from the block menu left the block active so the logic panel closed immediately. | `Editor.tsx`: set the logic id, then deactivate. |
| 6 | Medium | Accessibility (axe-core, WCAG 2 A/AA + best-practice): unlabeled radio/checkbox/scale/matrix/ranking controls and progress bar on the public survey, serial-number contrast 1.81:1 in the editor, dashboard scroll region not focusable, drag handles unnamed, **13 unlabeled switches and 2 unlabeled file inputs on the profile/settings screen**, low-contrast section labels, low-contrast 404 link. | `aria-label`s on every unlabeled `Switch`/file input (branding, domain routes, delivery modes, notifications, retention, appearance, SEO, 2FA), contrast raised (`text-muted-foreground/45`→`/80`, `/70`→solid on the security card, 404 link `blue-500`→`blue-700`), `tabIndex`/`aria-label` on the dashboard region, handle `aria-label`/`aria-hidden`, radio bubble-input clipping fixed with `position: relative`. |
| 7 | Low | Matrix question overflowed at 390 px; public survey and dashboard had horizontal overflow at 390/768. | Responsive fixes in `MatrixQuestionRenderer`, `PublicSurveyLayout`, `QuestionItem`, `RankingQuestionRenderer`, `PublicSurveyProgressBar`. |
| 8 | Low | 12 frontend `tsc` errors (untyped public-code query result, `fieldValueType`, `metadata`, expression-runtime boolean, `type={question.inputType}`, auth result types) and 42 ESLint errors (`any`, case-block declarations, `ts-comment`, empty interfaces, `require`, unused vars). | All fixed without behaviour changes (typed `SignInResult`, `getErrorMessage`, braces around case blocks, etc.). |
| 9 | Low | Dead code: 40+ unreferenced files (legacy `src/components/survey/**`, `src/components/QuestionCard.tsx`, `src/hooks/question/**`, `CustomDomainRoutePage.tsx`). | Deleted after confirming zero importers (`tsc`, tests and build green). |

### 29.5 Real-browser and real-HTTP results (executed; Playwright 1.66 driving system Chrome, axe-core, local stack — no mocks)

| Area | Result |
|---|---|
| Authentication (UI) | 6 / 6 — logged-out redirect, wrong password stays on login with no token, valid login, token stored, session survives reload, sign-out clears the session |
| Every supported block type | 33 / 33 insertable block types insert through the real inserter, **persist after Save + reload** and are verified through the API (35 checks). **Payment and reCAPTCHA are NOT SUPPORTED by design in this build** (capability-gated, "not implemented in this build"; the inserter correctly refuses them) — reported as not applicable, **not** as passed |
| Respondent submission | 33-block survey filled and submitted through the real public page (multi-page: Next → Submit) → status `submitted`, 16 answers stored; text/long text/e-mail/phone/URL/number/single/dropdown/checkbox/multi-select/date/time/rating/scale/ranking values verified in MySQL; file upload accepted |
| Signature | respondent draws on the canvas → stored as `{kind:"signature", dataUrl:"data:image/png;base64,…"}` |
| NPS | follow-up (enabled + required + detractor prompt) authored in the UI and stored; respondent score 3 sees the detractor prompt, **Submit is blocked until the follow-up is filled**, stored `3` + `…::followup` text |
| Randomization | "Randomize options" authored in the UI (8 options); 4 respondents saw 4 distinct orders |
| Builder interactions | edit + add option, delete option, **drag-and-drop reorder** (dnd-kit), reorder + edits persist after reload, option edits visible through the API (5 / 5) |
| Conditional logic authored through the real logic UI, executed by real respondents | **Terminate** (answer "No" → "not eligible" page, stored as `terminated`), **Hide block**, **Show block** (hidden initially, revealed by "Yes", stays hidden for "No"), **Skip to question** (respondent jumps past the middle page), **Skip to page** (page 3 for "Go", page 2 for "Stay"), **Require answer** (Next blocked until answered). All pass |
| Accessibility + responsive (axe-core critical/serious = 0, no horizontal overflow) | login, public survey, multi-page public survey, dashboard, editor, landing, reset-password, 404, profile at **390 / 768 / 1440 px**: 60 / 60 checks pass (27 + 33) after the fixes above. No JS page errors (the 404 page's intentional `console.error` is excluded). Remaining axe findings are moderate/minor only (heading order, landmark/region, `empty-heading`) and were not changed |
| Performance (public survey, 390 px, 4× CPU throttle, ~1.6 Mbit / 150 ms latency, production build via `vite preview`) | content visible in 2.4 s, FCP 1.25 s, LCP 2.3 s, 969 KB over 23 requests (limits asserted: < 6 s, < 1.5 MB). Local API public-survey endpoint ≈ 3 ms. Largest chunk `Editor` 747 kB / 192 kB gzip (lazy; not loaded by respondents) |

Totals of the harness runs of this pass: **153 checks passed** (auth 6, block types 35, builder 5, logic UI/runtime 13, NPS/randomization/signature 7, responsive/a11y 60, security 25, performance 2) plus the manual multi-page submit above. Three harness lines are reported honestly as **not passing and not claimed**: payment and reCAPTCHA insertion (not supported by design, above) and one harness assertion ("terminated row visible through the responses API") that is a test-side artefact — the responses API excludes terminated rows by design, and the termination itself is evidenced by the respondent page text and by 18 `terminated` rows in MySQL.

### 29.6 Security results (25 / 25 live-HTTP probes against the local API; one second local account used for authorization checks)

IDOR with a second approved user on someone else's survey: GET / PUT / DELETE survey, GET responses, GET insights, DELETE responses, GET revisions → **403 ×7**, and the owner's survey was verified intact. Forged and `alg:none` JWTs → 401. SQL-injection strings in login and public code → 400 / 404. Uploads: unauthenticated → 401; valid PNG → 200; HTML disguised as PNG, SVG with script, `.exe` and a 12 MB file → rejected; path-traversal file name → no 5xx. Public payload contains no `userId` / `teamId` / `notifications` / `retention` / `passwordHash`. Oversized public body → 4xx. CORS does not reflect a foreign origin. Malformed e-mail → 400. Login brute force → 429 (first at attempt 98 against the development limit of 100; the production limit is 10). A newly registered account is `pending` and cannot sign in (403) until approved — by design. No security control was weakened to make any test pass.

`docs/FINAL_PROJECT_RELEASE/evidence/live_api_verify.sh` against **production (read-only): 13 PASS / 0 FAIL / 1 SKIP** (the SKIP is the public-payload check, which needs a test survey's public code). Against the local API: 15 PASS and 2 environment-specific differences (HSTS is only sent when `NODE_ENV=production`; the Vercel origin is not in the local CORS allow-list).

### 29.7 Database and retention-cleanup review (no production service was restarted)

Local DB integrity: 0 responses without a survey, 0 surveys without an owner, `prisma migrate status` → "Database schema is up to date" (2 migrations), `/health/ready` → `{"status":"ok","database":"ok"}`. Three `submitted` rows with zero answers belong to an older "Phase 3 – Randomization & Flow Test" survey with no required questions (legitimate).

Retention-cleanup (`server/src/jobs/retention-cleanup.ts`, runs 15 s after boot and then hourly): it only touches surveys whose own `retention.enabled` is true; it **soft-deletes** responses older than the configured window (`deletedAt` + `purgeAfter` = now + `trashGracePeriodDays`, default 30), writes a `ResponseDeletion` backup row, and permanently deletes only rows whose grace period has expired. It is idempotent, so a Railway restart/redeploy simply re-runs it; this release does not modify the job, the schema or any migration. Consequence for production: a restart can start purging only for surveys whose owners enabled retention — check `retention` on production surveys (read-only) first if that matters.

### 29.8 Deployment verification (read-only)

| Part | Verified state |
|---|---|
| Vercel | Production alias `open-survey-builder.vercel.app` → deployment `dpl_GTy95MhCqxMoogVjtGKQ7yzyufyr` (Ready, target production, created 2026-12-21 16:50:08 IST, 10 s after commit `eae8520` at 16:49:58; `vercel inspect` exposes no commit field, so the commit id is inferred from timing). The served bundle (`assets/index-DBebQrKB.js`) differs from the local build because the working tree contains the changes of 29.3–29.4. |
| Railway | `/health`, `/health/ready` (200, database ok), HSTS/CSP/CORP/Permissions-Policy present, JSON 404 for an unknown `/api/*` route (introduced by `eae8520`), CORS allow/deny correct → the live API runs a build that includes `eae8520`'s API changes. The exact Railway deployment/commit id is **not visible** (no Railway access, no version endpoint). It does **not** contain this section's `require_answer` server enforcement or the dependency upgrades. |
| This section's changes | **Not deployed.** Nothing was committed, pushed or deployed (no authorization in this session). `git status`: `bun.lockb` staged deletion + about 105 modified/deleted files. |

### 29.9 Remaining blockers and risks (exact, external)

| # | Blocker / risk | What is needed |
|---|---|---|
| 1 | Authorization to commit, push (Vercel auto-deploys) and deploy the Railway API with the changes in 29.3–29.4. Recommended **before** other work because of bug 1 (multi-page surveys auto-submit on arriving at the last page). | Your explicit approval. Suggested order: push → confirm the Vercel deployment id (`vercel ls`) → deploy API → `live_api_verify.sh` → smoke-test a dedicated test survey. |
| 2 | Production behaviour with real surveys (public payload sanitisation, rendering, logic/termination, submission persistence, upload, console/network errors) — **10 live checks BLOCKED**. No approved production test survey exists and no authenticated production session was provided; authentication is never bypassed. | A dedicated production test survey's public code (or approval to create one) and, for owner-side checks, a signed-in production browser session. |
| 3 | Production DB state: `user_two_factor` migration status and the legacy-data compatibility audit (`server/scripts/legacy-compat-audit.ts`) are not inspectable. The `Dockerfile` runs `prisma migrate deploy` on boot (additive migrations only). | A read-only production DB user/snapshot, or the Railway deploy logs. |
| 4 | Railway service settings (Root Directory `server`, builder, health check, auto-deploy from `main`) and the running commit are not inspectable. The upgraded backend was verified on Node 20.20.2 (same major as the image) with a clean `npm ci`, but a Docker build could not be run (no Docker in this environment). | Railway dashboard access/screenshots, or `docker build server/` on a machine with Docker. |
| 5 | Frontend CSP is still `Report-Only`. | Decision after reviewing report traffic. |
| 6 | Rate limits are per process; the Vercel→Railway client-IP chain is unverified. | A staging environment (not created). |
| 7 | 19 ESLint warnings, moderate/minor axe items (heading order, landmarks) and a 747 kB editor chunk remain. | Optional polish; not release-blocking. |
| 8 | Payment and reCAPTCHA blocks are intentionally disabled ("not implemented in this build"); they cannot be tested and are not claimed. | Product decision. |

### 29.10 Manual actions for you

1. Review the diff (`git diff --stat`; about 105 files, mostly dead-code deletions and lockfiles) and authorize commit + push; then authorize or perform the Railway API deploy.
2. After deploying, run `bash docs/FINAL_PROJECT_RELEASE/evidence/live_api_verify.sh https://api-production-ea2740da.up.railway.app <PUBLIC_CODE_OF_A_TEST_SURVEY>` and `vercel ls` / `vercel inspect` to confirm the live commit.
3. Provide a dedicated production test survey (public code) so the BLOCKED live checks can be executed and, if wanted, a read-only database credential.

### 29.11 Final recommendation

The code is in the best verified state it has been in: all local gates are green, the dependency tree is clean, every supported block type, the conditional-logic / termination / skip / require / randomization / NPS workflows and the responsive and accessibility checks were exercised in a real browser, and two high-severity functional bugs (auto-submit on arriving at the last page of multi-page surveys; unenforced "Require answer") were found and fixed. **It is not yet production-ready in the sense of this audit**, because those fixes are undeployed and production could not be exercised with real survey data. Keep `SERVER_ANSWER_VALIDATION=monitor` reviewed before switching to `enforce`.

---

## 30. Introduction survey, result pages and refresh-safe responding (2026-12-21)

**Status: PARTIALLY COMPLETE.** The code and tests are done and verified locally in a real browser; the live "Introduction" survey is **not yet created on production** because that needs an authenticated production session, which this environment does not have.

### 30.1 What changed

| Area | Change |
| --- | --- |
| Progress | The progress bar is the first element of every page, directly above the section title. The survey title/description appear under it only when the page does not already open with the author's own heading. Content blocks (headings, text) use tighter spacing. |
| Refresh | Draft is read synchronously on load, so a refresh never opens a second response session. The Welcome page is skipped when there is saved progress; the page index is not saved until restore has run; answers typed before the session exists are saved when it starts; `form_start` is sent once per page view; the public survey query no longer refetches on focus / reconnect / remount. Reaching an end screen is remembered for the tab (`sessionStorage`), so refreshing a result page does not restart the survey or create an empty response. `?fresh=1` forgets this browser's progress (review aid). |
| Result pages | New `SurveyResultPage` with its own icon and colour for Completed, Terminated, Over quota, Quality termination and Closed. It replaces `SurveyTerminatedPage` and the "nothing shown" case for forms without thank-you content. |
| Termination reason | Terminate actions have an `outcome` (`terminated` / `over_quota` / `quality`), chosen in the logic editor and stored with the response; the server returns it on refused submits. The public payload has `publicAccessState.closedReason` (`closed` / `quota`); a real `maxSubmissions` limit shows the Over-quota page. |
| Languages | English, Italian, Spanish, French, German, Portuguese, Hindi. Language = `?lang=xx`, else Form settings > Language (`settings.locale`), else English. Built-in texts are translated; text typed by the author (custom title/message) is shown exactly as written. |
| Script | `scripts/demo/build-introduction-survey.mjs` builds the Introduction survey through the real API (refuses to run if a survey with that title exists; never edits other surveys). |

### 30.2 Verification (local, real browser + real API/MySQL)

- Gates: FE 350 tests, BE 205 tests, 0 `tsc` errors, 0 ESLint errors (19 pre-existing warnings), both builds pass, `npm audit` 0 vulnerabilities.
- Introduction survey (47 blocks, 6 pages): welcome page, every page filled, number-range validation blocks Next, max-3 checkboxes, show/hide follow-up, skip-to-section (Section D skipped, Previous returns to C), NPS follow-up, ranking, matrix, media blocks, upload/signature blocks, submit.
- Refresh on page 1, 2, 5 and 6 restored the same page and answers; the refresh made only the survey GET and insight events (no new response session); three focus/visibility cycles caused 0 API calls; no horizontal scroll at 390 px.
- Result flows reached through the real rules: screen-out (Under 18), over quota (Enterprise segment), quality (attention check), completed, and closed / quota via real `isClosed` and `maxSubmissions` settings (restored afterwards). Each survives a refresh. 7 languages x 5 outcomes = 35 distinct, rendered texts.

### 30.3 Not done / blocked

1. The live Introduction survey does not exist yet: run `API_BASE=https://api-production-ea2740da.up.railway.app/api SB_EMAIL=... SB_PASSWORD=... node scripts/demo/build-introduction-survey.mjs --publish` with a production account (or give a session), then the live checks (refresh, every flow, closed toggle) can be executed.
2. The frontend deploy that contains the result pages is live (bundle contains them); whether the Railway API deploy contains the new `outcome` / `closedReason` fields is unverified until a survey can be read there.
3. Payment and reCAPTCHA blocks remain intentionally unavailable.

---

## 31. Option ordering, randomize and matrix editing (2026-12-21)

- **Cause of the matrix bug:** the editor canvas drew matrix questions as a read-only preview, so rows and columns could not be changed there; bulk insert was not offered for matrix or ranking either. The "grip" on ranking items (editor and respondent) was decoration only.
- **Fix:** every option list (single/multiple choice, dropdown, multi-select, ranking items, matrix rows, matrix columns) now has a six-dot drag handle per row (mouse, touch, keyboard), a **Randomize** button that permanently shuffles the whole list (always a different order), **Add** and **Bulk insert** (one per line). The matrix editor adds, renames, deletes, reorders, randomizes and bulk-inserts rows and columns, with a live grid preview. Bulk insert from the block menu / Ctrl+Shift+O now also works for ranking and matrix (Rows | Columns switch). Respondents can really drag ranking items (arrow buttons still work). Question-level drag handle got `touch-none` and a 4 px activation distance.
- **Verification:** 13 new unit tests (`tests/option-order.test.ts`, shortcuts, card menu); real-browser run: mouse drag, keyboard reorder, randomize, bulk insert, matrix edit/add/delete/bulk/drag, Save, reload (order persisted in the database), the public survey and `?preview=true` show the saved order, a respondent can submit the edited matrix (server accepted), respondent ranking drag works. FE 363 tests, BE 205 tests, 0 tsc/ESLint errors, build passes. Superseded by section 32 (committed, pushed and deployed).

---

## 32. FINAL MASTER EXECUTION — ordering, randomization, matrix/ranking bulk editing, deployment (2026-12-21)

**Overall status: PARTIALLY COMPLETE.** Everything that is a code change is implemented, tested locally against the real API + MySQL, pushed and live on Vercel. Everything that needs a production login, the Railway dashboard/CLI or third-party provider credentials is **BLOCKED** (listed explicitly in 32.9). Nothing below is reported as PASS without an executed check.

### 32.1 Reported issues, root causes, fixes

| # | Issue | Root cause | Fix | Status |
|---|---|---|---|---|
| A | Question ordering | (1) No "move up/down" at all; (2) `closestCenter` collision compares the centre of the *dragged card* with other centres, so a tall card (matrix, long list) grabbed at its handle could not be dropped over its neighbours; (3) drag started on any 1 px movement and the handle was not touch-safe. Persistence itself was correct (explicit Save → `PUT /surveys/:id`). | `lib/dnd-collision.ts` (pointer position first, `closestCenter` fallback for keyboard); 4 px activation distance; `touch-none` handle; block menu **Move up / Move down** and **Alt+↑/↓**; six-dot handles for every option list. | PASS (32.4) |
| B | Randomization | Respondent-time randomization was already correct (seeded per response, ids untouched, `fixed` honoured). Gaps: matrix rows could not be randomized; the editor had no way to reorder-and-save an option list by shuffling. | Matrix rows join the randomizable types ("Randomize rows" + per-row *Keep position*); editor **Randomize** button permanently reshuffles and saves (always a different order). | PASS (32.4) |
| C | Matrix bulk/edit | Editor rendered a read-only preview; bulk insert only appended to `options`. | `MatrixEditor`: add / edit / delete / duplicate / drag / randomize rows and columns, bulk insert per list, **Paste table** (first line = column headings, first cell of each following line = row label), append or replace, duplicate/blank validation. | PASS (32.4) |
| D | Ranking bulk | Menu and shortcut excluded ranking; the grip was decorative. | Same list editor: add / edit / delete / duplicate / drag / randomize, bulk insert (newline or tab separated), **Replace existing** keeps ids of unchanged labels (so stored answers and logic stay linked), duplicate/blank warning. Respondent ranking now drags with the real handle (arrow buttons kept). | PASS (32.4) |
| E | Unknown public link slow | `useQuery` retried 4xx three times (~5 s of "Loading…") and logged view-tracking 404s. | No retry on 4xx; tracking only for surveys that exist. Verified on production: "Survey not available" within 800 ms. | PASS (32.7) |
| F | Debug logging | `console.log` calls in `ResponsesProcessor`, hooks and `AnalysisPanel`. | Routed through `debugLog` (silent in production). | PASS |

### 32.2 Bulk-edit behaviour (as implemented)
Tabs / newlines both separate entries; blank entries are dropped; an entry is a duplicate when its label matches (case/space-insensitive) an existing one or an earlier pasted one, and is skipped with a count shown before applying. Unrelated settings (required, randomize, logic, media, keep-position) are never touched. Replace mode keeps ids/media/`fixed` for labels that stay.

### 32.3 Automated checks (executed on HEAD `18c9450`)
| Check | Result |
|---|---|
| Frontend unit tests (`vitest run`) | **PASS** 83 files / 375 tests |
| Backend tests (`cd server && npm test`) | **PASS** 40 files / 205 tests (server code unchanged this round) |
| `tsc --noEmit` frontend / `tsc --noEmit` backend | **PASS** / **PASS** (0 errors) |
| ESLint | **PASS** 0 errors; **18 warnings** left (was 19). 13 are `react-refresh/only-export-components` in shadcn/ui primitives and context/provider files that intentionally export hooks/variants beside components; 5 are `exhaustive-deps` (pending-approval, login, account-security, recording widget, survey-state hooks) where adding the dependency would re-run effects (login redirect, recording cleanup, draft loading) — left unchanged on purpose. |
| `vite build` | **PASS** |
| `prisma validate`, `migrate status`, `migrate diff` (local MySQL) | **PASS** (valid; "Database schema is up to date"; "No difference detected") |
| `npm audit --omit=dev` (frontend, server) | **PASS** 0 vulnerabilities / 0 vulnerabilities |
| Integration / E2E | Real browser (system Chrome via Playwright) against the real local API and MySQL, no mocks: see 32.4. No automated Docker-based suite exists in the repo; none was run. |

### 32.4 Real-browser verification (local API + MySQL)
- Ordering/option editing: `ord1` 14 PASS (mouse drag, keyboard reorder, Randomize, bulk insert, ranking edit/randomize, matrix edit/delete/bulk/drag/randomize, saved in DB, survives reload); `ord2` 7 PASS (public + `?preview=true` show the saved order); `ord3` 4 PASS (submission with edited matrix → 201).
- New this round, `ord4` 14 PASS: tab+newline paste with duplicates/blanks skipped and summary; replace mode; duplicate ranking item / matrix row / matrix column; duplicate and blank warnings; matrix paste-table; block-menu Move up and Alt+↓; saved order, ranking items, matrix rows/columns and untouched settings (required, randomize) in the DB; reload restores.
- Respondent side (`rand2`, 390 px wide): two respondents see different row orders, each stays stable on refresh, no horizontal overflow, required matrix + ranking submit (201) and are stored by id (3 submitted).
- Question randomization (`rand3`): four respondents get different orders inside a randomization group, numbering stays 1..5, ungrouped question and heading keep their place, stable on refresh, editor order unchanged.
- All block types (`audit1`): of 35 blocks in the catalogue, **33** can be created from the inserter; for all 33 duplicate (66 after), move down / up, delete, Save, reload all PASS and match the database. Respondent submission of the 47-block "Introduction" survey (all 33 types, logic, termination) stored 25 answers including ranking `orderedOptionIds`, matrix `selections`, NPS, file upload; the signature pad was verified earlier (N7: stored as image data). The Answers tab renders and result groups follow `survey.questions` order (unit-tested, `ordering-and-randomization-regressions.test.ts`).
- Regression tests added: `option-order.test.ts` (19), `ordering-and-randomization-regressions.test.ts` (5), shortcut and card-menu tests.

### 32.5 The 33 block types
Creation / edit / duplicate / reorder / delete / save+reload: **PASS** for all 33 (shortText, longText, number, email, phoneNumber, link, multipleChoice, dropdown, checkboxes, multiSelect, date, time, rating, linearScale, nps, ranking, matrix, fileUpload, signature, hiddenField, calculatedField, title, heading1-3, textBlock, label, divider, pageBreak, image, video, audio, embed). Respondent submission and results: PASS for the question types in the Introduction survey run above; media blocks (image/video/audio/embed) are display-only (NOT APPLICABLE for answers).
**Payment** and **reCAPTCHA** — **BLOCKED (external dependency), not exposed**: the inserter keeps them unavailable and `/api/system/capabilities` reports `payment.enabled=false` / `recaptcha.enabled=false` with a reason. Reassessment: the only existing implementation is a client-side checkbox / confirmation flag, which is not bot protection or a payment. A real implementation needs (reCAPTCHA) a Google site key + secret key and a server-side `siteverify` call at submission; (payment) a Stripe (or equivalent) account, price/product configuration, a webhook secret and a server-side payment-confirmation endpoint. Neither can be completed or truthfully verified without those credentials, so no control was enabled.

### 32.6 Git and deployment
- Commits pushed to `main`: `5bbe7a9` (ordering, randomize, matrix/ranking bulk editing) and `18c9450` (unknown-link fix); previous HEAD `bd92b0e`.
- **Vercel**: deployment `dpl_CUXyRJb1Sufwxm84fS3za7AENYFk` (`open-survey-builder-112vxgh4u…vercel.app`) — status Ready, aliased to https://open-survey-builder.vercel.app. The previous push produced `dpl_GCvQ7pnm7gso3kUq8pSwH9FKbyxj` (Ready). The production `Editor-*.js` chunk contains "Move down", "Randomize rows" and "Replace existing" (checked by downloading the live asset).
- **Railway**: no change to server code in this round, so no new API deployment was needed. **Deployment id/commit: BLOCKED** (no Railway CLI/dashboard access in this environment; the API exposes no version endpoint). Behavioural evidence that a recent build is running: JSON 404 / invalid-JSON handlers from commit `eae8520` are live; `GET /api/health` → `{"status":"ok"}`; `GET /api/health/ready` → `{"status":"ok","database":"ok"}`. The Docker `CMD` runs `prisma migrate deploy` before `npm start`, so a healthy start means the production schema is at the committed migration level.

### 32.7 Production verification actually performed (unauthenticated, read-only)
| Check | Result |
|---|---|
| Frontend `/`, `/login`, `/p/<unknown>` on desktop and 390 px | PASS: render, no horizontal overflow, no JS exceptions; the only console error is the expected 404 for an unknown survey code |
| Unknown public link | PASS: "Survey not available" in < 1 s (was ~5 s) |
| `GET /api/surveys`, `/api/surveys/:id/responses` without token / with garbage token | PASS: 401 |
| Wrong login / malformed body / empty register body | PASS: 400 with generic message ("Invalid credentials") |
| CORS | PASS: preflight from the Vercel origin → 204 + matching `access-control-allow-origin`; from `https://evil.example` → 403, no ACAO |
| Security headers (API: HSTS, nosniff, no-referrer, CSP `default-src 'none'`; frontend: HSTS, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy) | PASS |
| **Content-Security-Policy on the frontend** | **Report-only** (`content-security-policy-report-only`). It is monitoring, not enforcement; enforcing it was not done because it cannot be validated against every authenticated screen without a production login. |
| Upload path traversal (`/uploads/../.env`, `%2e%2e`) | PASS: 404 |
| New users register as `pending` (admin approval) | Noted; no account was created in production |

### 32.8 Production authenticated workflows — BLOCKED
The 23 end-to-end workflows on the deployed stack (login, create/edit/duplicate/reorder, randomization, matrix and ranking bulk editing, publish, public submission, database/Answers/CSV verification, draft restore, languages, IDOR tests with two accounts) were **not run against production**: there is no production credential in this environment, and self-registration only creates a pending account that cannot sign in until an admin approves it, so no test account was created. The identical flows were executed against the same code on the local stack (32.4). Production database backup / restore and schema-vs-production diff were **not performed** (no production database access; no schema change was made or needed this round, so no migration ran and no backup was required).

### 32.9 Remaining external blockers / what the owner must do
1. Supply a production login (or approve a test account) to run the authenticated production smoke test, then publish the "Introduction" survey with `API_BASE=https://api-production-ea2740da.up.railway.app/api SB_EMAIL=… SB_PASSWORD=… node scripts/demo/build-introduction-survey.mjs --publish`.
2. Confirm in the Railway dashboard that the service tracks `RiyaSingh-2310/Open-Survey-Builder` `main` and note the current deployment id (not visible from here).
3. Provide Google reCAPTCHA keys and/or Stripe credentials if those blocks should be enabled (32.5).
4. Decide when to move the frontend CSP from report-only to enforced.
---

## 33. Question Builder UI/UX fixes (2026-12-22)

| # | Request | Root cause | Fix | Evidence |
|---|---|---|---|---|
| 1 | Settings dropdown opens behind other elements | The settings panel is `z-index: 200`; the Radix select / menu lists inside it are portalled at `z-50`. | Lists opened from the panel (Badge, Turn into, calculated-field type) use `z-[300]`. The panel now measures its own height, stays inside the window and scrolls when the window is shorter than the panel (it used to assume 520 px and clipped "Turn into"). | U15, U16 PASS (panel fits a 560 px window). Note: in my run the Shuffle list was already clickable before the change, so z-order is a defensive fix there. |
| 2 | "Success order" → ON/OFF toggle | The control is **Shuffle order** (a Off / On this page / Group A-C dropdown). | Now a switch like Required. ON = `randomizationGroup: 'page'`; OFF removes it. A group chosen earlier (A/B/C) is kept and shown in the hint until the switch is turned off; creating new A/B/C groups is no longer offered. | U1-U4 PASS (saved to DB); `rand3` PASS (shuffling still works, numbering sequential). |
| 3 | Required indicator | Respondent view drew a 6 px red dot; the editor showed nothing. | Red `*` right after the label text in the editor, the respondent page, the NPS follow-up and the preview tab; removed when Required is off; screen readers get "(required)". | U5-U7, V1 PASS; unit test. |
| 4 | Share dropdown outside click | Radix Popover defers outside-press handling to the following `click` and ignores a click an ancestor stops; the editor canvas stops every click (`onClick={e => e.stopPropagation()}`), so clicks on the canvas, question text and cards never closed it. | New `useOutsidePressDismiss` (capture-phase `pointerdown`, nested menus/portals count as inside). Used by Share and the multi-value picker in the logic panel. | `share1` before: canvas / text / card FAIL; after: 7/7 PASS. `share3`: nested team menu keeps it open, trigger toggles it. |
| 5 | Character limits | Min/Max characters existed but accepted negatives, decimals, text and min > max. | Whole numbers only (min >= 0, max >= 1, <= 100000), min <= max enforced from both boxes, inline error, invalid entry reverts on blur, empty = no limit. Respondent side: live "n / max" counter, minimum hint, `maxLength` on the field. Enforcement was already present in the browser and on the server. | U8-U14 PASS; V1-V7 PASS including server rejecting too-short and too-long answers with 422; 4 + 3 new unit tests. |
| 6 | Review | Other controls with the same click-swallowing problem and the same hard-coded height assumption were found and fixed as above. | - | - |

Checks on this change set: frontend 85 files / 382 tests PASS, backend 40 / 205 PASS, `tsc` frontend and backend clean, ESLint 0 errors / 18 warnings (unchanged), `vite build` PASS; earlier suites re-run: `ord1` 14, `ord4` 14, `rand3` 4, `share1` 7 PASS. Not verified on production (needs a login and a deployment).

---


## 34. Profile menu, sidebar logout, compact save status, mobile fixes (2026-12-22) — verified locally

- **Top-right account menu** (`AccountMenu`): initials/avatar, full name, email, Profile settings, Admin panel (admins only) and a working Log out; closes on outside click and Escape. Sidebar and menu read the same data (`useAccountSummary`). Roles are only `user`/`admin`; there is no "QA Tester" role in the code, so none is shown.
- **Sidebar profile** keeps badge, name and email and has a visible **Log out** button directly beneath. Logout clears `sb_*` storage and the query cache and returns to `/login`; a protected URL then redirects back to login.
- **Save status** shows a short "Saved" only at ≥1024 px; tablet and mobile show the icon alone. The exact age ("Saved 2 minutes ago") is only in the tooltip. Explicit Save is unchanged.
- **Mobile fixes found by real-browser QA**: (1) the mobile sidebar drawer was a full viewport tall, pushing Log out off-screen (`h-auto`); (2) the block rail (options / add below / drag) sat at x = -20 px on a 390 px phone and could not be tapped, so below `md` it is now a row above each card; (3) the settings popover measured its height only once, so tall panels (calculated field) could run past the screen bottom: it now uses a `ResizeObserver`.
- **Test evidence** (local, real API + MySQL): `qa1` 42/42 (desktop, tablet, mobile); `audit1` (33 blocks: create, duplicate, move, delete, reload) 8/8 at 1440, 768 and 390; `ui1` 24/24, `share1` 7/7, `ord1` 14/14, `ord4` 14/14, `rand3` 4/4 at the sizes run. Vitest 85 files / 382 tests, backend 40 / 205, both `tsc` clean, ESLint 0 errors / 18 warnings, `vite build` OK, `npm audit --omit=dev` 0 vulnerabilities (frontend).
- **Production** (commit `64dd629`, Vercel deployment Ready; frontend-only change, so Railway was not redeployed): in the existing logged-in session the live site shows the sidebar Log out under the email, the top-right account menu (name + email, Profile settings, Log out) and closes it on outside click; at 390 px there is no horizontal overflow and the block rail is on-screen. `/health`, `/api/health` and `/api/health/ready` return 200 through the Vercel proxy, unauthenticated `/api/surveys` returns 401. The production Log out button was deliberately not clicked, to keep the user's session; logout is verified locally and in `qa1`.
- **Not covered**: real touch drag on phones (drag uses the same pointer sensors but was only tested with mouse); payment and reCAPTCHA blocks stay disabled without credentials.

---

## 35. Reporting, SPSS/Excel export, charts and bulk operations (2026-12-22)

- **One shared dataset** (`lib/export/response-dataset.ts`): respondent-level, column-oriented. Responses CSV, Excel and SPSS are all built from it, so the three formats carry identical data. Coding: single choice/Likert -> numeric code + value labels; checkboxes -> one 0/1 variable per option (+ `_other`); ranking -> one rank variable per option; matrix -> one coded variable per row; NPS -> 0-10 (+ `_followup`); number inputs -> numeric; the rest text. Unanswered stays missing. Variable names are `Q{n}`, `Q{n}_{i}`, `ResponseID`, `SubmittedAt`, `Status` (1 submitted, 2 partial, 3 terminated), `Respondent`.
- **Export menu** (Answers tab header, summary card, and "Export selected" in the submissions table): Summary CSV (unchanged), Responses CSV, Excel (.xlsx), SPSS (.sav). The old single "Export CSV" button is replaced by this menu; the aggregate CSV format is unchanged.
- **Excel**: hand-written OpenXML streamed through `fflate` (small, MIT, no known advisories). SheetJS was rejected (open advisories in the npm build), ExcelJS cannot write charts and is large (it is kept as a dev-only reader for tests). Sheets: Summary (status pie, responses-per-day column chart, per-question tables with native bar/column/pie charts, NPS breakdown), Responses (labels as text, real Excel dates, frozen header, autofilter), Codebook. Text is written as inline strings, so `=`, `+`, `-`, `@` values stay plain text. Limits are enforced (32,767 chars per cell, 1,048,576 rows, 16,384 columns); truncations are counted and reported in a toast.
- **SPSS**: a native `.sav` writer (no Python, no R): compressed, UTF-8, variable and value labels, long variable names, very-long-string records (252 data bytes per segment, the PSPP convention), dates as SPSS seconds. The file is verified by the independent `sav-reader` package (dev-only).
- **Charts in the app**: new "Responses per day" bar chart and "Response status" donut above the per-question cards; matrix questions now get a chart too (they were tables only). Existing bar/pie toggles are unchanged.
- **Bulk operations**: row selection with select-all in the submissions table (desktop and mobile cards), bulk export of the selection (CSV/Excel/SPSS), and bulk delete or hide with a confirmation dialog. New backend support: `DELETE /surveys/:id/responses` accepts `responseIds` (1-1000, always scoped to the survey in the URL and to the owner; the client batches by 500). The participant-erasure filter now also covers `partial` responses (it previously skipped them). Bulk insert/reorder/edit of options, ranking items and matrix rows already existed and still pass `ord1`, `ord4`, `audit1`, `ui1`. Bulk **edit/update of respondent answers is intentionally not offered**: submitted responses are immutable evidence; there is no bulk import of responses either (insert happens only through the public respondent flow).
- **Evidence** (local real API + MySQL): `exp1` Playwright suite 31/31 at 1440x900, 768x1024 and 390x844 (graphics, all four downloads checked against the database through exceljs / sav-reader, formula-like and Unicode text, selection export of exactly the selected rows, hide, permanent delete, foreign ids delete nothing, unauthenticated delete gives 401, no JS errors). Large dataset: 20,000 seeded responses (15,995 completed): CSV 0.5 s / 2.7 MB, xlsx 0.75 s / 1.6 MB, sav 0.46 s / 1.6 MB from the browser; row counts and the colour / age aggregates are identical across API, xlsx and sav. Unit tests: `report-exports` (15) and `report-exports-scale` (4, including 20,000 rows through all three writers and the Excel row limit). Vitest 87 files / 401 tests, backend 40 / 209, both `tsc` clean, ESLint 0 errors / 18 warnings, `vite build` OK, frontend `npm audit --omit=dev` 0 vulnerabilities.
- **Not verified / caveats**: no Excel, SPSS, PSPP or LibreOffice is installed here, so the files were checked with independent parsers and macOS Quick Look (which opened the workbook and showed the tables), but the **native chart rendering in real Excel was not seen** (the chart XML follows the schema order but is unproven there). The partial status exists in the model but the responses API does not return partial rows, so partial counts are 0 in exports. The server's `npm audit --omit=dev` reports 2 high findings in `mysql2` through `prisma` (SQL injection only under the `NO_BACKSLASH_ESCAPES` SQL mode; fix needs a breaking Prisma downgrade); this was not touched here. Bulk delete in production requires the Railway backend to run the new code.

---

## 36. Admin panel, dashboard analytics, editor borders, preview button, dropdown guard (2026-12-22)

- **Admin panel**: new header with the signed-in email and a **Log out** button (clears `sb_auth_token`/`sb_user`; `/admin` then redirects to login). New admin-only `GET /api/auth/admin/users` (search by email/name, status and role filters, pagination, max page size 100) with an explicit `select`: id, email, name, role, status, 2FA flag, dates and survey count. `passwordHash` and 2FA secrets are never selected. An "All users" card (table on desktop, cards on phones) lists every account with its email; KPI cards show users/approved/pending/admins/surveys/responses. Approve/Revoke/Deny reuse the existing endpoint; an admin can no longer revoke their own access (400) and an unknown user gives 404. The production "Access Denied ... role: user" screen in the report is the intended guard for a non-admin account; it is not changed or bypassed.
- **Dashboard**: new `GET /api/surveys/analytics/overview` (per user/team; real DB aggregates). KPI cards (surveys, responses, last 7 days vs previous 7, 30 days, completion rate, form views), a 30-day responses area chart, status donut, top surveys, recent responses and recent surveys. Completion rate = submitted / (submitted + partial + terminated). Survey cards now take their response counts from this one request (0 per-card `/responses` calls; it was 118). "Export CSV" on the trend card downloads a separate overview CSV (summary, per-day, per-survey; UTF-8 BOM, CRLF, formula-safe).
- **Survey editor**: title and description inputs have a complete 1px border with a visible focus ring instead of corner arcs; the global cause (`ring-0` plus inherited ring offset) is fixed in `index.css`.
- **Settings (assumption, please confirm)**: the request to "highlight only Form Theme and Headings" is ambiguous and nothing like it existed in the code. Implemented as: the Form Theme card gets a stronger border/ring and a marked title, and the Heading Font option sits in a highlighted box. Exactly two elements carry `data-highlighted="true"`; patterns and other settings are not highlighted.
- **Preview button**: a visible outlined "Preview" button on every submission row (desktop table and mobile cards); the card/table switch moved from `md` to `xl` so the button is never scrolled out of view at tablet widths.
- **Dropdowns**: a global capture-phase guard (`src/lib/popup-label-guard.ts`) stops a click on a `<label>` from activating a dropdown trigger (it focuses it instead). Clicking the trigger itself still opens it.
- **Evidence** (local real API + MySQL): admin suite 21 checks and dashboard/editor/settings/preview/dropdown suite 30-31 checks at 1440x900, 768x1024 and 390x844, no failures; dashboard KPIs, user list and overview CSV equal the DB; no password/hash in page or API; wrong password rejected; export/bulk regression `exp1` 31/31 at all three widths. Vitest 89 files / 405 tests, backend 41 / 215, both `tsc` clean, ESLint 0 errors / 18 warnings, `vite build` OK, frontend `npm audit --omit=dev` 0 vulnerabilities.
- **Caveats**: logout is client-side (JWTs are stateless; the token stays valid until expiry). Partial responses are not returned by the responses API. The new admin/analytics endpoints need the Railway backend deploy; production was not verified. The Submissions table still renders all rows without virtualization (pre-existing).

---

## 37. Authentication flow: signup, login, logout, expiry (2026-12-22)

- **Root causes found**: (1) signup never produced a session and always said "awaiting administrator approval", even for the first user (who is auto-approved as admin); the user then hit a red "Account pending approval" error toast on login, which read as "cannot log in". (2) The login page stopped redirecting after "Use a different account" (`forceAccountSwitch` was never reset), so a successful login left the user on the form while the session was already stored; going back showed them signed in. (3) A non-admin sent from `/admin` landed on "Access Denied". (4) Any non-network error (including 5xx/429) during the profile refresh cleared the stored session. (5) Expired and invalid tokens were indistinguishable and handled differently per page; (6) logout could show a stray "Authentication Required" toast and fired twice on a double click.
- **Server**: `POST /auth/register` returns `token` + `requiresApproval:false` only for an approved account (the first user); everyone else gets `requiresApproval:true` and no token, so signup cannot skip the approval gate. `POST /auth/login` now checks the password before the approval state (a wrong password on a pending account says "Invalid credentials" and does not reveal the account exists). Error responses carry codes: `INVALID_CREDENTIALS`, `ACCOUNT_PENDING`, `ACCOUNT_REJECTED`, `EMAIL_IN_USE`, and the auth middleware returns `TOKEN_EXPIRED` ("Your session has expired...") or `TOKEN_INVALID`. Existing message strings are unchanged.
- **Client**: signup of an approved account stores the session and redirects (admin to `/admin`); a pending signup shows an "Account created, waiting for approval" panel with a "Go to sign in" button (email prefilled). Login errors are inline (`role=alert`) with accurate text: wrong credentials, waiting for approval (informational, not red), rejected, rate limited, server unreachable, server error. Double submit is blocked. After login the redirect is computed once per user (`resolvePostLoginPath`: admins to `/admin`, others to `/dashboard`, a remembered page only if the role may open it, open-redirect safe). A session rejected by the API (expired/invalid token) is cleared once, from any page, and the login page says "Your session has expired". A transient failure (5xx, 429, offline) no longer logs the user out. Logout is idempotent (double click = one logout, one toast), redirects to `/login`, clears the query cache, and other open tabs follow it through the `storage` event (same for logging in).
- **Evidence** (real API + real MySQL; the first-user case ran against an isolated empty scratch MySQL instance on port 3307 with a second API on port 3012, both removed afterwards; no production access): Playwright `auth2` 42/42 at 1440x900, 768x1024 and 390x844: first signup -> `/admin` signed in; refresh; logout (double click = 1 toast); pending signup panel; pending login info; wrong password message; duplicate email; mismatched passwords; admin approves through the UI; approved login -> `/dashboard` with no failure message, one login request, no redirect loop; refresh; `/login` while signed in bounces to `/dashboard`; back button; two tabs (logout in one signs the other out); protected page after logout; non-admin from `/admin` -> `/dashboard`; expired token on load and mid-session; garbage token; profile 500 keeps the session; double Enter = 1 request; "Sign out & use admin account" -> admin. The admin suite `adm1` still passes 21/21 against the main local database. Vitest 90 files / 414 tests, backend 42 / 222, both `tsc` clean, ESLint 0 errors / 17 warnings, `vite build` OK.
- **Caveats**: logout is still client-side (JWTs are stateless and valid for 24 h; there is no server-side revocation), and the auth middleware does not re-check approval status on each API call, so revoking an already-signed-in user takes effect at their next profile refresh (every minute in the app), not instantly at the API. Production was not tested in a browser; the Railway backend must be deployed for the new codes (the frontend falls back to the message text for the legacy "Invalid credentials" response).

---

## 38. Sidebar reordering, chart theme, branding and navigation (2026-12-22)

- **Project drag-and-drop:** dragging is clamped to the real project list (`dnd-bounds.ts`), so a project can never be dropped into the empty area below the last one. Same-list reordering now works (it used to be a no-op) and the order is remembered per account **in the browser** (`project-order.ts`, `localStorage`). The API has no position field for surveys, so no server or schema change was made. Consequence: the order is not shared between browsers or devices. A nullable `Survey.order` column would fix that, but it needs a migration and was deliberately not added without approval. Moving a project into or out of a folder is still saved on the server.
- **Charts:** one theme (`src/lib/chart-theme.ts`) maps all charts to the design tokens (`--chart-1..5` monochrome ramp, `--chart-success|warning|negative`, light and dark). Applied to the dashboard, the answers overview and the per-question charts. Tooltips, axes, grids and legends share it. Analysis panels lost their hard-coded grey/blue/orange classes.
- **Branding and navigation:** "Open Survey Builder" with the existing Sparkles mark sits at the top of the sidebar. Dashboard is a sidebar item (`/dashboard`), next to Admin (administrators) and Settings. The header no longer carries the Dashboard link.
- **Admin:** the Admin page has the same sidebar. Settings opens the existing account settings (profile, password, 2FA) in a dialog because an admin has no survey to open the editor's Account section from. The sidebar's accessible name is "Account settings".
- **Headings:** page title (h1) and subtitle per page, section headings below; the document title is "Open Survey Builder".

## 39. Production readiness pass (2026-12-24)

This section is the latest status. It supersedes older commit, deployment, and test-count lines above.

**Overall status: NOT FULLY PRODUCTION-READY.** Supported survey workflows are deployed and passed the checks recorded here. Payment, reCAPTCHA, Google sign-in, password reset, and direct production SQL remain BLOCKED or NOT VERIFIED.

### 39.1 Bugs discovered and fixes

| Bug | Fix | Commit |
| --- | --- | --- |
| Sign-in email and password fields were missing autocomplete, and change-password / disable-2FA controls were not inside forms | Added `autocomplete="username"` and wrapped the settings password actions in forms | `e80afab` |
| `mysql2` advisory GHSA-f763-mv98-7rv9 via Prisma CLI | Server override to `mysql2@3.25.0`; `npm audit --omit=dev` reports 0 | `e80afab` |
| Double-clicking Submit sent two `POST /api/surveys/respond` requests. Locally both returned 201 and the thank-you page showed two success toasts. A later second request returned 400 after the first had finished | Public survey and the authenticated response hook ignore a second final submit while the first is in flight. The API writes submitted, partial, and terminated states with `updateMany` only while the response is still open, so a concurrent second write returns 400 and does not notify again | `595150f` |

Earlier same-day fixes that remain in this deployment: asset cache revalidation, quota row lock, termination timestamp, publish dirty state, calculated fields and automation, duplicate public import, and mobile dashboard overflow.

### 39.2 Security checks

| Check | Result |
| --- | --- |
| Missing token, invalid token, expired token on production `GET /api/surveys` | PASS: 401, `TOKEN_INVALID`, `TOKEN_EXPIRED` |
| Local expired token | PASS: 401 `TOKEN_EXPIRED` |
| Profile and public survey payloads | PASS: no `passwordHash` or `twoFactorSecret` |
| Non-admin `GET /api/auth/admin/users` | PASS: 403 |
| Unauthenticated surveys, responses, profile, admin | PASS: 401 |
| Missing survey | PASS: 404 |
| Local cross-user survey and response reads | PASS: 403 |
| Production cross-user IDOR with a second account | NOT VERIFIED |
| CORS preflight from the Vercel origin / `https://evil.example` | PASS: 204 with matching origin / 403 |
| Upload path traversal | PASS: 404 |
| Production env names present: `DATABASE_URL`, `JWT_SECRET`, `ALLOWED_ORIGINS`, `FRONTEND_URL`, `UPLOADS_DIR` | PASS: names only; values not recorded |
| SMTP, Google, reCAPTCHA, payment credentials | Absent; those features stay disabled |

### 39.3 Tests and builds

| Check | Result |
| --- | --- |
| Frontend unit tests | PASS: 101 files, 467 tests |
| Backend unit tests | PASS: 48 files, 243 tests |
| Frontend and backend `tsc --noEmit` | PASS |
| Frontend and backend production builds | PASS: live bundle `assets/index-CHS8RC-5.js` matches the local build |
| ESLint | PASS: 0 errors, 18 existing warnings |
| `npm audit --omit=dev` frontend and server | PASS: 0 vulnerabilities |
| Local Prisma migrate status | PASS: 3 migrations, schema up to date |
| Local MySQL integrity | PASS: 65 users, 656 surveys, 0 orphan surveys, 0 orphan responses |

### 39.4 Deployment

| Item | Value |
| --- | --- |
| Application commit | `595150f991fac2cd24d03fa9f08dbfcf62ccadfe` |
| Documentation commit currently on `main` | `97a1d2b2b27674bc31f36bc76736e393be492bad` |
| Vercel | `dpl_65DBer4n7RnUmYPLrKazhMFFv5wU` Ready, aliased to https://open-survey-builder.vercel.app |
| Vercel URL | https://open-survey-builder-ls2ehko6c-riya-singhs-projects-bbe64e30.vercel.app |
| Railway | `12a68e50-17cb-4c0d-96cd-155fba1e0bac` SUCCESS for commit `97a1d2b` |
| Railway URL | https://api-production-ea2740da.up.railway.app |
| Health | `GET /health/ready` returned `{"status":"ok","database":"ok"}` directly and through the Vercel proxy |
| Migrations | Railway startup log: 3 migrations found, none pending |
| Vercel runtime errors, last hour | None reported |

### 39.5 Production journeys retested after `595150f`

- Login stored a session and opened `/dashboard`. Refresh kept the session. Logout cleared the token and `/settings` redirected to `/login`.
- Sign-in email autocomplete is `username`. Settings password field is inside a form.
- Dashboard at 390px and 768px had no horizontal overflow.
- Controls editor showed the short-answer question. Answers listed the new calculated response.
- Public calculated survey completed on a 390px viewport. Double-clicking Submit sent one `201` and one success toast. Stored computed fields were score 10 and bonus 1.
- Two concurrent production submits for one new response session returned one `201` and one `400`. Authenticated read showed one submitted row.
- Quota survey public page showed the response-limit message.
- Non-admin `/admin` showed Access Denied.
- Browser console and failed-request checks on the successful journeys were empty.

Production rows were verified through authenticated API reads. Existing non-test surveys were left in place. Isolated `A2Z Prod` surveys received the new readiness responses.

### 39.6 Remaining blockers

1. BLOCKED: Payment and reCAPTCHA stay unavailable because no processor or site keys are configured, and the existing controls are not real payment or bot protection.
2. BLOCKED: Google sign-in is not implemented and no Google credentials are configured.
3. BLOCKED: Password reset stays disabled because `SMTP_HOST` is not set.
4. BLOCKED: Production MySQL is reachable only on `railway.internal`, and Railway SSH has no registered key. Direct production SQL and production `sql_mode` were not verified. Database health is verified through `/health/ready`.
5. NOT VERIFIED: Production IDOR with a second signed-in account.
6. NOT VERIFIED: A natural 24-hour session expiry. Expired-token handling was tested instead.
7. Frontend Content-Security-Policy remains report-only.

## Documentation history

This file replaced ~70 phase reports, plans, specifications and guides. To keep it readable, the verbatim copies of the older material (Phase 0–5 working documents, earlier-program reports, working-session snapshots, per-phase test matrices, specifications, the code-base architecture write-up and the long deployment guides) were removed from this file. **They are not lost:** the complete previous version of this document (≈8,500 lines) is in git history — `git show 92d632d:FINAL_SURVEY.md` — and the evidence files (screenshots, JSON/SQL/Python probes, `live_api_verify.sh`) remain under `docs/FINAL_PROJECT_RELEASE/`.
