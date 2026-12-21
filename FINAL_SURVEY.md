# FINAL_SURVEY.md — Open Survey Builder: final engineering report

**Single consolidated project document.** This is the only project-owned Markdown file in the repository (the MIT `LICENSE` is a separate, non-Markdown file). It replaces the ~70 phase reports, plans, specifications and guides that existed before the final audit; every unique finding, decision, test result, specification and instruction from them is preserved below (sections 1–27 are the curated, authoritative text; the *Preserved source documents* inside each section and the appendices are the original texts, with only their headings demoted and their cross-links re-pointed). If a preserved historical document says "not committed", "not deployed" or quotes older test counts, **sections 8, 16 and 26 are authoritative** — they were produced by the final audit on **2026-12-21**.

| | |
|---|---|
| Frontend | https://open-survey-builder.vercel.app/ (Vercel, Vite + React 18 + TypeScript) |
| Backend | https://api-production-ea2740da.up.railway.app (Railway, Express 5 + Prisma 7 + MySQL) |
| Repository | `RiyaSingh-2310/Open-Survey-Builder`, branch `main` |
| Audited commit | `e18aa81` (pushed by the owner at 14:49 IST on 2026-12-21) + the uncommitted audit fixes listed in section 8.4 |
| Overall status | **PARTIALLY COMPLETE** — see sections 26 and 27 (8 authenticated browser checks BLOCKED, production data audit BLOCKED, Railway API auto-deploy NOT EVIDENCED, staging not created) |

> Secrets policy: no credential, token, password or private e-mail appears in this file. Environment variables are listed by **name** only.


## Table of contents

1. Project overview · 2. Final architecture · 3. Original Phase 0 findings · 4. Phase 1 implementation and test results · 5. Phase 2 logic and branching results · 6. Phase 3 integration and compatibility results · 7. Phase 4 security and validation results · 8. Phase 5 final audit and closure · 9. Complete feature inventory · 10. Frontend and backend architecture · 11. Database schema and compatibility · 12. API endpoint and integration overview · 13. Authentication and authorization · 14. Security audit and resolved findings · 15. Known limitations and unresolved blockers · 16. Automated test results · 17. Browser testing results · 18. Desktop and mobile QA · 19. Build, TypeScript and ESLint results · 20. Environment configuration requirements · 21. Local setup and execution instructions · 22. Production architecture · 23. Automatic deployment configuration · 24. Backup and rollback instructions · 25. Final release checklist · 26. Final project status · 27. Exact remaining user actions · Appendices A–C (historical reports and consolidation record)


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

See [[LOCAL_SETUP](#src-docs-local-setup)](#src-docs-local-setup) for the full checklist. Short version:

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

Deployment: [[DEPLOYMENT](#src-docs-deployment)](#src-docs-deployment) · API: [[API](#src-docs-api)](#src-docs-api) · MySQL notes: [[MYSQL_MIGRATION](#src-docs-mysql-migration)](#src-docs-mysql-migration)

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

### 2.2 Preserved source documents
<a id="src-docs-feature-discovery-phase-0-codebase-architecture"></a>

### 2.2.1 — Codebase architecture (Phase 0)

*Preserved source: former `docs/FEATURE_DISCOVERY_PHASE_0/CODEBASE_ARCHITECTURE.md`.*

#### Codebase Architecture

Evidence legend: **[V-code]** read in source · **[V-cmd]** verified by a command · **[V-browser]** observed in the browser · **[A]** assumption.
All paths are relative to `/Users/riya_singh/Desktop/Rgot/Open-Survey-Builder`.

##### 1. Stack and versions

| Layer | Technology | Version (installed) | Evidence |
|-------|-----------|---------------------|----------|
| Language | TypeScript (frontend + backend), some `.mjs` scripts | TS 5.8.3 (root), 5.9.3 (server) | [V-cmd] `node_modules/typescript/package.json` |
| Frontend framework | React + react-router-dom v6 | React 18.3.1, router ^6.26.2 | [V-cmd] |
| Frontend build | Vite + `@vitejs/plugin-react-swc` | Vite 6.4.1 | [V-cmd] |
| UI kit | Tailwind CSS 3.4.17, Radix UI primitives (shadcn pattern, `components.json`), lucide-react, sonner toasts, `@dnd-kit` (drag & drop), recharts | – | [V-code] `package.json` |
| Data fetching | `@tanstack/react-query` ^5.56 + a thin `fetch` wrapper | – | [V-code] `src/lib/api.ts` |
| Backend framework | Express 5.2.1 (ESM, `"type":"module"`) | 5.2.1 | [V-cmd] `server/node_modules/express` |
| ORM | Prisma 7.10.1 with `@prisma/adapter-mariadb` | 7.10.1 | [V-cmd] |
| Database | MySQL (local server 8.0.46) | – | [V-cmd] `SELECT VERSION()` |
| Auth | `jsonwebtoken` (JWT, 24 h), `bcryptjs` (cost 10), TOTP 2FA via `otpauth`/`qrcode` | – | [V-code] `server/src/controllers/auth.ts:59,119` |
| Validation | `zod` 3.25.76 (server request validators) | – | [V-code] `server/src/validators/*` |
| Uploads | `multer` 2.x disk storage | – | [V-code] `server/src/uploads.ts` |
| Mail | `nodemailer` (needs SMTP env) | – | [V-code] `server/src/mailer.ts` |
| Tests | Vitest (root 4.1.0, server ^3.2.4), Testing Library for React, supertest on the server | – | [V-code] |
| Runtime | Node v22.22.1 / npm 10.9.4 locally; `node:20` in Docker images | – | [V-cmd] / [V-code] |

##### 2. Repository layout

```
Open-Survey-Builder/
├── src/                      React SPA
│   ├── main.tsx, App.tsx     entry (createRoot → <App/>)
│   ├── app/routes.tsx        route table (lazy pages)
│   ├── features/
│   │   ├── auth/pages        Login, ResetPassword
│   │   ├── dashboard/        dashboard panels (custom domains, branding)
│   │   ├── marketing/pages   Landing
│   │   ├── survey-editor/    Editor page + ~70 components, hooks, lib (editor-blocks.ts)
│   │   ├── survey-response/  PublicSurvey page, renderers, runtime logic (visibility, validation helpers)
│   │   ├── survey-analysis/  charts, insights, filters
│   │   ├── system/pages      AdminPanel, NotFound
│   │   └── user/pages        Profile
│   ├── components/ hooks/ lib/ providers/ contexts/ services/ types/ utils/
│   └── types/survey.ts      Question / logic / answer / settings types
├── server/
│   ├── src/index.ts          entry (listen + hourly retention job)
│   ├── src/app.ts            Express app: CORS, headers, route table
│   ├── src/config.ts         env → config, origin allow-list
│   ├── src/controllers/      auth, survey, survey-insights, survey-revisions, team, custom-domains, public-form-access
│   ├── src/middleware/       auth (JWT), rate-limit (in-memory)
│   ├── src/lib/ validators/ security/ jobs/
│   ├── prisma/schema.prisma + migrations (2)
│   ├── tests/                ~30 server test files
│   ├── Dockerfile, railway.toml
├── tests/                    62 frontend test files (Vitest)
├── docs/                     existing documentation (not modified in Phase 0)
├── vercel.json, Dockerfile (frontend static image), docker-compose.yml, launch.sh
├── supabase/                 legacy folder (project migrated to MySQL; see section 11.5.1)  [A: unused]
└── scripts/demo/             added in the previous task (uncommitted)
```
[V-cmd] `ls`, [V-code].

##### 3. Entry points and routing

- **Frontend entry:** `index.html` → `src/main.tsx` → `src/App.tsx` → `src/app/routes.tsx`.
- **Backend entry:** `server/src/index.ts` imports `server/src/app.ts` (`app.listen(port,'0.0.0.0')`), then schedules `jobs/retention-cleanup.ts` 15 s after boot and hourly.

Frontend routes (`src/app/routes.tsx`, `src/lib/survey-routes.ts`):

| Path | Page | Guard |
|------|------|-------|
| `/` | `features/marketing/pages/Landing` | public |
| `/login`, `/reset-password`, `/pending` | Login, ResetPassword, PendingApproval | public |
| `/dashboard` | `features/dashboard/pages/Dashboard` | `ProtectedRoute` |
| `/survey/:id` | `features/survey-editor/pages/Editor` | `ProtectedRoute` |
| `/p/:code` (+ legacy `/public/:code`, `/public-response/:code`) | `features/survey-response/pages/PublicSurvey` | public |
| `/profile`, `/admin` | Profile, AdminPanel | `ProtectedRoute` |
| `*` | NotFound | – |

##### 4. Authentication and authorization

- **Register/login** `POST /api/auth/register|login`. First registered user becomes `admin` + `approved`; everyone else is `user` + `pending` (`auth.ts:125-126`). Login rejects `pending` (403 "Account pending approval") and `rejected` accounts (`auth.ts:160-165`).
- **Token:** JWT `{userId}` signed with `JWT_SECRET`, expires in 24 h. Stored by the SPA in `localStorage['sb_auth_token']` and sent as `Authorization: Bearer` (`src/lib/api.ts`). Middleware: `server/src/middleware/auth.ts` (`auth`, `optionalAuth`) — only the user id is attached; the role is looked up per handler.
- **2FA (TOTP):** `/api/auth/2fa/*`, 5-minute interim token (`auth.ts:66`).
- **Admin:** `GET /api/auth/admin/pending`, `PUT /api/auth/admin/profiles/:id` check `user.role === 'admin'` inside the handler (`auth.ts:504,531`). Frontend `AdminPanel` behind `ProtectedRoute`.
- **Team roles:** `TeamMember.role` = owner / admin / member, checked in `controllers/team.ts`.
- **Survey ownership:** enforced in controllers (`hasSurveyAccess` in `survey.ts`; tests `server/tests/surveys.ownership.test.ts`).
- **Rate limits (in-memory, per IP):** auth endpoints; `public-write` = 30 req / 5 min covering response-session, respond, insights, unlock (`app.ts:123`); avatar upload 10 / 5 min; invitations 10 / 15 min. [V-code]

##### 5. Survey creation architecture

1. **Create:** sidebar "New survey" → `SurveySidebar.handleCreateSurvey` (`src/features/survey-editor/components/SurveySidebar.tsx:87`) → `useMutateSurvey.createSurvey` → `POST /api/surveys` → `createSurvey` (`server/src/controllers/survey.ts:404`) → Prisma `survey.create`. The survey **exists in the database immediately** and the SPA navigates to `/survey/:id`.
2. **Edit:** `Editor.tsx` holds survey state in `hooks/useSurveyState.ts`. Auto-save is **disabled** (`autoSaveEnabled: false`, `useSurveyState.ts:251`); the header **Save** button calls `manualSave` → `PUT /api/surveys/:id` (`updateSurvey`, `survey.ts:485`). Each save writes a `SurveyRevision` snapshot (54 rows exist in the local DB). [V-code][V-cmd]
3. **Publish:** Share popover → "Public Status" switch (`src/components/survey/ShareSurveyButton.tsx`) sets `isPublished`; the server generates `publicCode = randomBytes(8).toString('base64url')` on first publish (`survey.ts:572`).
4. **Respond:** `/p/:code` → `GET /api/surveys/public/:code` (404 unless published) → `POST /api/surveys/:id/response-session` (creates a draft response + session token) → `POST /api/surveys/respond` on submit.

##### 6. Question model and block definitions

- Types: `src/types/survey.ts` — `QuestionType` (`text, multipleChoice, checkboxes, likert5/7/10, matrix, ranking, fileUpload, signature, payment, recaptcha, content, hiddenField, calculatedField`) plus a finer `QuestionBlockType` (`shortText … embed`) and `QuestionInputType` (`text, textarea, number, email, tel, url, date, time`).
- Insert palette: `src/features/survey-editor/lib/editor-blocks.ts` (`EDITOR_BLOCKS`, 36 entries incl. welcome/thanks). Payment and reCAPTCHA are flagged unavailable through `/api/system/capabilities`.
- Stored form: the whole `questions` array is one JSON column (`Survey.questions`). The server validates only the top-level survey shape (`z.array(z.unknown())`) — **question contents are not validated server-side**. [V-code] `server/src/validators/survey.ts`
- Editing UI: `QuestionInlineEditor.tsx` (inline), `QuestionSettingsPopover.tsx` (Block options), `QuestionConditionalLogic.tsx`, `BlockInserter.tsx`, `BulkInsertOptionsDialog.tsx`, `SortableQuestionCard.tsx` (drag reorder).
- "Turn into" is restricted to compatible families (text / contact / numeric / date-time / selection). [V-browser]

##### 7. Conditional logic

- Data: one `QuestionLogic {enabled, match:'all'|'any', conditions[], actions[]}` per question; legacy single `conditionalLogic` still supported.
- Evaluation: `src/features/survey-response/lib/question-visibility.ts` → `expression-runtime.ts`. Only `show_block` / `hide_block` are executed at runtime. A block that is the target of a `show_block` starts hidden; later rules win.
- Editor UI limits: the logic panel excludes the question that holds the rule from both the WHEN and THEN lists (rules must be stored on a third question). [V-code][V-browser]
- Action types defined: `show_block, hide_block, jump_to_page, calculate, require_answer, disable_completion` — **only show/hide execute for respondents** (see inventory).
- Survey-level `automationRules` (Settings → Automation rules) has a runtime library (`automation-rules.ts`) that **nothing imports** except tests. [V-cmd] `rg evaluateAutomationRules`

##### 8. Respondent experience

`PublicSurvey.tsx`: welcome → (optional recording permission) → pages split by `pageBreak` blocks → thank-you or redirect. State: `useSurveyResponseLogic` (answers, draft in `localStorage['survey-response-draft:<code>']`, response session). Validation runs only on **Submit** over visible questions (`getFirstValidationError`, `src/lib/answer-values.ts`). Progress bar top/bottom (`PublicSurveyProgressBar`). Appearance from `survey.appearance`; branding/SEO/share metadata/custom head code exist.

##### 9. Response submission and storage

`submitResponse` (`survey.ts:728`) requires the survey to be published, applies access rules (closed, max submissions, password, duplicate protection), then stores `answers` (JSON array of `{questionId,value}`) and `metadata` in `SurveyResponse`. **No answer validation on the server.** Partial submissions and notifications are optional features (`lib/partial-submissions.ts`, `lib/survey-notifications.ts`).

##### 10. File upload implementation

| Use | Mechanism | Evidence |
|-----|-----------|----------|
| Respondent "File upload" question | Client reads file into a `dataUrl` stored **inside the answer JSON** (limits shown in UI: 2 MB per file, 6 MB total); API body limit `express.json({limit:'10mb'})` | `src/features/survey-response/components/FileUploadQuestionRenderer.tsx`, `src/types/survey.ts` `UploadedFileValue`, `app.ts:185` |
| Avatar / branding images | `POST /api/upload`, `/api/upload/branding` — multer disk storage, MIME allow-list (jpeg/png/webp/gif; svg for branding), served from `/uploads/avatars|branding` | `server/src/uploads.ts`, `app.ts:187-195,319-325` |
| Screen/audio/video recordings | `POST /api/surveys/recordings/upload` (multer, allow-listed audio/video MIME types) → `QuestionRecording` rows | `app.ts:238-269`, `survey.ts:1196` |
| Image/Video **block** upload in editor | `URL.createObjectURL(file)` — a temporary `blob:` URL, not uploaded to the server | `src/features/survey-editor/hooks/useQuestionMedia.ts:9` |

##### 11. Database and ORM

Prisma `server/prisma/schema.prisma` (MySQL provider; adapter `@prisma/adapter-mariadb`, connection in `server/src/prisma.ts`, URL helper `server/src/lib/mysql-url.ts`). 14 models: User, Team, TeamMember, Folder, Survey, SurveyResponse, QuestionRecording, ResponseDeletion, TeamInvitation, SurveyRevision, SurveyInsightEvent, CustomDomain, PasswordResetToken, DomainRoute. Two migrations applied locally. There is **no separate service layer**: controllers call Prisma directly. Details in [API_AND_DATABASE_FLOW](#src-docs-feature-discovery-phase-0-api-and-database-flow).

##### 12. Testing

- Frontend: Vitest (`vitest.config.ts`, `environment: node`, Testing Library for components) — 62 test files in `tests/` (editor blocks, logic, rendering, settings, autosave, insights…).
- Server: Vitest + supertest — ~30 files in `server/tests/` (auth security, ownership, public access, password gate, duplicate protection, partial submissions, recordings, revisions, retention…).
- No end-to-end (browser) test suite is configured although `playwright` is a devDependency. [V-code]
- Last known result of `npm test` (previous task, working tree): 166 passed, 2 failed (`question-inline-editor`, `responses-layout`). Not re-run in Phase 0 (no source changes were made).

##### 13. Build and deployment configuration

| Item | Configuration |
|------|---------------|
| Frontend build | `npm run build` (`vite build` → `dist/`), `vercel.json`: framework `vite`, output `dist`, SPA fallback rewrite |
| Vercel API proxy | `/api/*`, `/health`, `/uploads/*` rewritten to `https://api-production-ea2740da.up.railway.app` |
| Production API base | In production builds `getApiBaseUrl()` always returns same-origin `/api` (`src/lib/api-url.ts:13`), so browsers never call Railway directly |
| Backend image | `server/Dockerfile` (node:20-slim): `prisma generate`, `npm run build`; runtime runs `npx prisma migrate deploy && npm start`; `UPLOADS_DIR=/data/uploads` (Railway volume) |
| Railway | `server/railway.toml`: Dockerfile builder, restart on failure ×5 |
| Root `Dockerfile` | static `serve` image for the frontend (self-hosting; not used by Vercel) |
| Local dev | Vite on `:8080` proxying `/api`, `/uploads`, `/health` to `127.0.0.1:3011` (`vite.config.ts`); API started from `server/` |

Environment variable **names** (values never read into this report):
- Server (`server/src`): `DATABASE_URL`, `JWT_SECRET`, `PORT`, `NODE_ENV`, `ALLOWED_ORIGINS`/`CORS_ORIGINS`, `FRONTEND_URL`, `UPLOADS_DIR`/`UPLOAD_DIR`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, capability toggles (`ACCOUNT_EXPORT_ENABLED`, `ACCOUNT_DELETION_ENABLED`, `PASSWORD_RESET_ENABLED`, `GOOGLE_AUTH_REASON`, `PASSWORD_RESET_REASON`, …).
- Frontend: `VITE_API_URL` (dev only), `VITE_DEBUG`.
- Local `.env` files define (names only): root — `JWT_SECRET, DATABASE_URL, SMTP_USER, SMTP_PASS, SMTP_FROM, ALLOWED_ORIGINS, PORT, UPLOADS_DIR`; `server/.env` — `PORT, DATABASE_URL, JWT_SECRET, FRONTEND_URL, ALLOWED_ORIGINS, NODE_ENV`. Both are git-ignored.
- Production (Vercel/Railway) variable names **could not be inspected** (no dashboard access). [A]

##### 14. Observations worth carrying into later phases

1. Autosave exists in code but is switched off; edits are lost on reload unless Save is pressed.
2. The `questions` JSON is trusted by the server, so any shape the editor writes (or an API client sends) is stored.
3. Several editor features have no runtime counterpart (details in the inventory): jump/skip logic, `require_answer`, `calculate`, `disable_completion`, automation rules, survey-level hidden/computed fields, `autoJumpSingleQuestionPages`, `saveLocalDraft` toggle.
4. No in-editor respondent preview: `PreviewTab` is imported by `Editor.tsx` but never rendered, and the `?preview=true` URL flag is never read (`getPreviewSurveyPath` is unused). [V-cmd] `rg`

<a id="src-docs-feature-discovery-phase-0-api-and-database-flow"></a>

### 2.2.2 — API and database flow (Phase 0)

*Preserved source: former `docs/FEATURE_DISCOVERY_PHASE_0/API_AND_DATABASE_FLOW.md`.*

#### API and Database Flow

Evidence tags: **[V-code]** read in source · **[V-cmd]** verified by command · **[V-browser]** observed in the app. Base path for all endpoints: `/api` (route table in `server/src/app.ts`).

##### 1. How a request travels

```
React component ─► hook (src/hooks/**) ─► apiFetch (src/lib/api.ts, adds Bearer token)
   ─► /api/…  ─►  [local] Vite proxy → 127.0.0.1:3011      [prod] Vercel rewrite → Railway
   ─► Express route (server/src/app.ts) ─► middleware (auth / rate-limit / multer)
   ─► controller (server/src/controllers/*.ts) ─► Prisma client (server/src/prisma.ts) ─► MySQL
```
There is **no service layer**: controllers contain the business logic and call Prisma directly. [V-code] (`ls server/src` has no `services/`). The only "service" files are on the frontend (`src/services/teamService.ts`, `src/services/team/`).

##### 2. Endpoint inventory

Auth column: `—` public, `auth` JWT required, `opt` optional JWT. "Rate" = limiter in `app.ts`.

###### Authentication & account (`controllers/auth.ts`)
| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/auth/register` | — | rate-limited; first user = admin/approved, others pending |
| POST | `/auth/login` | — | rate-limited; blocks pending/rejected; returns JWT 24 h or a 2FA challenge |
| POST | `/auth/2fa/login` | — | verifies TOTP/backup code |
| GET/POST | `/auth/2fa/status`, `/setup`, `/enable`, `/disable` | auth | TOTP management |
| POST | `/auth/request-reset`, `/auth/reset-password` | — | needs SMTP; capability `passwordReset` |
| GET/PUT | `/auth/profile` | auth | |
| POST | `/auth/password` | auth | change password |
| GET | `/auth/export` | auth | account data export |
| DELETE | `/auth/profile` | auth | delete account |

###### Admin
| GET | `/auth/admin/pending` | auth + `role==='admin'` | list pending users |
|---|---|---|---|
| PUT | `/auth/admin/profiles/:id` | auth + admin | approve/reject |

###### Survey CRUD & publishing (`controllers/survey.ts`)
| Method | Path | Auth | Handler (line) |
|---|---|---|---|
| GET | `/surveys` | auth | `getSurveys` (294) — own + team surveys |
| POST | `/surveys` | auth | `createSurvey` (404) |
| GET | `/surveys/:id` | auth | `getSurveyById` (328) |
| PUT | `/surveys/:id` | auth | `updateSurvey` (485) — also publishes (`isPublished`) and generates `publicCode` (572) |
| DELETE | `/surveys/:id` | auth | `deleteSurvey` (594) |
| GET/POST/PUT/DELETE | `/surveys/folders[/:id]` | auth | folders |
| GET | `/surveys/:surveyId/revisions` ; POST `/revisions/:revisionId/restore` | auth | `survey-revisions.ts` |
| GET | `/surveys/:surveyId/insights` | auth | `survey-insights.ts` |

**There are no per-question endpoints.** Questions are part of the survey document: the editor sends the complete `questions` array in `PUT /surveys/:id`. "Question CRUD" therefore = survey update. [V-code]

###### Public / respondent
| Method | Path | Auth | Rate | Notes |
|---|---|---|---|---|
| GET | `/surveys/public/:publicCode` | — | – | 404 unless published; sanitised payload (`getSurveyByPublicCode` 363) |
| POST | `/surveys/public/:publicCode/access` | — | public-write | password unlock |
| POST | `/surveys/public/:publicCode/insights` | — | public-write | view/start/page/submit events |
| POST | `/surveys/:surveyId/response-session` | opt | public-write | creates draft response + session token (`startResponseSession` 619) |
| GET | `/surveys/respond/session/:responseId` | opt | – | resume session |
| POST | `/surveys/respond` | opt | public-write | final/partial submit (`submitResponse` 728) |
| GET | `/custom-domains/resolve` | — | – | branded domain → route |

###### Responses
| GET | `/surveys/:surveyId/responses` | auth | `getSurveyResponses` (914) |
|---|---|---|---|
| DELETE | `/surveys/:surveyId/responses` | auth | `deleteResponses` (947) — soft delete with `ResponseDeletion` backup |
| GET | `/surveys/:surveyId/recordings` | auth | list recordings |
| POST | `/surveys/recordings/upload` | opt, public-write | multer, `uploadRecording` (1196) |
| GET/DELETE | `/surveys/recordings/:id[/file]` | auth | |

###### Uploads
| POST | `/upload` | auth, 10/5 min | avatar (jpeg/png/webp/gif) |
|---|---|---|---|
| POST | `/upload/branding` | auth, 10/5 min | logo/cover (adds svg) |
| (static) | `/uploads/avatars/*`, `/uploads/branding/*` | — | served by Express |

###### Teams, domains, system
`/teams` CRUD + members + invitations (`team.ts`), `/invitations`, `/custom-domains` + routes (`custom-domains.ts`), `GET /health`, `GET /api/health`, `GET /api/system/capabilities` (feature flags: googleAuth, passwordReset, twoFactor, accountExport, accountDeletion, payment, recaptcha).

##### 3. UI → API → DB maps for the Survey Builder workflow

| UI action | Frontend code | Request | Backend | DB effect |
|---|---|---|---|---|
| Log in | `features/auth/pages/Login`, `AuthProvider` | `POST /auth/login` | `login` (bcrypt compare, JWT) | read `User` |
| Dashboard list | `Dashboard`, `useQuerySurveys` | `GET /surveys` | `getSurveys` | read `Survey` |
| New survey | `SurveySidebar.handleCreateSurvey` → `useMutateSurvey.createSurvey` | `POST /surveys` | `createSurvey` | **insert `Survey`** (immediately) |
| Open editor | `Editor.tsx`, `useQuerySurvey` | `GET /surveys/:id` | `getSurveyById` (ownership check) | read |
| Add/edit/delete question, change type, edit options, set Required/validation, logic | `BlockInserter`, `QuestionInlineEditor`, `QuestionSettingsPopover`, `QuestionConditionalLogic` | **none until Save** (local state in `useSurveyState`) | – | – |
| Save | header **Save** → `manualSave` | `PUT /surveys/:id` (full document) | `updateSurvey`; zod top-level validation | update `Survey`, insert `SurveyRevision` |
| Publish | Share → Public Status switch | `PUT /surveys/:id {isPublished:true}` | `updateSurvey` sets `publicCode` on first publish | update `Survey` |
| Respondent opens link | `PublicSurvey` | `GET /surveys/public/:code`, `POST …/insights`, `POST /surveys/:id/response-session` | `getSurveyByPublicCode`, `trackSurveyInsightEvent`, `startResponseSession` | insert `SurveyInsightEvent`, `SurveyResponse(status draft)` |
| Submit | `PublicSurvey.handleSubmit` → `useSubmitResponse` | `POST /surveys/respond` | `submitResponse` | update `SurveyResponse` (answers, metadata, status submitted) |
| View responses | `AnswersTab`, `useQuerySurveyResponses` | `GET /surveys/:id/responses`, `GET /surveys/:id/insights` | `getSurveyResponses`, `getSurveyInsights` | read |
| Version history | `VersionHistoryDialog` | `GET/POST …/revisions` | `survey-revisions.ts` | read / restore |

[V-code] for every row; the Dashboard/Editor/Answers/Share rows were also observed in the browser on localhost [V-browser]. Phase 0 did **not** click New survey, Save, Publish, or Submit.

##### 4. Database schema (verified read-only on the local database)

Local database `open_survey`, MySQL 8.0.46, 14 application tables + `_prisma_migrations`. The live columns of `Survey` and `SurveyResponse` match `schema.prisma` exactly. [V-cmd]

| Model | Purpose | Key columns / relations |
|---|---|---|
| `User` | accounts | `email` unique, `passwordHash`, `status` (pending/approved/rejected), `role` (user/admin), 2FA fields; 1-n Survey, Folder, CustomDomain |
| `Team`, `TeamMember`, `TeamInvitation` | collaboration | member role owner/admin/member; invitation code + expiry |
| `Folder` | grouping | `userId` or `teamId`, `order` |
| `Survey` | the form | `name`, `description`, **`questions` JSON**, `isPublished`, `publicCode` unique, welcome*/thankYou* columns, `redirectUrl`, `recordingEnabled/Required`, JSON config columns: `appearance, branding, shareMeta, seo, settings, notifications, retention, hiddenFields, computedFields, automationRules, delivery` |
| `SurveyResponse` | one respondent | `answers` JSON `[{questionId,value}]`, `status` (draft/partial/submitted), `metadata` JSON, `participantId/Email`, `deletedAt`, `purgeAfter` |
| `QuestionRecording` | screen/audio/video | `recordingUrl`, type, format, duration, size |
| `ResponseDeletion` | audit/backup of deleted responses | `responsesBackup` JSON |
| `SurveyRevision` | version history | `snapshot` JSON |
| `SurveyInsightEvent` | funnel analytics | `sessionId`, `eventType`, `questionId`, `pageIndex` |
| `CustomDomain`, `DomainRoute` | branded domains | host unique, verification token, slug routes |
| `PasswordResetToken` | reset flow | token unique, expiry |

Row counts (local, aggregate only): User 6, Survey 9, SurveyResponse 13, SurveyRevision 54, SurveyInsightEvent 205, all others 0. [V-cmd]

Migrations in repo: `20260326120000_mysql_init`, `20260327120000_user_two_factor` (an archive folder `migrations_postgres_archive` exists). Both applied locally. [V-cmd]

##### 5. Data-shape notes

- `Survey.questions` item (example fields): `id, type, blockType, inputType, text, description, isRequired, options[{id,text,media?}], logic{enabled,match,conditions[],actions[]}, minLength/maxLength/minValue/maxValue (working tree only), matrixColumns, scale…, embedUrl, mediaUrl, fieldKey…`. The server does not interpret these fields. [V-code]
- Answer value shapes: string, string[], `{kind:'ranking',orderedOptionIds}`, `{kind:'matrix',selections}`, `{kind:'fileUpload',files[{name,type,size,dataUrl}]}`, signature/payment/verification objects. [V-code] `src/types/survey.ts`
- Hidden-field values (working tree) are stored in `SurveyResponse.metadata.hiddenFields`. In HEAD nothing writes them.

##### 6. Security-relevant observations (read-only review)

- Unauthenticated calls to protected routes return 401 `{"message":"No token provided"}` on both production and local. [V-cmd]
- `public-write` limiter is in-memory and per IP; with several app instances it would not be shared. [A]
- Server-side answer validation is absent; required/format rules exist only in the browser. [V-code]
- Uploaded respondent files are base64 inside JSON (10 MB request cap). [V-code]

##### 7. What was **not** inspected
Production database, production environment variables, Railway logs, admin-only UI (no admin session was used), and any endpoint that writes data.


## 3. Original Phase 0 findings

Phase 0 was the read-only discovery of the existing system (feature inventory in section 9, architecture in section 2). The original documents are preserved below.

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
36 insertable blocks: short/long text, number, email, phone, link, multiple choice, dropdown, checkboxes, multi-select, date, time, rating, linear scale, ranking, matrix, file upload, signature, hidden field, calculated field, payment, reCAPTCHA, title, H1–H3, text, label, divider, page break, image, video, audio, embed, welcome, thank-you. Not present: NPS, picture-choice authoring, randomization, termination. (Table: [SURVEY_BUILDER_FEATURE_INVENTORY](#src-docs-feature-discovery-phase-0-survey-builder-feature-inventory).)

##### 7. Which are fully functional?
Verified in a browser (locally; production unverified but running the same frontend code): short/long text, single choice, checkboxes, dropdown, multi-select, number, linear scale, rating, matrix, ranking, file upload (attach), welcome/thank-you, text blocks, H1, page breaks, Required, show/hide logic with AND/OR, progress bar, Next/Previous, publishing, response submission, Answers summary/submissions, appearance settings, email-and-password login with admin approval. (26 PASS rows in the inventory.)

##### 8. Which are missing or partial?
- **UI only (configurable but never executed):** hidden-field and calculated-field blocks/cards, jump/skip logic, require-answer / calculate / disable-completion actions, automation rules, auto-jump toggle.
- **Partial:** email/phone/URL (no format validation at HEAD), image-selection (no authoring UI for option images), image/video blocks (editor upload makes temporary `blob:` URLs — source-level finding), audio block (editor writes `embedUrl`, renderer reads `mediaUrl` — source-level finding), embed, headings H2/H3, local draft toggle, version history, share/embed.
- **Not implemented:** NPS block, randomization, termination logic, in-editor preview, autosave (disabled), payment, reCAPTCHA, Google sign-in.
- **Not verified:** date, time, signature, label, divider, CSV export, response deletion, access controls (password/close/max/duplicate), notifications, recordings, teams, custom domains, 2FA, password reset, admin panel, partial submissions.

##### 9. How does survey creation work internally?
New survey → `POST /api/surveys` → row in `Survey` (questions = empty JSON array, immediately persisted). The editor keeps the whole survey in React state (`useSurveyState`) and sends the **entire document** with `PUT /api/surveys/:id` when **Save** is pressed (revision snapshot written). Questions are items in one `questions` JSON column — there are no per-question endpoints or tables. Publishing toggles `isPublished` and creates a random `publicCode`. Respondents open `/p/:code`, a draft `SurveyResponse` + session is created, they answer client-side (visibility from `question-visibility.ts`), and `POST /api/surveys/respond` stores `answers` JSON. Details: [CODEBASE_ARCHITECTURE](#src-docs-feature-discovery-phase-0-codebase-architecture), [API_AND_DATABASE_FLOW](#src-docs-feature-discovery-phase-0-api-and-database-flow).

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

<a id="src-docs-feature-discovery-phase-0-phase-0-master-discovery"></a>

### 3.2 — Phase 0 master discovery

*Preserved source: former `docs/FEATURE_DISCOVERY_PHASE_0/PHASE_0_MASTER_DISCOVERY.md`.*

#### Phase 0 — Master Discovery: Open Survey Builder

Date: 2026-12-21 · Scope: discovery only (no implementation) · Repository: `/Users/riya_singh/Desktop/Rgot/Open-Survey-Builder`

This file is the entry point. Detailed material lives in the sibling documents:

| Document | Contents |
|---|---|
| [PHASE_0_SUMMARY](#src-docs-feature-discovery-phase-0-phase-0-summary) | Answers to the 11 required questions and the Phase 1 recommendation |
| [CODEBASE_ARCHITECTURE](#src-docs-feature-discovery-phase-0-codebase-architecture) | Stack, folders, routing, auth, survey/question model, upload, DB, tests, deploy config |
| [LOCAL_VS_PRODUCTION_AUDIT](#src-docs-feature-discovery-phase-0-local-vs-production-audit) | Git state, build-parity proof, API configuration, differences |
| [SURVEY_BUILDER_FEATURE_INVENTORY](#src-docs-feature-discovery-phase-0-survey-builder-feature-inventory) | 66-row feature table with status and evidence level |
| [API_AND_DATABASE_FLOW](#src-docs-feature-discovery-phase-0-api-and-database-flow) | Endpoint inventory, UI → API → controller → DB maps, schema |
| [BROWSER_EXPLORATION_REPORT](#src-docs-feature-discovery-phase-0-browser-exploration-report) | What was clicked, what was not, screenshots |
| `PHASE_0_VISUAL_GUIDE.html` | Standalone visual version of the above |
| `screenshots/` | 17 PNG files |

##### 1. Executive summary

- One codebase: React 18 + Vite SPA (Vercel) and Express 5 + Prisma + MySQL API (Railway). Production's frontend equals commit `72b8fd0` (verified by comparing hashed assets). `localhost:8080` runs the same repo **plus 9 uncommitted modified files**.
- The builder stores a whole survey as one JSON document and saves it only when the user presses **Save**. Respondent logic executes only show/hide rules.
- 26 of the 66 inventoried features were verified as working in a browser (local); 12 are partial, 5 are UI-only, 9 not implemented, 14 not verified.
- Production's authenticated UI and backend internals were **not** inspected (no credentials supplied; no dashboard access).

##### 2. Method

1. Identified processes and working directories behind ports 8080 and 3011 (`lsof`, `curl`).
2. Read git state (`status`, `diff --stat`, `log`, `remote`, `ls-remote`).
3. Read source for routing, auth, survey editor, renderer, controllers, Prisma schema, deploy files; searched for callers (`rg`) to tell wired features from dead ones.
4. Built HEAD from `git archive` in a temporary folder and compared hashed assets and SHA-256 of production chunks.
5. Probed ten unauthenticated API endpoints on production and on local and compared.
6. Read-only SQL on the **local** database (`SET SESSION TRANSACTION READ ONLY`, counts and schema only).
7. Browser walkthrough of the local app using the existing local demo survey; production limited to public pages.

##### 3. Safety compliance

| Rule | Status |
|---|---|
| Modify application source | **Not done** in Phase 0. (The 9 modified files pre-date Phase 0.) Only the new folder `docs/FEATURE_DISCOVERY_PHASE_0/` was created. |
| Create / publish / delete / overwrite surveys | Not done |
| Submit responses | Not done in Phase 0 |
| Modify users, DB schema, production env vars, infrastructure | Not done |
| Deploy | Not done |
| Replace existing documentation | Not done at the time; all documentation has since been consolidated into this file (Appendix C) |
| Credentials | None printed, stored or committed. Secrets in `.env` files were never displayed (variable names only). The throw-away local account is not recorded. |
| Production writes | None |

##### 4. Top findings

1. **Production ≠ local.** Fixes from the last task (validation, hidden-field handling, numeric logic) are uncommitted, so production does not have them.
2. **Features that look available but are not executed:** hidden/calculated fields, jump/skip logic, `require_answer`, `calculate`, `disable_completion`, automation rules.
3. **Source-level defects that need browser confirmation:** image/video block upload creates `blob:` URLs (`useQuestionMedia.ts:9`); audio block editor writes `embedUrl` while renderer reads `mediaUrl`.
4. **No preview, autosave disabled**, "New survey" writes to the DB immediately.
5. **No server-side answer validation**; question JSON is trusted.
6. **Production backend version unknown**; response parity is the only evidence.
7. Previous test run: 2 frontend test failures (`question-inline-editor`, `responses-layout`).

##### 5. Verified facts vs assumptions (global)

| Verified | Assumed / unknown |
|---|---|
| Project path, ports, git HEAD = origin/main, 9-file diff | Railway commit, Railway/Vercel env values |
| Production frontend ≡ HEAD build | Production DB content and migration state |
| Proxy local/prod, API probe parity | Whether Railway auto-deploys on push |
| Local DB schema, counts | Admin UI behaviour (admin account not used) |
| Local browser behaviour of 26 features | Production authenticated behaviour (identical frontend code is expected, backend-dependent behaviour unverified) |

##### 6. Blockers

- No credentials for production were available through a secure channel in this phase → authenticated production walkthrough not done. To continue read-only, log in yourself in the browser tab (or provide credentials via a secure channel) and ask for a read-only production pass.
- The admin account was not used because nothing in Phase 0 required administrative access.

##### 7. Temporary artefacts

Build and probe files were created under `/tmp` (not in the repo) and removed at the end of the phase.

<a id="src-docs-feature-discovery-phase-0-browser-exploration-report"></a>

### 3.3 — Browser exploration report

*Preserved source: former `docs/FEATURE_DISCOVERY_PHASE_0/BROWSER_EXPLORATION_REPORT.md`.*

#### Browser Exploration Report

##### Scope and honesty statement

| Environment | Authenticated? | What was done |
|---|---|---|
| **Local** `http://localhost:8080` | Yes — a **throw-away local account** that was created in the local database during the previous task (not one of the two accounts named in the Phase 0 request; its password is not recorded anywhere in the docs) | Read-only walk-through of the dashboard, editor menus, block options, logic panel, settings, share panel, answers view. An already-existing local demo survey (from the previous task) was used. |
| **Production** `https://open-survey-builder.vercel.app/` | **No** | Landing page and the login redirect only. |

**Why production was not explored in depth:** the Phase 0 message says to "use the credentials supplied by the user through the appropriate secure login interface", but no credentials were supplied in the conversation and the production tab had no stored session. Nothing was guessed, reused from other environments, or typed into forms. The admin account was not used (no admin-only access was necessary). Everything below about production's authenticated UI is therefore **NOT VERIFIED**; production behaviour is inferred from the byte-identical frontend build (see [LOCAL_VS_PRODUCTION_AUDIT](#src-docs-feature-discovery-phase-0-local-vs-production-audit)).

**Safety:** in Phase 0 no survey was created, published, deleted, saved, or answered; no response was submitted; no setting was changed. Menus and panels were opened and closed; a page reload was used to dismiss a stuck popover. Screenshots 14–18 were captured in the previous task (local demo survey, working-tree code); they are re-used here and labelled as such. No password or token appears in any screenshot; the sidebar shows only the truncated email of the throw-away local demo account.

##### Walkthrough checklist

| # | Step requested | Local | Production | Notes |
|---|---|---|---|---|
| 1 | Login | PASS (local account) | login page loads, **sign-in NOT performed** | Production redirects `/dashboard` → `/login` with the toast "Authentication Required". |
| 2 | Dashboard | PASS | NOT VERIFIED | Sidebar: search, **New survey**, Workspace, Projects; the main pane lists surveys. |
| 3 | Create-survey screen | Observed the **New survey** button only — **not clicked** (it would create a record) | NOT VERIFIED | Source shows it POSTs immediately. |
| 4 | Editor | PASS (existing demo survey) | NOT VERIFIED | Tabs: Edit · Settings · Answers · Recordings. |
| 5 | Add question | Insert-block menu opened and scrolled (screenshots 05, 06); no block inserted | NOT VERIFIED | |
| 6 | Change question type | "Turn into" submenu opened (Text / Contact / Numeric / Date & Time groups) — not applied | NOT VERIFIED | Options are limited to compatible families. |
| 7 | Edit answer options | Dropdown options visible with A/B labels, delete buttons, "Add option", **Bulk insert options** menu entry | NOT VERIFIED | Bulk dialog exercised in the previous task. |
| 8 | Question settings | Block options popover: Required toggle, Delete, Duplicate, Hide block, Conditional logic, Bulk insert options, Turn into | NOT VERIFIED | |
| 9 | Survey logic | Conditional-logic panel viewed (WHEN conditions with AND/OR, THEN actions) | NOT VERIFIED | Screenshot 09 is from the previous task. |
| 10 | Preview | **No Preview exists** in the editor (no button; `PreviewTab` unused). Respondent view was only seen through the published public link in the previous task | – | |
| 11 | Save | Header **Save** button visible with "Saved N minutes ago"; **not clicked** | NOT VERIFIED | Manual save (autosave disabled). |
| 12 | Publish | Share popover: **Public Status** switch (on), Team Sharing, Public Link; not toggled | NOT VERIFIED | |
| 13 | View responses | Answers tab (Summary / Submissions) — previous task screenshot | NOT VERIFIED | |

##### UI observations

- **Dashboard / Editor chrome:** left sidebar with survey search, New survey, folders ("Workspace") and "Projects (n)"; top bar with breadcrumb, save status, Save, Share and avatar. Editor is a Notion/Typeform-style vertical list of blocks with hover handles (⋯ options, + insert, ⠿ drag).
- **Insert menu** ("Insert block — type to search or use arrow keys", with a search box and a `/` shortcut hint): group headings seen in the screenshots are **Input** (Short answer, Long answer, Number, Email, Phone number, Link, …) and **Advanced** (File upload, Signature, Hidden field, …), with Linear scale / Ranking / Matrix in a group between them. The full list of 36 blocks comes from `src/features/survey-editor/lib/editor-blocks.ts` (source, not all seen on screen). Payment and reCAPTCHA are flagged unavailable by the capabilities endpoint.
- **Settings tab** opens on a "Form theme" card (colours, typography, layout width, progress behaviour) with a bottom bar "All changes saved / Save settings". Further down (screenshot 11) are the **Hidden fields** card ("Add hidden fields to capture values from the public form URL without showing them to respondents") and the **Computed fields** card; the Automation-rules card is below them (source: `SettingsWorkspace.tsx`, `AutomationRulesCard.tsx`). The editor also shows Hidden-field and Calculated-field blocks inline (dashed cards, `Key: source`, `balance_score`).
- **Questions are numbered** by display order (fix from a previous task).

##### Issues observed

1. HEAD/production only (inferred from identical build, observed in `p0-local-18…` which was captured **before** the previous task's fix): system blocks (hidden/calculated fields) appear to respondents as error text.
2. The conditional-logic panel does not let a question use itself as the condition or the target (by design in `QuestionConditionalLogic.tsx`).
3. A popover/menu occasionally stays open after Escape (Block options → Turn into); a reload cleared it.
4. Production: first navigation to `/dashboard` timed out once (ERR_TIMED_OUT) and succeeded on retry — transient, cause unknown.
5. No in-editor preview — authors must publish a survey to see the respondent view.

##### Screenshots

All under `docs/FEATURE_DISCOVERY_PHASE_0/screenshots/`.

| File | Environment | Shows | Captured |
|---|---|---|---|
| `p0-prod-01-landing.png` | production | public landing page | Phase 0 |
| `p0-prod-02-login-redirect.png` | production | login page after redirect, "Authentication Required" | Phase 0 |
| `p0-local-02-dashboard.png` | local | dashboard | Phase 0 |
| `p0-local-03-editor-top.png` | local | editor, top of the demo survey | Phase 0 |
| `p0-local-05-insert-block-menu.png` | local | insert-block menu | Phase 0 |
| `p0-local-06-insert-menu-advanced.png` | local | advanced controls part of the insert menu | Phase 0 |
| `p0-local-08-block-options-turn-into.png` | local | Block options + Turn into submenu | Phase 0 |
| `p0-local-09-conditional-logic-panel.png` | local | conditional-logic panel | previous task (working tree) |
| `p0-local-10-settings-tab.png` | local | Settings tab | Phase 0 |
| `p0-local-11-settings-hidden-computed-automation.png` | local | Hidden fields / Computed fields / Automation cards | Phase 0 |
| `p0-local-12-share-publish-panel.png` | local | Share panel with Public Status, public link | Phase 0 |
| `p0-local-13-answers-tab.png` | local | Answers tab | previous task |
| `p0-local-14-respondent-welcome.png` | local | respondent welcome screen | previous task |
| `p0-local-15-respondent-matrix.png` | local | matrix question | previous task |
| `p0-local-16-respondent-ranking.png` | local | ranking question | previous task |
| `p0-local-17-respondent-image-options.png` | local | choices with images | previous task |
| `p0-local-18-respondent-system-block-text-HEAD-behaviour.png` | local | respondent page showing the "cannot be answered" text for system blocks (HEAD behaviour, captured before the fix) | previous task |

Screenshot numbers 01, 04 and 07 are intentionally absent from the folder (they were not copied in; numbering follows capture order).

<a id="src-docs-feature-discovery-phase-0-local-vs-production-audit"></a>

### 3.4 — Local vs production audit

*Preserved source: former `docs/FEATURE_DISCOVERY_PHASE_0/LOCAL_VS_PRODUCTION_AUDIT.md`.*

#### Local vs Production Audit

Date: 2026-12-21. Evidence tags: **[V]** verified by a command or browser observation in this phase · **[A]** assumption / not verifiable from here.

##### 1. Project identity

| Check | Result | Evidence |
|-------|--------|----------|
| Project directory | `/Users/riya_singh/Desktop/Rgot/Open-Survey-Builder` | [V] `pwd` |
| Process serving `localhost:8080` | Vite (`node_modules/.bin/vite`), PID cwd = project root, listening on `*:8080` | [V] `lsof -p … -d cwd` |
| Process serving `localhost:3011` | API (`tsx watch`), PID cwd = `…/Open-Survey-Builder/server` | [V] `lsof` |
| Is `localhost:8080` this same project? | **Yes** — served HTML contains `/src/main.tsx` from this repo and `/api` proxies to `127.0.0.1:3011` (`vite.config.ts`) | [V] `curl localhost:8080`, `vite.config.ts` |
| Local API health | `GET :3011/health` → `{"status":"ok"}`; `GET :8080/api/system/capabilities` → 200 | [V] |

##### 2. Git state

| Item | Value | Evidence |
|------|-------|----------|
| Branch | `main` | [V] `git branch --show-current` |
| HEAD | `72b8fd07deb0252ad5219a92afb2417236bfce50` — "Add Key Oils complete survey specification." (2026-12-21 10:48 +05:30) | [V] |
| Remote | `origin` = `git@github.com:RiyaSingh-2310/Open-Survey-Builder.git` | [V] `git remote -v` |
| Remote HEAD | `72b8fd07…` — **identical to local HEAD** | [V] `git ls-remote origin HEAD` |
| Recent commits | `72b8fd0` Key Oils spec · `753f5a9` AND/OR logic fix · `e90f32e` progress bar component · `047edd7` serial numbers + bulk insert · `ef88759` settings layout · `22fe515` TOTP 2FA … (795 commits total) | [V] `git log` |
| **Uncommitted changes** | **9 modified source files (254 insertions / 11 deletions)** + untracked: 2 test files, `scripts/demo/`, 4 `docs/DEMO_*.md`, `docs/demo-screenshots/`, and this folder | [V] `git status`, `git diff --stat` |

Modified source files (made in the previous task, **not made in Phase 0**): `QuestionConditionalLogic.tsx`, `QuestionSettingsPopover.tsx`, `QuestionRenderer.tsx`, `hidden-fields.ts`, `question-visibility.ts`, `PublicSurvey.tsx`, `answer-values.ts`, `question-normalization.ts`, `types/survey.ts`. They add numeric logic operators, min/max length & value validation, email/phone/URL format checks, hiding of hidden/calculated blocks from respondents, hidden-field capture on submit, and jump-to-invalid-page on Submit.

**Consequence:** `localhost:8080` (Vite HMR) runs **HEAD + these uncommitted changes**. Production runs committed code only.

##### 3. Do local and production run the same frontend build?

Method: export `HEAD` with `git archive`, build it in `/tmp` (`VITE_API_URL=/api vite build`), then compare file names (Vite content-hashes names) and SHA-256 of downloaded production assets.

| Asset | HEAD build | Production | Match |
|-------|-----------|-----------|-------|
| `index-C6m6JZm-.js` (entry) | built | referenced by `https://open-survey-builder.vercel.app/` | yes [V] |
| `vendor-react-Dg2K8TWS.js`, `vendor-query-Bx25YBgs.js`, `index-DItVVkPx.css` | built | referenced | yes [V] |
| `PublicSurvey-BhnBmKEc.js` | built | downloaded (HTTP 200) | **byte-identical** (SHA-256) [V] |
| `Editor-Bqcz5Iid.js` | built | downloaded (HTTP 200) | **byte-identical** (SHA-256) [V] |

**Conclusion [V]:** the production frontend is the build of commit `72b8fd0` (HEAD, also on GitHub `origin/main`). The repo's own `dist/` folder contains the same hashed asset names (`index-C6m6JZm-.js`, `Editor-Bqcz5Iid.js`, `PublicSurvey-BhnBmKEc.js`), i.e. it was also built from HEAD-equivalent code.

Local development differs from production by the uncommitted diff in §2. [V] (`git diff`)

##### 4. Backend: what can and cannot be proven

| Check | Result |
|-------|--------|
| Production API health | `https://api-production-ea2740da.up.railway.app/health` and `/api/health` → `{"status":"ok"}` [V] |
| Same via Vercel rewrite | `https://open-survey-builder.vercel.app/api/system/capabilities` returns the **same JSON** as the Railway URL [V] — the Vercel → Railway proxy works |
| Behaviour parity (unauthenticated GETs) | 10 probes (`/api/health`, `/api/system/capabilities`, `/api/surveys`, `/api/surveys/public/doesnotexist`, `/api/auth/profile`, `/api/auth/admin/pending`, `/api/surveys/folders`, `/api/teams`, `/api/custom-domains/resolve`, an unknown route) returned **identical status codes and bodies** on production and on `localhost:8080` [V] |
| Deployed backend commit | **Not verifiable** — Railway dashboard/logs were not accessible and no version endpoint exists. Parity of responses is consistent with the same code but is **not proof** [A] |
| Production DB schema / migrations | Not accessed (no access, and Phase 0 forbids touching production data) [A] — the Docker `CMD` runs `prisma migrate deploy` on every start, so the schema should equal the two migrations in the repo [A] |

##### 5. API configuration

| | Local | Production |
|---|---|---|
| Browser → API base | `getApiBaseUrl()` → `VITE_API_URL` or `/api` (none set in `.env`) → `http://localhost:8080/api` | always `/api` (`import.meta.env.PROD`) → `https://open-survey-builder.vercel.app/api` |
| Proxy | Vite proxy → `http://127.0.0.1:3011` | Vercel rewrite → `https://api-production-ea2740da.up.railway.app/api/:path*` |
| Database | local MySQL 8.0.46, database `open_survey`, host forced to `127.0.0.1` when starting the API (the `localhost` host triggers a Prisma pool error) | Railway-attached database [A] (not inspected) |
| Uploads | local `uploads/` folder via `UPLOADS_DIR` | `/data/uploads` Railway volume [A] |
| CORS | local origins + env list | `https://open-survey-builder.vercel.app` always allowed (`config.ts`) |

Local DB snapshot (read-only queries, counts only): 6 users (1 admin, 3 approved users, 1 pending, 1 rejected), 9 surveys, 13 responses, 54 revisions, 205 insight events; migrations `20260326120000_mysql_init` and `20260327120000_user_two_factor` both applied. [V]

##### 6. Deployment configuration (files)

- `vercel.json`: framework vite, `npm run build`, output `dist`, three API rewrites + SPA fallback, immutable cache for `/assets/*`. `.vercel/project.json` links the folder to project `open-survey-builder`. [V]
- `server/railway.toml` + `server/Dockerfile` (migrate on start, uploads under `/data/uploads`). [V]
- Production environment variable values were not inspected. [A]

##### 7. Differences that matter

| Area | Local (`:8080`) | Production | Impact |
|------|-----------------|------------|--------|
| Validation (min/max, email/phone/URL) | enforced | **not** enforced | demo forms behave differently |
| Numeric logic operators | available | **missing** | rules using them would not load/evaluate |
| Hidden/calculated blocks | hidden from respondents; hidden values saved | shown to respondents as "This question type cannot be answered in the current build." | visible defect in production |
| Submit with an error on an earlier page | jumps to that page | stays on last page with a vague toast | UX defect in production |
| Data | one throw-away local account and a demo survey | real data | – |

##### 8. Production access in this phase

- The browser tab for production had **no stored session** (token absent) and `/dashboard` redirected to `/login` with "Authentication Required". [V]
- No credentials were supplied in the Phase 0 message, so authenticated production exploration was **not performed**. Everything stated about production is limited to the unauthenticated surface, public assets, and public API probes.

##### 9. Verified facts vs assumptions

**Verified:** project path; ports 8080/3011 belong to this project; git state and remote parity; production frontend ≡ build of HEAD; Vercel→Railway proxy works; unauthenticated API behaviour identical; local DB schema/migrations; local code = HEAD + 9-file diff.

**Assumed / unknown:** Railway deployed commit and its environment; production DB contents/migrations; production environment variable names/values; whether Railway auto-deploys on push.


## 4. Phase 1 implementation and test results

Phase 1 created a documented demo survey and the core respondent experience. Final re-verification of the respondent lifecycle is in sections 8 and 17; the builder-side re-test is BLOCKED (no signed-in session). Preserved documents:

<a id="src-docs-feature-demo-survey-phase-1-phase-1-summary"></a>

### 4.1 — Phase 1 summary and test results

*Preserved source: former `docs/FEATURE_DEMO_SURVEY_PHASE_1/PHASE_1_SUMMARY.md`.*

#### Phase 1 Summary — Complete Controls Demo Survey, Progress-Bar Layout, Editor Persistence & Themed Date/Time Pickers

Date: 2026-12-21 · Scope: existing Open Survey Builder codebase (no second app, no schema change, **nothing committed, pushed or deployed**).

This is the single, consolidated Phase 1 document. It replaces the former `PHASE_1_MASTER_PLAN.md`, [DEMO_SURVEY_SPECIFICATION](#src-docs-demo-survey-specification), `QUESTION_TYPE_COVERAGE.md`, `SURVEY_LOGIC_SPECIFICATION.md`, `UI_IMPROVEMENT_SPECIFICATION.md`, `TEST_CASES_AND_EXPECTED_RESULTS.md` and `IMPLEMENTATION_REPORT.md` (their content is merged below). The visual guide `PHASE_1_VISUAL_GUIDE.html` and the `screenshots/` folder are kept. Phase 0 documentation and screenshots (`docs/FEATURE_DISCOVERY_PHASE_0/`) are untouched.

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

##### 2. Survey URLs (separate surveys — local and production databases are not shared)

| Environment | Respondent (public) URL | Editor URL |
|---|---|---|
| Local | `http://localhost:8080/p/MfoLpX81UXg` | `http://localhost:8080/survey/e95e5c1e-2be2-4b6c-aeed-2d806ee94080` |
| Production | `https://open-survey-builder.vercel.app/p/1RgQho2o36k` | `https://open-survey-builder.vercel.app/survey/ed947cef-9409-4323-94e0-1303a94ae3a8` |

Local API: `http://localhost:3011/api` · Production API: `https://api-production-ea2740da.up.railway.app/api`. Both public endpoints (`GET /surveys/public/<code>`) were re-checked on 2026-12-21: HTTP 200, 42 blocks each. The editor URLs require sign-in.

Both surveys are titled **Open Survey Builder – Complete Controls Demo** with the requested description. 42 blocks (23 numbered requirements plus helper questions, section headings, page breaks and message blocks), 5 pages, 8 blocks carry logic rules.

How they were created: the survey shell (New survey → title → description → Save) was created through the normal UI on both environments. Because hand-adding 42 blocks, 8 logic rules and ~100 options by clicking is impractical, the blocks were then written with `scripts/demo/build-phase1-demo-survey.mjs`, which calls the **same authenticated REST endpoints the editor uses** (`PUT /surveys/:id`, publish endpoint). On local, editor options/validation/logic panels were additionally opened and edited by hand to confirm they round-trip.

##### 3. Master plan and rules followed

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

##### 4. Demo survey specification

**Title:** Open Survey Builder – Complete Controls Demo
**Description:** Explore different question types, answer formats, validation rules, conditional questions and survey navigation through this interactive demonstration.
**Source of truth:** `scripts/demo/build-phase1-demo-survey.mjs`
**Appearance:** `progressBar: { enabled: true, position: 'top' }` · Welcome page "Start survey" · custom thank-you page.

The respondent sees serial numbers 1…N for answerable questions only (headings, notes and page breaks are not numbered), so numbering in the UI is offset from the 23 requested items by the helper questions.

###### Page 1 — Personal information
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

###### Page 2 — Preferences
| Req | Block | Control | Required | Notes |
|---|---|---|---|---|
| 9 | Hobbies | Multiple choice: Reading, Travelling, Photography, Sports, Music, Cooking, Gaming, Technology, Other | No | |
| — | Please specify your other hobby (hidden) | Short answer | Yes when shown | R2 |
| — | Which technology area interests you most? (hidden) | Short answer | No | R3 |
| 10 | Highest education level | Dropdown (themed Radix `Select`) | No | |
| 11 | Preferred technologies | Multi-select | No | |
| 12 | Years of experience | Number | No | min 0, max 50 |
| — | More-than-5-years question (hidden) | Long answer | No | R4 |

###### Page 3 — Ratings and advanced controls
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

###### Page 4 — Files, images and media
| Req | Block | Control |
|---|---|---|
| 18 | Upload your profile document | File upload |
| 19 | Select your preferred workspace | Single choice with option images (inline SVG data URIs) |
| 20 | Media demonstration | Text note + YouTube Embed block + Audio block (`mediaUrl`) |

###### Page 5 — Feedback and consent
| Req | Block | Control | Required |
|---|---|---|---|
| 21 | Describe your professional background | Long answer | No |
| 22 | What improvements would you suggest? | Long answer | No |
| 23 | Do you agree to participate? | Single choice Yes / No | Yes |
| — | Termination message (hidden) | Text block | — (R6) |

###### Content principles
- No fake controls: every block is a real insert-menu type (`Short answer`, `Long answer`, `Number`, `Email`, `Phone`, `Link`, `Date`, `Time`, `Single choice`, `Dropdown`, `Multiple choice`, `Multi-select`, `Rating`, `Linear scale`, `Ranking`, `Matrix`, `File upload`, `Image/Video/Audio/Embed`).
- Hidden-by-default blocks use `isVisible: false` and are revealed by rules stored on a carrier block (§7).
- Test values are fictional (`Jane Doe`, `Demo Respondent`, `@example.com`).

##### 5. Question-type coverage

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

##### 6. Unsupported / limited features (documented, not faked)

- **NPS block**: **NOT SUPPORTED** as a dedicated type (no promoter/passive/detractor scoring). Emulated with a 0–10 linear scale → **PARTIALLY SUPPORTED**.
- **Survey termination / screen-out**: **NOT SUPPORTED** as a true "end survey" action. Emulated by *show message + `disable_completion`* (Submit disabled). Local only.
- **Randomisation**: **NOT SUPPORTED**. **Skip-to-page logic**: **NOT SUPPORTED** (only show/hide block and disable completion execute).
- **Dedicated image-choice block**: **NOT SUPPORTED** (option images used instead).
- Payment / reCAPTCHA appear in the insert menu as UNAVAILABLE; Hidden/Calculated fields exist but were intentionally not used.
- Editor scale preview (`ScalePreview`) shows 0–9 for the 1–10 linear scale: the editor preview uses `scaleStart/scaleEnd` while the respondent view renders from `options`. Respondent view is correct. **Known cosmetic defect, not fixed.**

##### 7. Conditional logic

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

##### 8. Validation results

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

##### 9. Progress-bar / navigation UI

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

##### 10. Themed date, time and date-range pickers (UI consistency)

Goal: replace browser-default date/time/dropdown controls with reusable components built from the existing design system (Radix Popover/Select, `react-day-picker` v8 via the existing `Calendar`, existing colour/border/radius tokens). No new design system, no theme change.

###### 10.1 Components (all new, in `src/components/ui/`)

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

###### 10.2 Where the theme was applied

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

###### 10.3 Bugs found and fixed while building the pickers
1. **Nested `<form>` in `TimePicker`**: React synthetic events bubble through portals to the parent survey `<form>`, so pressing Enter in the typed-time field submitted the survey. Replaced by a `div` + `onKeyDown` Enter handler. Verified: no submit toast.
2. **Popover/Select font mismatch**: portals render at `document.body` (Lato) instead of the survey's Inter. Fixed with `PortalContainerProvider` (verified in browser).
3. **Popover clipped on short viewports** (date-range popover top cut off at 548 px viewport height): added available-height max-height + scroll and `collisionPadding={8}`; re-measured popover now clamps to y = 8…305 inside the viewport.

###### 10.4 Verification (actual results, 2026-12-21, local)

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

##### 11. Defects found

1. **Duplicate DOM ids across questions (production, severe)**: option ids default to `option-N` in every question, and the deployed renderers used only the option id for `id`/`htmlFor`. Clicking a label in the 2nd scale/choice question toggled the first question's control (production: clicking NPS "2" set the technical-skills answer). **Fixed locally** by prefixing question ids.
2. NPS/linear-scale badge numbering showed `index+1` instead of the option value (0–10 displayed as 1–11). **Fixed locally.**
3. `disable_completion` was configurable but never enforced. **Fixed locally.**
4. Production form-insights counters show Starts 0 / Submissions 0 although the Submissions tab lists the stored response (local showed 1/1/1). Root cause **not investigated**.
5. Editor `ScalePreview` model drift (§6). Not fixed.
6. Native date/time inputs and browser-default dropdown broke visual consistency in the respondent view. **Fixed locally** (§10).
7. Pre-existing and unchanged: 2 failing tests (`question-inline-editor`, `responses-layout`) and unrelated `tsc` errors (Payment/Signature/Verification renderers, `question-visibility` `targetId`, `PublicSurvey` `passwordRequired`, `CustomDomainRoutePage`).

##### 12. Desktop vs mobile

| Check | Desktop local | Mobile local (390 px) | Desktop prod | Mobile prod (390 px) |
|---|---|---|---|---|
| Progress under subtitle | PASS | PASS | FAIL | FAIL |
| Previous left / Next-Submit right | PASS | PASS | FAIL | FAIL (Next left) |
| No horizontal overflow | PASS | PASS (`scrollWidth` = 390) | PASS | PASS (390) |
| Themed date / time / range pickers | PASS | PASS | NOT LIVE | NOT LIVE |
| Full submit flow | PASS | NOT TESTED (navigated to final page only) | PASS | NOT TESTED |

Mobile was tested with Chrome DevTools device emulation (390×800, mobile), not on a physical device.

##### 13. Test cases and results

Method: real Chrome-based browser (Cursor IDE browser), real local backend/MySQL and real production backend. Helper JS used only to type/click inside the page; stored data was verified directly against the REST API. Test data is fictional. No credentials appear in this file.

###### A. Controlled functional tests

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

###### B. UI layout tests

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

###### C. Editor tests (local)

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

###### D. Automated tests
`npx vitest run` (2026-12-21) → **181 passed, 2 failed** (both failures pre-existing and unrelated: `question-inline-editor.test.tsx`, `responses-layout.test.tsx`). New in Phase 1: `tests/phase1-demo-logic.test.ts` (3 tests: numeric show rule, completion disabling, disabled rule ignored) and `tests/date-time-pickers.test.tsx` (12 tests). `tsc --noEmit`: no errors in any file touched by Phase 1; existing project-wide errors unchanged.

###### E. Expected results after production deployment
All L-checks → PASS; scenarios 3–6, R4, AND, OR, R5, consent=No blocking → PASS; L8 → PASS; L9 → PASS. Re-run section A against the production URL.

##### 14. API verification (real APIs, no mocks)

- **Local survey** fetched from the API after UI refresh: 42 blocks, 8 blocks with rules, published, public code `MfoLpX81UXg`; `GET /surveys/public/MfoLpX81UXg` → 200, 42 blocks, includes `date` and `time` blocks.
- **Local responses** (`GET /surveys/:id/responses`, authenticated, called from the signed-in browser session): **2** responses, both `status: submitted`. First: 21 answers (date `1995-06-15`, time `14:30`, ranking/matrix/fileUpload stored as structured objects, hidden follow-ups left optional absent). Second (submitted 2026-12-21T06:56:47Z through the new pickers): 22 answers, **date `1990-06-20`, time `09:45`** — same storage format as before.
- **Production survey** fetched from the API: 42 blocks, published, public code `1RgQho2o36k`; `GET /surveys/public/1RgQho2o36k` → 200. Response `status: submitted`, 13 answers, `submittedAt 2026-12-21T06:25:28Z`; answers match what was typed (name, email, phone, URL, age option, hobbies, number, ranking, rating options, address, other-text, consent).
- The local public code returns 404 on the production API and vice versa — confirming the databases are separate.
- Response dashboards: local Summary 1/1/1/100 % (before the second response); production Submissions tab 1 of 1 (Summary counters stale — defect 4).
- Test data uses obviously fake values (`@example.com`). No invitations/notifications sent. No credentials in any file, screenshot or log.

##### 15. Editor save behaviour

- Save is manual (`autoSaveEnabled: false`) and persists the whole survey: `useSurveyState.handleSave` → `buildPersistablePayload` (title, description, pages, every block with order, options, validation, logic, appearance) → single update call. **PASS**: after browser refresh the local editor re-opened with title, blocks, validation popover values and the R4 logic rule intact; production editor re-opened the seeded survey.
- The Save button is disabled when the fingerprint equals the last saved state.
- Unsaved-changes warning already exists (`beforeunload` in `useSmartAutoSave.ts`, in-app navigation confirm in `Editor.tsx`). Verified by code inspection only → **NOT TESTED in browser**. No change made.
- No database schema change.

##### 16. Implementation report

Nothing was committed, pushed or deployed. All changes are working-tree edits layered on the pre-existing uncommitted work (preserved).

###### Files changed / added in Phase 1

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

###### Seed script
```
API_BASE=<api>/api SB_EMAIL=… SB_PASSWORD=… [SURVEY_ID=<id>] node scripts/demo/build-phase1-demo-survey.mjs [--publish]
```
- Without `SURVEY_ID` it creates a new survey and aborts if one with the same title already exists.
- With `SURVEY_ID` it updates only that survey (used after creating the empty survey through the UI).
- Credentials come only from the environment, never printed or stored.
- Question UUIDs are regenerated each run; **re-running orphans existing responses of that survey** — do not re-run on surveys holding responses you want to keep. Known improvement: deterministic ids.

###### Operational notes
- Production now contains: one new survey ("Open Survey Builder – Complete Controls Demo"), one submitted test response (`@example.com` data), and two respondent sessions/views from testing. No other records were modified or deleted. Pre-existing production surveys (Prod Connectivity Check, Demo Survey, Untitled Survey) untouched.
- Local database: the demo survey now has 2 submitted test responses.
- Temporary helper server and credential temp file used for testing were removed.

##### 17. Deployment status and checklist

**Status: nothing deployed. Production runs the old build (commit `72b8fd0`); none of the local UI/logic changes (progress bar placement, navigation layout, validation, completion blocking, numeric logic, themed pickers, date-range filter) are live there.** Production claims in this document describe only what was observed on the old build.

Checklist (do not run without explicit approval):
1. Review and commit the modified source files + new files (`src/components/ui/{date-picker,time-picker,date-range-picker,picker-shared,portal-container}.tsx`, `src/lib/date-time.ts`, tests) together with the earlier uncommitted work the working tree already contained.
2. `npx vitest run` — expect only the 2 pre-existing failures.
3. Build and deploy the frontend (Vercel). Backend/API unchanged; no migration; storage formats unchanged.
4. Re-run the production scenarios in §13 A–B (+ L9). The production demo survey already contains all rules; it needs no edit.

##### 18. Limitations / remaining blockers

1. Production needs a frontend deployment (and the working-tree changes committed) before any new behaviour exists there. **Needs your explicit approval.**
2. Real survey termination, NPS block, image-choice block, skip-to-page logic: product work, not Phase 1.
3. File-upload binary storage and audio playback not verified.
4. Production insights-counter discrepancy not investigated.
5. Mobile verification used DevTools emulation only; the full submit flow was run on desktop only.
6. Unsaved-changes warning not exercised in a browser.
7. Production date/time inputs remain native until deployment.

##### 19. Screenshots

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

<a id="src-docs-demo-survey-specification"></a>

### 4.2 — Demo survey specification

*Preserved source: former `docs/DEMO_SURVEY_SPECIFICATION.md`.*

#### Survey Builder – Complete Controls Demonstration (specification)

**Title:** Survey Builder – Complete Controls Demonstration
**Description:** This demonstration survey showcases the available question types, input controls, validation settings, survey navigation, conditional logic, and advanced features supported by our Survey Builder.
**Created by:** `scripts/demo/build-demo-survey.mjs` through the real authenticated API (`POST /api/surveys`, `PUT /api/surveys/:id`). It always creates a new survey and refuses to run if a survey with the same title already exists.
**Welcome screen:** "See every question type, validation rule and logic feature in one survey." Button "Start survey".
**Thank-you screen:** "Thank you for completing our demonstration survey!" / "Your response has been submitted successfully. We appreciate your time and feedback."
**Layout:** five pages (page-break blocks), progress bar at the bottom, two hidden system blocks at the top.

Numbers below are the numbers a respondent sees when no conditional block is shown.

##### Section A – Personal information (page 1)
| # | Question | Control | Required | Validation |
|---|----------|---------|----------|-----------|
| 1 | Full Name | Short text | Yes | min 2, max 100 characters |
| 2 | Email Address | Email | Yes | email format |
| 3 | Phone Number | Phone | No | 7–15 digits, optional `+` |
| 4 | Residential Address | Long text | No | max 500 characters |
| 5 | Date of Birth | Date | No | – |
| 6 | Preferred Contact Time | Time | No | – |
| 7 | Personal or Professional Website | URL | No | `http://` / `https://` |

##### Section B – Personal preferences (page 2)
| # | Question | Control | Options |
|---|----------|---------|---------|
| 8 | What is your age range? (required) | Single choice (radio) | Below 18, 18–24, 25–34, 35–44, 45–54, 55 and above |
| 9 | Which hobbies are you interested in? | Checkboxes | Reading, Travelling, Photography, Sports, Music, Cooking, Gaming, Technology, Art and Design, Other |
| 10 | What is your highest education level? | Dropdown | High School, Diploma, Bachelor’s Degree, Master’s Degree, Doctorate, Other |
| 11 | Which programming languages or technologies do you know? | Multi-select | JavaScript, TypeScript, React, Angular, Vue, Python, Java, PHP, Other |
| (conditional) | Eligibility message · Please specify your hobby · Which technology interests you most? | Text block · Short text · Checkboxes | Appear by Rules 1, 3, 2 |

##### Section C – Numeric and rating controls (page 3)
| # | Question | Control | Settings |
|---|----------|---------|----------|
| 12 | How many years of experience do you have? | Number | min 0, max 50 |
| 13 | How would you rate your technical skills? | Linear scale 1–10 | labels Beginner / Expert |
| 14 | How satisfied are you with your current work-life balance? | Star rating (5) | Very dissatisfied … Very satisfied |
| 15 | How likely are you to recommend our survey platform…? | NPS-style scale 0–10 | Not at all likely / Extremely likely |
| (conditional) | Describe your most advanced technical project · Mentoring question · Improvement question · Contact consent | Long text / choice | Rules 4, AND test, 6, OR test |

##### Section D – Advanced controls (page 4)
| # | Question | Control |
|---|----------|---------|
| 16 | Rate the following areas | Matrix, 5 rows (Ease of use, Design, Performance, Navigation, Reliability) × 5 columns (Very Poor … Excellent) |
| 17 | Rank your preferred work environments | Ranking: Work from Home, Office, Hybrid, Flexible Location |
| 18 | Upload your profile document | File upload (optional, 2 MB per file) |
| 19 | Select your preferred workplace environment | Single choice with an image on each option: Office, Home Office, Co-working Space |
| – | Media demonstration | Text block, YouTube embed block, audio block |

##### Section E – Long answers and feedback (page 5)
| # | Question | Control | Required | Settings |
|---|----------|---------|----------|----------|
| 20 | Describe your professional background | Long text | No | max 1000 characters |
| 21 | What improvements would you suggest for our survey platform? | Long text | No | – |
| 22 | Do you agree to participate in this survey? | Yes / No | **Yes** | – |

##### Section F – Logic rules
Rules are stored on a third question so the editor's logic panel can display them (the panel excludes the question that holds the rule from both the WHEN and THEN lists). Runtime behaviour does not depend on where a rule is stored.

| Rule | WHEN | THEN |
|------|------|------|
| 1 | Age = Below 18 | Show eligibility message |
| 2 | Hobbies include Technology | Show "Which technology interests you most?" |
| 3 | Hobbies include Other | Show "Please specify your hobby" |
| 4 | Years of experience **is greater than** 5 | Show "Describe your most advanced technical project" |
| 5 | Consent = No | Show termination message and hide the two long-answer questions (**emulated** – see limitations) |
| 6 | Recommendation (NPS) is 0–4 | Show improvement question |
| AND test | Years > 5 **AND** skills 8–10 | Show mentoring question |
| OR test | NPS 0–4 **OR** balance Very dissatisfied / Dissatisfied | Show contact-consent question |
| Calc | Work-life rating answered | `calculate` action on `balance_score` (**authorable, not executed at runtime**) |

##### Section G – Thank-you screen
Shown after a successful submission; the response (answers + metadata) is stored in the database.

##### Hidden system blocks
`hiddenField` key `source`, default `demo-survey` (overridden by `?source=…` in the respondent URL) and `calculatedField` `balance_score`. Neither is shown to respondents.

##### Known limitations of the builder (shown honestly in this demo)
- No true "end survey" action – Rule 5 is a message plus hidden questions; Submit remains available.
- `calculate` and `disable_completion` actions are not executed at runtime.
- No question randomization option.
- NPS is a 0–10 linear scale (no dedicated NPS block).
- Validation messages appear on Submit, not on leaving a field.

<a id="src-docs-demo-survey-builder-diagnostic-report"></a>

### 4.3 — Demo survey builder diagnostic report

*Preserved source: former `docs/DEMO_SURVEY_BUILDER_DIAGNOSTIC_REPORT.md`.*

#### Demo Survey Builder – Diagnostic Report

Date: 2026-12-21 · Branch: `main` · Last commit: `72b8fd0` (Key Oils specification)
Scope: why earlier survey-implementation work was not visible, and the current verified state of LOCAL and PRODUCTION.

> Every statement below is marked **Verified** (observed in this session) or **Not verified**. Nothing is claimed fixed unless it was re-tested.

##### 1. Short answer – why the earlier work was not visible

| # | Root cause | Evidence | Status |
|---|-----------|----------|--------|
| 1 | **The Key Oils survey was never created.** The earlier task produced a specification document and two logic fixes, but creating the survey needs an authenticated session. No credentials existed in the conversation and the stored browser token had expired. | [KEY_OILS_COMPLETE_SURVEY_SPECIFICATION](#src-docs-key-oils-complete-survey-specification) exists (commit `72b8fd0`); no survey-creation script/commit existed before this session. Production browser token `exp` was 2026-12-19 (expired). | Verified |
| 2 | **The local API server was not running**, so `http://localhost:8080` (Vite) could not log in or load surveys even though the frontend was healthy. | Port 3011 had no listener at the start of this session. | Verified |
| 3 | **`DATABASE_URL` host `localhost` fails with the Prisma MariaDB adapter** (pool error 45028). With `127.0.0.1` it works. | API failed to talk to MySQL until it was started with the host overridden to `127.0.0.1` (`.env` itself was not edited). | Verified |
| 4 | **The editor only saves on the Save button / API call.** Unsaved edits disappear on reload, which looks like "changes not applied". | Observed during editor tests. | Verified |
| 5 | **It was not a deployment problem.** The production bundle matches a local build of commit `753f5a9`. | Bundle hash comparison done earlier in this task. | Verified |

##### 2. What was done / not done before this session

Done (committed): serial-number and bulk-insert fixes (`047edd7`), AND/OR logic fix (`753f5a9`), Key Oils specification (`72b8fd0`).
Not done: creating any survey from the specification, any live production test, any local end-to-end respondent run.

##### 3. Environment checks

| Check | Result | Status |
|-------|--------|--------|
| Project is the right one on `localhost:8080` | Yes – Vite dev server for this repo, `/api` proxied to local API `:3011` | Verified |
| Git branch / tree | `main`; working tree has uncommitted changes from this session (see §7) | Verified |
| Frontend → API wiring | `src/lib/api` uses `/api`; `vite.config.ts` proxies to `:3011`; `vercel.json` rewrites `/api` to the Railway API | Verified (code) |
| Local login / dashboard / create / save / publish | Work (real API calls, data persisted in local MySQL) | Verified |
| Production site reachable | `https://open-survey-builder.vercel.app/login` loads | Verified |
| Production login / dashboard / survey creation | **Blocked – no valid credentials or session** | Not verified |
| Local vs production parity | Production runs commit `753f5a9`; local has additional uncommitted code (§7). They are **not** identical. | Verified |

##### 4. Defects found while doing the real run (local)

| # | Defect | Severity | Local status |
|---|--------|----------|--------------|
| D1 | Hidden-field and calculated-field blocks were rendered to respondents as the text "This question type cannot be answered in the current build." (screenshot `local-21-BEFORE-FIX-system-blocks-visible.png`). | High (visible to every respondent) | **Fixed locally and re-verified**: blocks no longer render. |
| D2 | Hidden-field values (URL parameter / default) were never sent with a submission; the helper existed but was not called. | Medium | **Fixed locally and re-verified**: a response stored `metadata.hiddenFields = {"source":"demo-survey"}`. |
| D3 | Submitting with an invalid required question on an earlier page left the respondent on the last page with the toast "This field is required." and no navigation or question name. | High (respondent stuck) | **Fixed locally and re-verified**: jumps to the page and the toast names the question. |
| D4 | No field-level validation existed (min/max length, email/phone/URL format, number min/max). | Medium | **Added locally and re-verified** (browser + unit tests). |
| D5 | Logic conditions on numbers had no numeric operators ("greater than" etc.). | Medium | **Added locally and re-verified** (Rule 4 boundary 5/6). |
| D6 | `calculate` and `disable_completion` logic actions can be authored but are **not executed** by the respondent runtime (`automation-rules.ts` has no caller). | Medium | **Not fixed.** Reported as PARTIALLY SUPPORTED. |
| D7 | No real "terminate survey" action. Rule 5 is emulated (message + hidden questions); Submit stays available. | Medium | **Not fixed.** |
| D8 | Public write rate limit: 30 requests / 5 min / IP across session, insights, respond and unlock. Heavy testing from one IP produced "Submission failed – Too many requests" until the window reset. | Low | Not changed (design choice); consider raising or excluding insights. |
| D9 | Insights "Question drop-off" lists raw question IDs for blocks without text. | Low | Not changed. |
| D10 | YouTube embed iframe rendered (736×400) but stayed blank inside the Cursor browser; the audio element loaded fine. | Info | Could not confirm in a regular browser. |

##### 5. Frontend / backend / deployment / configuration

- **Frontend:** healthy. Questions are stored as raw JSON, so new frontend fields (`minLength`, `maxLength`, `minValue`, `maxValue`, numeric operators) need **no backend or schema change**.
- **Backend:** healthy once started with a reachable DB host. Accepts the full demo survey (44 blocks), publishes, issues a `publicCode`, stores responses and metadata.
- **Deployment:** production frontend is current for `753f5a9` but does **not** contain the local fixes below. Nothing was deployed.
- **Configuration:** `DATABASE_URL` should use `127.0.0.1` for local development.

##### 6. What still needs to be fixed / done

1. Provide a valid production login (or a fresh session) so the demo survey can be created and verified on production (§ functional report).
2. Review and approve the local code changes (§7), then deploy (steps in the functional report).
3. Decide whether to implement runtime execution of `calculate` / `disable_completion` / a real terminate action.
4. Consider relaxing the public write rate limit for insights events.

##### 7. Uncommitted local changes (not deployed, not pushed)

`src/features/survey-editor/components/QuestionConditionalLogic.tsx`, `QuestionSettingsPopover.tsx`, `src/features/survey-response/components/QuestionRenderer.tsx`, `lib/hidden-fields.ts`, `lib/question-visibility.ts`, `pages/PublicSurvey.tsx`, `src/lib/answer-values.ts`, `src/lib/question-normalization.ts`, `src/types/survey.ts`, new tests `tests/answer-validation.test.ts`, `tests/hidden-field-blocks.test.ts`, and `scripts/demo/build-demo-survey.mjs`.
Test suite: 166 passed, 2 failed. The 2 failures (`question-inline-editor`, `responses-layout`) are in files this work does not touch and were failing before.

<a id="src-docs-demo-survey-functional-test-report"></a>

### 4.4 — Demo survey functional test report

*Preserved source: former `docs/DEMO_SURVEY_FUNCTIONAL_TEST_REPORT.md`.*

#### Demo Survey – Functional Test Report

Survey: **Survey Builder – Complete Controls Demonstration** (spec: [DEMO_SURVEY_SPECIFICATION](#src-docs-demo-survey-specification))
Tested: 2026-12-21 · Browser: Cursor built-in Chromium (desktop viewport only)

Legend: PASS · FAIL · PARTIALLY SUPPORTED · NOT SUPPORTED · NOT TESTED

##### 1. Environments

| | Local | Production |
|---|---|---|
| Frontend | `http://localhost:8080` (Vite, working-tree code) | `https://open-survey-builder.vercel.app` (commit `753f5a9` bundle) |
| API | `http://localhost:3011/api` → local MySQL `open_survey` | `https://api-production-ea2740da.up.railway.app/api` |
| Account | throwaway local account (not documented) | **none available – no credentials or valid session** |
| Survey id | `f240d669-2304-49e6-80e0-592d8d856396` | not created |
| Public URL | `http://localhost:8080/p/XN7NMn54-sw` | **not created** |
| Editor URL | `http://localhost:8080/survey/f240d669-2304-49e6-80e0-592d8d856396` | not created |

**Production result: BLOCKED.** The only stored production session token expired on 2026-12-19 and no credentials were given in this conversation. Nothing was created, changed, or tested on production, and no code was deployed. The production column below is therefore **NOT TESTED** for every feature, and no statement is made that local and production match (they do not: production lacks the local fixes in §5).

##### 2. Local results

Method: the survey was created through the real API by `scripts/demo/build-demo-survey.mjs` (new survey, then published), opened in the editor, reloaded to confirm persistence, then completed in the browser as a respondent. Controls were driven by script (DOM events / real clicks) and checked by reading the page state, the browser draft, the API response and the database-backed Answers tab.

| Feature | Local | Evidence / note |
|---------|-------|-----------------|
| App opens, login, dashboard | PASS | `local-01`…`local-03` |
| Editor opens survey, titles/options/serial numbers persist after reload | PASS | `local-10`, `local-11` |
| Add a question and edit settings in the editor (real UI) | PASS | `local-05`…`local-09` (question added, Required toggled, state checked after reload) |
| Delete a question in the editor UI | NOT TESTED | menu item exists (`local-07`); not executed to avoid altering the demo survey |
| Short text, Long text | PASS | rendered; Full Name min length enforced; background text submitted |
| Email | PASS | `bad` → "Enter a valid email address." |
| Phone | PASS | `abc` → "Enter a valid phone number (7–15 digits, optional +)." |
| URL | PASS | `nope` → "Enter a valid URL starting with http:// or https://." |
| Min / max length | PASS (min), PARTIALLY TESTED (max) | min 2 verified in browser; max = `maxLength` attribute + unit tests, not typed past in browser |
| Date, Time | NOT TESTED | rendered in Section A, values not entered |
| Number + min/max | PASS (input), unit-tested (limits) | letters rejected in browser; 0–50 limits covered by `tests/answer-validation.test.ts` |
| Single choice (radio) | PASS | age range |
| Checkboxes (multi) | PASS | hobbies |
| Dropdown | PASS | education (native select) |
| Multi-select | PASS | technologies (checkbox list) |
| Linear scale 1–10 | PASS | skills |
| Star rating | PASS | work-life balance |
| NPS | PARTIALLY SUPPORTED | works as 0–10 linear scale; no dedicated NPS block |
| Matrix 5×5 | PASS | `local-24` |
| Ranking | PASS | up/down buttons reorder (`local-25`) |
| File upload | PASS | file attached in respondent UI; stored with response (file content storage not inspected) |
| Image selection | PASS | image on every option (`local-26`) |
| Audio block | PASS | element loaded, duration 1.55 s |
| Video embed | PARTIALLY SUPPORTED | iframe rendered; content blank in this browser, unverified elsewhere |
| Required fields | PASS | empty Full Name / age blocked submit |
| Multi-page navigation + progress bar (bottom) | PASS | "Page 5 of 5 – 100% complete" (`local-28`) |
| Jump to invalid question on earlier page | PASS (after fix D3) | toast names the question and page changes |
| Rule 1 age < 18 message | PASS | shows/hides when age changes (`local-23`) |
| Rule 2 Technology → tech question | PASS | |
| Rule 3 Other → "specify" input | PASS | |
| Rule 4 years > 5 | PASS | 5 hides, 6 shows |
| Rule 5 consent No | PARTIALLY SUPPORTED | message appears and two questions hide, reversible; **respondent can still submit** (`local-28`) |
| Rule 6 NPS < 5 | PASS | 4 shows, 5 hides |
| AND logic | PASS | years > 5 AND skills 8–10 |
| OR logic | PASS | NPS 0–4 OR balance dissatisfied; either alone is enough |
| Logic visible in editor | PASS | `local-32` shows WHEN/THEN for Rule 3 |
| Hidden field | PASS (after fix D1/D2) | not rendered; `metadata.hiddenFields.source = "demo-survey"` stored |
| Calculated field / `calculate` action | PARTIALLY SUPPORTED | block + action can be authored; runtime never executes them |
| `disable_completion` action | NOT SUPPORTED | authorable, no runtime caller |
| True terminate-survey action | NOT SUPPORTED | emulated only |
| Question randomization | NOT SUPPORTED | no option exists |
| Draft resume in the same browser | PASS | answers restored after reload |
| Submission | PASS | thank-you screen shown (`local-30`) |
| Response stored (API/DB) | PASS | `GET /surveys/:id/responses`: 1 response, status `submitted`, 18 answers, metadata incl. hidden field |
| Response visible in dashboard | PASS | Answers → Summary (views 1, starts 1, submissions 1, conversion 100%) and Submissions (1 of 1) (`local-31`) |
| Share / publish | PASS | published via API, public code issued, public URL serves the survey; Share panel opens (not captured) |
| Preview tab in editor | NOT TESTED | the public URL was used instead |
| Mobile viewport | NOT TESTED | |
| CSV export | NOT TESTED | |
| Public write rate limit | NOTE | 30 requests / 5 min / IP; heavy testing hit "Too many requests" once |

Unit tests: 166 passed, 2 failed (both pre-existing and unrelated: `question-inline-editor`, `responses-layout`).

##### 3. Production results

Every row of §2: **NOT TESTED – blocked on credentials.** Only observed: the production login page loads.

##### 4. Screenshots (`docs/demo-screenshots/`)
Editor: `local-01`…`local-13`, `local-31`, `local-32`. Respondent: `local-20`, `-22`…`-30`. `local-21-BEFORE-FIX-…` documents defect D1 before the fix.

##### 5. What production would need (not done – requires your approval)

Production does not contain these local changes: numeric logic operators, min/max length & value validation, email/phone/URL format checks, system blocks hidden from respondents, hidden-field capture, jump-to-invalid-question.

1. Review `git diff` (files listed in the diagnostic report §7) and decide which changes to ship.
2. `npm test` (expect only the 2 known failures) and `npm run build`.
3. Commit on `main` and push; Vercel auto-deploys the frontend. **No Railway/API or database change is needed** (questions are stored as raw JSON).
4. After deploy, confirm the new bundle hash is served, then run `API_BASE=https://api-production-ea2740da.up.railway.app/api SB_EMAIL=… SB_PASSWORD=… node scripts/demo/build-demo-survey.mjs --publish` (credentials via environment only) to create the demo survey, and repeat §2 on production.
5. Without step 3 the demo survey can still be created on production today, but fields using the new validation/numeric rules would not be enforced there.

<a id="src-docs-demo-survey-builder-user-guide"></a>

### 4.5 — Demo survey builder user guide

*Preserved source: former `docs/DEMO_SURVEY_BUILDER_USER_GUIDE.md`.*

#### Survey Builder – User Guide (with the demo survey)

For people who do not write code. Screenshots are in `docs/demo-screenshots/` and were taken on the local test copy of the app. The same screens are used on the live site once it is updated.

The finished example is called **Survey Builder – Complete Controls Demonstration**. Open it to see every control described below.

##### 1. Sign in and find your surveys
1. Open the app and sign in with your email and password (`local-01-login.png`).
2. The **Dashboard** lists your surveys (`local-02-dashboard.png`, `local-03-dashboard.png`). Click one to edit it, or press **New survey** (`local-04-new-survey-menu.png`).
3. Your account must be **approved**; new accounts wait for an administrator.

##### 2. Create a survey
1. Press **New survey**. A blank survey opens in the **Edit** tab.
2. Click the title at the top to rename it. Add a description under the title.
3. The **Welcome page** (shown before question 1) and **Thank-you page** (shown after submitting) are edited in the same tab. Change their title, text and button label.

##### 3. Add a question
1. Press **Add your first block** or **Insert block here** (or type `/`). A menu opens with a search box (`local-05-block-menu.png`).
2. Pick a type. The demo uses:
   - **Input:** short answer, long answer, email, phone, number, date, time, link (URL)
   - **Choice:** multiple choice (one answer), checkboxes (several), dropdown, multi-select
   - **Scales:** linear scale (1–10, 0–10), star rating
   - **Advanced:** matrix, ranking, file upload, image choices
   - **Content:** headings, text, page break, embed (video), audio
3. Type the question text. The new block appears with its number (`local-06-question-added.png`). Numbers are renumbered automatically on the respondent page when conditional questions appear or disappear.

##### 4. Options for choice questions
- Click **Add option** and type the text. Use the bin icon to remove one.
- **Bulk insert options** (block menu) lets you paste one option per line.
- To use pictures, add an image to each option (the demo uses three images for the workplace question).
- For a **matrix**, edit the row labels (statements) and column labels (answers).

##### 5. Required, optional and validation
1. Hover over a block and click the **…** button on its left to open **Block options** (`local-07-block-options.png`).
2. Switch **Required** on to force an answer (`local-08-required-on.png`).
3. Text fields also show **Min characters** and **Max characters**; number fields show **Min value** and **Max value** (`local-12-validation-settings.png`, `local-12b-number-validation.png`). Leave a box empty for "no limit".
4. Email, phone and link blocks automatically check the format.
5. Respondents see these messages when they press **Submit Response**, and the survey jumps to the page with the problem.

The same menu has **Delete**, **Duplicate**, **Hide block**, **Conditional logic**, **Bulk insert options** and **Turn into** (change the question type).

##### 6. Sections and pages
- Add a **Heading** block for each section title (Section A, B, …).
- Add a **Page break** block between sections. Each part between page breaks becomes one page with **Next / Previous** buttons.
- A progress bar is set in the survey appearance settings (the demo shows it at the bottom).

##### 7. Conditional logic (show or hide questions)
1. Block menu → **Conditional logic**.
2. Under **WHEN** choose another question, a condition (for example *is any of*, *is greater than*) and a value. **Add condition** adds more.
3. With two or more conditions choose **All** (AND) or **Any** (OR).
4. Under **THEN** choose **Show block** (or **Hide block**) and pick the target block (`local-32-logic-panel-rule3.png`).
5. A block that is shown by a rule stays hidden until the rule is true.

Important details:
- A rule cannot use its own question as the WHEN or the target, so put the rule on a different question near the ones involved. The demo does this and lists every rule in [DEMO_SURVEY_SPECIFICATION](#src-docs-demo-survey-specification).
- "Is greater than / at least / less than / at most" work on **Number** questions and compare the number typed.
- Logic is not available on hidden-field or content blocks.

###### "End the survey" (termination)
There is no real end-survey action. To imitate it, add a text block with your message, show it when the answer is "No", and hide the remaining questions (demo Rule 5, `local-28-respondent-rule5-consent-no.png`). The respondent can still press Submit, so tell them to close the page.

##### 8. Not available / not working yet
- Calculated values and the **Calculate** and **Disable completion** logic actions can be set up but do nothing for respondents.
- Question randomization.
- A dedicated NPS block (use a 0–10 linear scale).
- Real "terminate survey".

##### 9. Hidden fields
A **Hidden field** block stores a value with the response but is never shown. Give it a **key** (for example `source`) and a default. If the survey link ends with `?source=newsletter`, that value is stored instead. Hidden fields work after the local fixes are deployed.

##### 10. Save, share, publish
1. Press **Save** often – edits are not saved automatically and are lost if you reload.
2. **Share** shows the **public link**. Publishing creates the link; anyone with it can answer.
3. The respondent link looks like `/p/<code>` (demo: `/p/XN7NMn54-sw` on the local copy).

##### 11. What a respondent sees
Welcome page (`local-20-respondent-welcome.png`) → pages with questions (`local-22…`, `local-24…`, `local-25…`, `local-26…`) → **Submit Response** → thank-you page (`local-30-respondent-thank-you.png`). Answers are kept in the browser so a reload does not lose them.

##### 12. See the results
Open the survey → **Answers** tab (`local-31-answers-tab.png`):
- **Summary:** views, starts, submissions, conversion.
- **Submissions:** one row per response with the answers; **Export CSV** downloads them.

##### 13. Tips
- Test with your own public link before sharing it; submit a test answer and check the Answers tab.
- The server accepts about 30 respondent actions per five minutes from one internet address; many test runs from one computer can show "Too many requests" for a few minutes.
- Use only controlled test submissions; never send test links to real customers.

<a id="src-docs-key-oils-complete-survey-specification"></a>

### 4.6 — Key Oils complete survey specification

*Preserved source: former `docs/KEY_OILS_COMPLETE_SURVEY_SPECIFICATION.md`.*

#### Key Oils – Customer Experience & Product Feedback Survey
##### Master Specification (source of truth for the live build)

Status: **Specification v1.0 – written before any editor work.**
Audience: survey owner (Key Oils), builder/QA.
Rule for this document: every control, rule and message below must be implemented in the live Open Survey Builder exactly as written, **or** be recorded in section 14 as unsupported / emulated. No result in this document is a test result; results are reported separately after execution.

> Content assumptions (confirm with Key Oils before publishing broadly): the product categories, channels,
> purchase frequencies and complaint reasons below are illustrative, realistic edible-oil market options.
> They are not taken from any Key Oils internal data. No Key Oils logo or brand colour palette was supplied in
> the repository (`public/` contains only `favicon.ico`, `placeholder.svg`, `robots.txt`), so none is invented
> as "official" – see section 11.

---

##### 1. Company introduction
Key Oils is an edible-oil brand sold to households, food businesses and resellers through online, retail
and distributor channels. This survey collects structured feedback on purchase behaviour, channel
experience, delivery, product quality and loyalty so the team can prioritise product and service improvements.

##### 2. Title and description
- **Title:** Key Oils – Customer Experience & Product Feedback Survey
- **Description (shown on welcome screen):** Tell us how Key Oils products and service are working for you.
  Your answers help us improve quality, availability and delivery.

##### 3. Objectives
1. Measure overall satisfaction and likelihood to recommend among Key Oils purchasers.
2. Identify which channel (online / retail / distributor) has the weakest experience.
3. Quantify delivery problems and their types.
4. Understand what drives purchase decisions (attribute ratings + ranking).
5. Measure awareness and barriers among non-purchasers.
6. Capture optional follow-up contact details with explicit consent.

##### 4. Target respondents
Adults (18+) who buy cooking oil for a household or business, or resell it. Out of target: under 18, people who
never buy cooking oil. Existing Key Oils purchasers and non-purchasers are both in scope (different paths).

##### 5. Estimated completion time
Purchasers: 7–9 minutes. Non-purchasers: 3–4 minutes. Terminated respondents: under 1 minute.

##### 6. Consent statement (shown above KO-C1)
"This survey is run by Key Oils. Participation is voluntary and you can stop at any time. We will use your
answers only to improve our products and service and will report them in aggregate. Optional contact details,
if you give them, are used only to follow up on your feedback. By choosing 'I agree' you confirm you are 18 or
older and consent to take part."

---

##### 7. Questionnaire

Legend – Builder type is the Open Survey Builder block used. **R** = required, **O** = optional.
Visibility column: `default` = visible unless hidden by logic; `hidden→` = starts hidden and is revealed by a rule
(show-block targets start hidden in this builder). Pages are separated by Page-break blocks (PB).

###### Page 1 – Welcome, consent
| ID | Builder type | Text / content | Options | R/O | Visibility |
|---|---|---|---|---|---|
| KO-W | Welcome screen (survey welcome fields) | Title "Help us make Key Oils better"; message "This survey takes about 7–9 minutes."; instructions "Answer honestly – there are no right or wrong answers."; button "Start survey" | – | – | first screen |
| KO-H1 | Title/heading block | "Key Oils – Customer Experience & Product Feedback Survey" | – | – | default |
| KO-I1 | Text block (descriptive) | Purpose, estimated time (section 5), how data is used | – | – | default |
| KO-I2 | Divider | – | – | – | default |
| KO-HF1 | Hidden field `source` | default value `web` (overridable by `?source=` query) | – | – | never shown |
| KO-HF2 | Hidden field `campaign` | default value `cx-feedback` | – | – | never shown |
| KO-CF1 | Calculated field `csat_points` | numeric, initial 0 (scoring, section 9) | – | – | never shown |
| KO-C0 | Text block | consent statement (section 6) | – | – | default |
| KO-C1 | Multiple choice (radio) | "Do you agree to take part in this survey?" | I agree / I do not agree | R | default |
| KO-T1 | Text block (end message A) | "Thank you for your time. Because you did not agree to take part, we cannot continue. No answers have been collected beyond this choice. Please press Submit to close." | – | – | hidden→ |
| PB1 | Page break | – | – | – | hidden→ if C1 = "I do not agree" |

###### Page 2 – Screening
| ID | Type | Text | Options | R/O | Visibility |
|---|---|---|---|---|---|
| KO-H2 | Heading 2 | "A. About you" | – | – | hidden→ (eligible after consent) |
| KO-S1 | Radio | "Are you 18 years of age or older?" | Yes / No | R | hidden→ |
| KO-S2 | Dropdown | "Which best describes how you buy cooking oil?" | I buy for my household / I buy for a restaurant, café or caterer / I buy to resell (shop or distributor) / I buy for an institution (hostel, canteen, hospital) / I never buy cooking oil | R | hidden→ |
| KO-S3 | Radio | "Have you purchased any Key Oils product in the last 12 months?" | Yes / No / Not sure | R | hidden→ |
| KO-T2 | Text block (end message B – failed eligibility) | "Thank you. This survey is only for adults aged 18 or over, so we cannot continue. Please press Submit to close." | – | – | hidden→ |
| KO-T3 | Text block (end message C – outside target) | "Thank you. This survey is for people who buy cooking oil, so we cannot continue. Please press Submit to close." | – | – | hidden→ |
| PB2 | Page break | – | – | – | hidden→ |

###### Page 3 – Purchase profile (purchasers: KO-S3 = Yes) – group **G-PURCHASE**
| ID | Type | Text | Options / settings | R/O |
|---|---|---|---|---|
| KO-H3 | Heading 2 | "B. Your Key Oils purchase experience" | – | – |
| KO-P1 | Checkboxes | "Which Key Oils products have you bought in the last 12 months? (Select up to 3)" | Sunflower oil / Mustard oil / Groundnut oil / Olive oil / Rice bran oil / Blended vegetable oil; **Other** enabled; max selections 3 | R |
| KO-P2 | Dropdown | "How often do you buy Key Oils products?" | Weekly / Every 2 weeks / Monthly / Every 2–3 months / Less often | R |
| KO-P3 | Radio | "Where do you usually buy Key Oils products?" | Online (website or app) / Retail store / Distributor or wholesaler | R |
| KO-P4 | Multi-select | "Which of these influenced your choice of Key Oils? (Select all that apply)" | Price / Taste and aroma / Health claims / Brand trust / Recommendation from family or friends / Availability near me / Packaging size | O |
| KO-P5 | Date | "When did you last buy Key Oils?" | date | O |
| KO-RT1..RT3 | Hidden-field **routing carriers** `route_retail`, `route_distributor`, `route_reco` (see 8.2) | – | – | – |

###### Page 4 – Channel branches and delivery
**G-ONLINE** (shown when KO-P3 = Online)
| ID | Type | Text | Options | R/O |
|---|---|---|---|---|
| KO-O1 | Dropdown | "Which online channel do you use most?" | Key Oils website / Quick-commerce app / General marketplace / Grocery delivery app / Other | R |
| KO-O2 | Rating (5) | "How easy was it to find and order Key Oils online?" | 1–5 | R |

**G-RETAIL** (KO-P3 = Retail store)
| ID | Type | Text | Options | R/O |
|---|---|---|---|---|
| KO-R1 | Radio | "What type of store do you usually buy from?" | Supermarket / Neighbourhood (kirana) store / Cash-and-carry / Other | R |
| KO-R2 | Radio | "How often do you find Key Oils in stock?" | Always / Most of the time / Sometimes / Rarely | R |

**G-DIST** (KO-P3 = Distributor or wholesaler)
| ID | Type | Text | Options | R/O |
|---|---|---|---|---|
| KO-D1 | Number | "Roughly how many litres do you order in a typical month?" | numeric, decimal allowed | R |
| KO-D2 | Radio | "How satisfied are you with payment terms and credit period?" | Very satisfied / Satisfied / Neutral / Dissatisfied / Very dissatisfied | R |

**G-DELIVERY** (KO-P3 = Online **or** Distributor; retail buyers skip)
| ID | Type | Text | Options | R/O |
|---|---|---|---|---|
| KO-V1 | Radio | "How was the delivery of your most recent order?" | Excellent / Good / Poor / Very poor | R |
| KO-V2 | Checkboxes | "What went wrong with the delivery? (Select all that apply)" | Arrived late / Damaged or leaking pack / Wrong quantity / Wrong product / Delivery staff behaviour; Other enabled | R (when shown) |
| KO-V3 | Long text | "Please describe the delivery problem so we can fix it." | placeholder "Tell us what happened…" | O |

KO-V2/KO-V3 are shown **only** when KO-V1 is Poor or Very poor; otherwise they are skipped.

###### Page 5 – Product experience (purchasers)
| ID | Type | Text | Options / settings | R/O |
|---|---|---|---|---|
| KO-M1 | Matrix | "How would you rate Key Oils on each of the following?" | Rows: Quality / Price for value / Packaging / Availability / Aroma and taste; Columns: Poor / Fair / Good / Very good / Excellent | R |
| KO-K1 | Ranking | "Rank these factors by how important they are when you choose cooking oil (1 = most important)." | Price / Quality and purity / Brand reputation / Health benefits / Pack size / Availability | R |
| KO-Q1 | Rating (5) | "Overall, how satisfied are you with Key Oils?" | 1–5 (1 very dissatisfied … 5 very satisfied) | R |

###### Page 6 – Follow-up on satisfaction
**G-IMPROVE** (satisfaction below 3)
| ID | Type | Text | R/O |
|---|---|---|---|
| KO-X1 | Long text | "We are sorry to hear that. What disappointed you most?" | R |
| KO-X2 | Checkboxes | "Which areas should we improve first?" – Product quality / Price / Packaging / Availability / Delivery / Customer support; Other enabled; max 3 | R |
| KO-X3 | Radio | "May we contact you to resolve this?" – Yes / No | R |

**G-RECO** (satisfaction 3 or higher)
| ID | Type | Text | Options | R/O |
|---|---|---|---|---|
| KO-N1 | Linear scale | "How likely are you to recommend Key Oils to a friend or colleague?" | 10-point scale, left label "Not at all likely", right label "Extremely likely" (NPS emulation, see 14) | R |
| KO-N2 | Long text | "What is the main reason for your score?" | – | O |

**Escalation (OR logic)** – **KO-E1** Radio "May a Key Oils representative contact you about your experience?" Yes / No, shown when satisfaction is below 3 **OR** delivery is Poor/Very poor.

###### Page 7 – Non-purchasers (KO-S3 = No or Not sure) – group **G-BRAND**
| ID | Type | Text | Options | R/O |
|---|---|---|---|---|
| KO-B1 | Radio | "Before today, had you heard of Key Oils?" | Yes, I know it well / Yes, I have heard the name / No | R |
| KO-B2 | Multi-select | "Where have you seen or heard about Key Oils? (Select all that apply)" | In a store / Online ad / Social media / TV or radio / Family or friends / Not seen anywhere | O |
| KO-B3 | Checkboxes | "What stops you from buying Key Oils? (Select all that apply)" | Not available where I shop / Price / Happy with my current brand / Unsure about quality / Never seen it / Other (enabled) | O |

###### Page 8 – About you and optional follow-up (all eligible respondents) – group **G-COMMON**
| ID | Type | Text | Validation | R/O |
|---|---|---|---|---|
| KO-U1 | Number | "How many people live in your household (or are served by your business)?" | numeric only | O |
| KO-U2 | Dropdown | "Which region are you in?" North / South / East / West / Central / North-East | – | O |
| KO-U3 | Short text | "Your name" | – | O |
| KO-U4 | Email | "Email (only if you want us to follow up)" | valid e-mail format | O |
| KO-U5 | Phone | "Phone number (only if you want us to follow up)" | phone input | O |
| KO-U6 | Date | "Best date to contact you" | valid date | O |
| KO-U7 | Time | "Best time to contact you" | valid time | O |
| KO-U8 | URL (link) | "Link to a review or photo of your experience" | valid URL | O |
| KO-U9 | File upload | "Attach a photo of the product or pack (max 2 MB)" | 2 MB limit enforced by the app | O |
| KO-U10 | Long text | "Anything else you would like to tell Key Oils?" | – | O |
| KO-U11 | Signature | "Sign to confirm we may contact you (optional)" | – | O |
| KO-END | Text block | closing note "That is everything – press Submit to finish." | – | – |

Thank-you screen (survey thank-you fields): title "Thank you for helping Key Oils improve"; message "Your feedback has been recorded."; no button redirect.

###### Control coverage matrix (requested vs used)
Short text KO-U3 · Long text KO-U10/KO-X1 · Radio KO-C1 · Checkbox KO-P1 · Dropdown KO-S2 · Multi-select KO-P4 ·
Number KO-D1/KO-U1 · Email KO-U4 · Phone KO-U5 · Date KO-P5/KO-U6 · Time KO-U7 · URL KO-U8 · Linear scale KO-N1 ·
Rating KO-Q1 · Matrix KO-M1 · Ranking KO-K1 · File upload KO-U9 · Signature KO-U11 · Hidden fields KO-HF1/2 ·
Calculated field KO-CF1 · Welcome KO-W · Section headings KO-H2/H3 · Descriptive text KO-I1 · Divider KO-I2 · Page
breaks PB · Thank-you screen. **Image, video, audio, embed** blocks are covered in the separate internal
control-test survey "Key Oils – Control Test Harness (internal)" (section 13) so that no placeholder media is shown to
customers. **NPS** and **image-selection** have no dedicated block (section 14).

---

##### 8. Logic

###### 8.1 How logic works in this builder (verified from source)
- Logic is attached to a **source question** (`question.logic`): `conditions[]`, `match` = all (AND) / any (OR), `actions[]`.
  There is **one logic object per question**, so one question cannot route to several different branches.
- Conditions: is / is not / is empty / is not empty / is any of / is not any of – against option values only
  (text/number/date answers can be tested only for empty / not empty).
- Visibility actions: **show block** (target starts hidden until a rule shows it), **hide block**. Rules are
  evaluated in question order; the later rule wins.
- Other action types exist in the UI (jump to page, calculate, require answer, disable completion); runtime
  support is verified during testing and reported in section 14.
- Pages: required answers are checked on **Submit** for visible questions only, not on "Next".

###### 8.2 Routing carriers
Because one question has one logic object, branches that must react to the same answer use **hidden-field carrier
blocks** (`route_retail`, `route_distributor`, `route_reco`, `route_common`, `route_brand`) whose own logic
references the real question. Carriers are never visible to respondents and hold no data.

###### 8.3 Rules
**Gate rule (applies to every show rule):** every "show" condition set also requires the upstream gates
(KO-C1 = agree, KO-S1 = Yes). This prevents stale answers from re-opening terminated paths.

| Rule | Source | Condition(s) | Actions |
|---|---|---|---|
| R0 | KO-C1 | KO-C1 = I agree | show KO-H2, KO-S1, PB1 (screening opens only after consent) |
| R1 | KO-S3 | KO-S3 = Yes AND KO-C1 = agree AND KO-S1 = Yes | show G-PURCHASE (KO-H3, P1–P5, PB3) |
| R1b | carrier route_brand | KO-S3 is any of [No, Not sure] AND gates | show G-BRAND (KO-B1–B3, PB7) |
| R2a | KO-P3 | KO-P3 = Online | show G-ONLINE, KO-V1 |
| R2b | carrier route_retail | KO-P3 = Retail store | show G-RETAIL |
| R2c | carrier route_distributor | KO-P3 = Distributor | show G-DIST, KO-V1 |
| R3a | KO-Q1 | KO-Q1 is any of [1, 2] AND KO-S3 = Yes | show G-IMPROVE |
| R3b | carrier route_reco | KO-Q1 is any of [3, 4, 5] AND KO-S3 = Yes | show G-RECO |
| R4 | KO-V1 | KO-V1 is any of [Poor, Very poor] AND KO-P3 is any of [Online, Distributor] | show KO-V2, KO-V3 (otherwise skipped) |
| R5 (OR) | carrier route_escalate | KO-Q1 is any of [1, 2] **OR** KO-V1 is any of [Poor, Very poor] (match = any) | show KO-E1 |
| R6 | carrier route_common | KO-S3 is any of [Yes, No, Not sure] AND KO-C1 = agree AND KO-S1 = Yes AND KO-S2 is not "I never buy cooking oil" | show G-COMMON |
| R7 | KO-S2 | KO-S2 = other than "never buy" (via carrier) | show KO-S3 |
| R8 | KO-S1 | KO-S1 = Yes | show KO-S2 |

AND is tested by R1/R3a/R4/R6 (multiple conditions, all required). OR is tested by R5 (and by `is any of`).

###### 8.4 Scoring
KO-CF1 `csat_points`: on KO-Q1 answer assign points (1–5) via a "calculate" action. Expected: points equal the
rating. **Support is unverified**: runtime evaluation of `calculate` is checked during testing and reported.

---

##### 9. Termination (screen-out) logic
This builder has **no native "terminate / disqualify" action**. Termination is **emulated** with show/hide rules:
the terminating answer reveals a dedicated end-message block and hides every block that follows, so the
respondent cannot continue. They can only press Submit. Limitations are in section 14.

| ID | Trigger | Revealed message | Hidden |
|---|---|---|---|
| T1 | KO-C1 = I do not agree | KO-T1 (end message A) | everything after KO-C1 (pages 2–8, all page breaks) |
| T2 | KO-S1 = No (and consented) | KO-T2 (end message B – failed eligibility) | KO-S2, KO-S3 and everything after |
| T3 | KO-S2 = I never buy cooking oil (and KO-S1 = Yes) | KO-T3 (end message C – outside target) | KO-S3 and everything after |

"Never purchased" in the brief is covered two ways: T3 (never buys cooking oil → terminated) and
KO-S3 = No (never bought **Key Oils** → continues on the non-purchaser path, not terminated, since they are in target).

##### 10. Randomization
**Not supported by the builder** (verified: no shuffle/randomise control in the editor, types or renderers).
Answer-option order, question order within groups, block rotation and "fixed/excluded" settings cannot be
configured. All order is fixed as written above. Nothing is emulated and nothing is claimed.

##### 11. Branding
- Header text: survey title "Key Oils – Customer Experience & Product Feedback Survey" (text only).
- **Logo:** no Key Oils logo was found in the repository or provided. None is fabricated. The Branding setting
  accepts a logo URL – to be added once the client supplies the official asset.
- Colours: neutral warm palette chosen as a *suggested* theme, not an official brand palette – background `#FFFBF0`,
  card `#FFFFFF`, text `#1F2937`, primary `#B45309` (amber), primary text `#FFFFFF`, progress `#B45309`.
- Typography: system font stack for body and headings (no external font licence needed).
- Progress bar: enabled, position bottom (just under the Continue button).
- Responsive: the public survey layout is responsive; verified on desktop and mobile widths.
- Thank-you screen: custom title/message above.

##### 12. Validation and settings
| Item | Plan | Supported? |
|---|---|---|
| Required / optional | per column R/O | Yes |
| Min / max characters | – | **No** (section 14) |
| Number range | – | **No**; numeric-only is enforced |
| Email / URL / date / time format | native typed inputs | Yes (browser-enforced) |
| Phone validation | phone input type, no pattern | Partial |
| Min / max selections | KO-P1 max 3, KO-X2 max 3 | Max only |
| "Other" option | KO-P1, KO-V2, KO-X2, KO-B3 | Yes |
| "None of the above" / exclusive option | – | **No** (can be a plain option, not exclusive) |
| Custom error messages | – | **No** (fixed app messages) |
| Page navigation | page breaks + Continue/Back | Yes |
| Progress | enabled | Yes |
| Completion redirect | left empty (no redirect during tests) | Yes (not used) |
| Access | published, public link, no password | Yes |
| Max submissions | set high enough to allow testing | Yes |
| Closed message | title "This survey is closed", description "Thank you for your interest. Key Oils is no longer collecting responses." | Yes |

##### 13. Build and verification approach
1. Build with a regular (non-admin) account; admin only if a permission blocks a required step.
2. New survey only; **no existing survey or record is modified or deleted**; no schema changes.
3. Create in the live app (editor UI; bulk structure through the same authenticated survey API the editor uses),
   save, reload, and confirm persistence through the API and a read-only database check.
4. A second, separate survey "Key Oils – Control Test Harness (internal)" covers image, video, audio and embed
   blocks and the unverified action types; it is unpublished or clearly internal.
5. Controlled test submissions only; no invitations/notifications to real customers (notification settings off).
6. Credentials are never written to source, docs, logs or screenshots.

##### 14. Known unsupported controls / limitations (pre-build assessment, to be confirmed by test)
1. No NPS block (emulated with a 10-point linear scale; scale is 1–10 not 0–10).
2. No image-selection (picture choice) block; options can carry media only.
3. No randomization of any kind.
4. No native termination; emulated; terminated respondents still press Submit and a **submitted** response is stored,
   identifiable only through their answers; the final thank-you screen is the generic one (per-reason end messages
   appear in-page, not as separate end screens).
5. One logic object per question (carriers needed); conditions on text/number/date cannot compare values.
6. No min/max length, number range, custom error text, or exclusive "none of the above".
7. Required checks run on Submit, not on Next; answers of questions later hidden are still submitted.
8. Server does not re-validate required answers or option membership (client-side only).
9. Jump-to-page, require-answer, disable-completion and calculate actions are configurable but their runtime
   effect must be proven in testing.
10. Fixed defect found while preparing this spec: the AND/OR toggle in the logic editor stored `conditionOperator`
    but the runtime reads `match`, so OR always behaved as AND. Fixed in commit `753f5a9` (editor writes `match`,
    runtime also accepts legacy `conditionOperator`); unit-tested; live verification pending.

---

##### 15. Test scenarios and expected outcomes
Each scenario is run on desktop (≈1280 px) and mobile (≈390 px) with controlled test data. "Stored" = verified
through the API and database, not by screenshot.

| # | Scenario | Key inputs | Expected visibility / flow | Expected stored result |
|---|---|---|---|---|
| T-01 | Regular purchaser, online, satisfied | C1 agree, S1 Yes, S2 household, S3 Yes, P3 Online, V1 Good, Q1 = 5 | G-PURCHASE, G-ONLINE, V1 shown; V2/V3 skipped; G-RECO shown; G-IMPROVE, G-BRAND hidden; KO-E1 hidden | submitted; answers for visible questions only expected |
| T-02 | Dissatisfied | as T-01 but Q1 = 2 | G-IMPROVE and KO-E1 shown; G-RECO hidden | submitted with X1–X3 |
| T-03 | Retail buyer | P3 Retail | G-RETAIL shown; G-ONLINE, G-DIST, V1 hidden | submitted, no delivery answers |
| T-04 | Distributor | P3 Distributor, D1 = 400 | G-DIST and V1 shown | submitted with D1 numeric |
| T-05 | Online with poor delivery | P3 Online, V1 Poor | V2, V3 and KO-E1 (OR rule) shown | submitted with delivery issues |
| T-06 | Delivery fine | V1 Excellent | V2, V3 skipped | no V2/V3 answers |
| T-07 | OR rule | Q1 = 5 and V1 Poor | KO-E1 shown through delivery branch only | – |
| T-08 | AND rule | P3 Online only (no V1) / S3 = Yes without consent path | follow-ups depending on AND stay hidden | – |
| T-09 | Non-purchaser | S3 No | G-BRAND shown; G-PURCHASE hidden; G-COMMON shown | submitted |
| T-10 | No consent | C1 not agree | KO-T1 shown; all later content hidden | Submit allowed; stored answers contain only C1 |
| T-11 | Under 18 | S1 No | KO-T2 shown; S2 onward hidden | stored: C1, S1 |
| T-12 | Never buys oil | S2 never | KO-T3 shown; S3 onward hidden | stored: C1, S1, S2 |
| T-13 | Terminate then change mind | after T-10, change C1 to agree | pages re-open | – |
| T-14 | Stale answers | answer S3 Yes, then switch S1 to No | G-PURCHASE hidden again | record what is stored |
| T-15 | Optional left blank | skip all O questions | Submit succeeds | submitted |
| T-16 | Required missing | leave KO-P3 blank | Submit blocked with "This field is required." | nothing stored |
| T-17 | Invalid values | invalid email, URL, number "abc", file > 2 MB | blocked by browser/app messages | nothing stored |
| T-18 | Max selections | choose 4 in KO-P1 | fourth selection blocked | – |
| T-19 | Hidden field via URL | `?source=email` | stored value `email` | hidden field value stored |
| T-20 | Persistence | save, hard reload, reopen editor, republish | all blocks, logic and settings identical | API and database match |
| T-21 | Branding and progress | open on desktop and mobile | theme colours, progress below Continue, no overflow | – |

##### 16. Deliverables checklist
Specification (this file) · live survey · published URL · editor URL · implemented question types list · conditional-logic
report · termination report · randomization report · validation report · desktop test report · mobile test report ·
API/database persistence report · unsupported controls list · screenshots · final published working URL.


## 5. Phase 2 logic and branching results

Phase 2 delivered conditions (AND/OR/groups), actions (show/hide/disable/skip/jump/complete/terminate), randomization (questions and options, seeded, fixed items) and NPS with category follow-ups. Runtime re-verification: section 8.2 and 17; unit/parity coverage: section 16. Preserved documents:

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

##### 2. Files changed (Phase 2 only; Phase 0/1 uncommitted work was preserved)

**New**
- `src/features/survey-response/lib/survey-flow.ts` — pages, trigger page, effective answers, navigation path, termination, validation of rule configuration
- `src/features/survey-response/lib/randomization.ts` — seeded shuffle with fixed positions
- `src/lib/nps.ts` — NPS options, categories, score maths, follow-up key
- `src/features/survey-response/components/NpsQuestionRenderer.tsx`, `SurveyTerminatedPage.tsx`
- `server/src/lib/survey-flow.ts` — server mirror evaluator
- `scripts/demo/build-phase2-test-survey.mjs` — builds the Phase 2 test survey through the REST API
- Tests: `tests/phase2-*.test.ts(x)` (7 files + helper), `server/tests/survey-termination.test.ts`

**Modified**
- Types / normalization: `src/types/survey.ts`, `src/lib/question-normalization.ts`, `src/lib/answer-values.ts`
- Respondent: `PublicSurvey.tsx`, `QuestionRenderer.tsx`, `question-visibility.ts`, `response-draft-storage.ts`, `useSurveyResponseLogic.ts`, `useSubmitResponse.ts`
- Editor: `QuestionConditionalLogic.tsx`, `QuestionSettingsPopover.tsx`, `QuestionInlineEditor.tsx`, `editor-blocks.ts`, `BlockInserter.tsx`
- Analytics / submissions: `ResponsesProcessor.ts`, `ResponseCardItem.tsx`, `submission-rows.ts`, `SubmissionsTableView.tsx`, `useAnswersTab.ts`, `useQuerySurveyResponses.ts`, `src/utils/type-mappers.ts`
- Server: `server/src/controllers/survey.ts`
- Test updated on purpose: `tests/question-settings-popover.test.tsx` (it asserted “Randomize options” is **absent**; Phase 2 supports it, so it now asserts it is present)

##### 3. Architecture decisions
1. **No Prisma migration.** `SurveyResponse.status` is a free string; `terminated` is a new value. Rule data lives in the existing `Question` JSON. Rollback = do not deploy.
2. **Forward-only jumps**; a rule fires when the respondent *leaves* its trigger page (the latest page among the rule's source questions). Loops are impossible by construction.
3. **Effective answers**: only visible questions on pages of the actual navigation path are evaluated, validated and submitted — stale answers from a path the user left are never stored.
4. **Server mirror evaluator**: the client announces `submissionMode: 'terminated'`, the server re-evaluates the rules. Mismatch → `422 NO_TERMINATION_RULE`. A tampered final submit that *should* have terminated is stored as `terminated` and refused with `403 SURVEY_TERMINATED`. A terminated response can never become `submitted`.
5. **Seeded randomization** (xmur3 + mulberry32). Seed = response id (preview: per-load seed), so order is stable across refresh/Back and different between respondents. Content blocks and `fixed` items keep their position.
6. **Opt-in listing of terminated responses** (`?includeTerminated=true`) so every existing consumer keeps its previous counts.
7. A rule belongs to one **carrier block** (`Question.logic`); several rules on one page require several carrier blocks (e.g. a note block).

##### 4. API / database changes
| Item | Change |
|---|---|
| Prisma schema | **none** |
| `SurveyResponse.status` | new value `terminated` |
| `SurveyResponse.metadata` | new keys `termination{title,message}`, `randomization{seed}`, `nps{<questionId>:{score,category}}` |
| `POST /api/surveys/respond` | new `submissionMode: 'terminated'`; new errors `422 NO_TERMINATION_RULE`, `403 SURVEY_TERMINATED` |
| `GET /api/surveys/:id/responses` | optional `?includeTerminated=true` (default unchanged) |
| `Question` JSON | `logic.groups`, actions `terminate_survey` / `jump_to_block`, `randomizeOptions`, `randomizationGroup`, option `fixed`, type `nps`, `npsFollowUp` |

##### 5. Test results

###### 5.1 Automated
| Suite | Result |
|---|---|
| New Phase 2 frontend tests (53 cases in 7 files: operators, flow engine, randomization, NPS, normalization, SSR UI, response mapper) | PASS |
| Phase 1 demo logic tests (`tests/phase1-demo-logic.test.ts`) | PASS |
| New server tests `server/tests/survey-termination.test.ts` (6) | PASS |
| Full frontend suite | 234 passed / 2 failed — the 2 failures are **pre-existing** (`question-inline-editor`, `responses-layout`), unrelated to Phase 2 |
| Full server suite | 113 passed / 1 failed — `config.test.ts › builds a production-safe config…` is **pre-existing** |
| `tsc` on Phase 2 files | no new errors; remaining errors are in pre-existing code (`QuestionCard`, `editor-blocks` heading types, `PublicSurvey` Json types …). One Phase 2 induced error (`question-visibility.ts` `targetId`) was fixed |

###### 5.2 Real browser + real local API / MySQL (Phase 2 test survey, fictional respondents)
| Scenario | Desktop | Mobile 390 px | API / DB evidence |
|---|---|---|---|
| Consent = No → termination screen, no Next/Submit | PASS | – | row `status=terminated`, `metadata.termination.title="Participation ended"` |
| Refresh on termination screen stays terminated | PASS | – | – |
| Age < 18 = No → “Not eligible” | PASS | – | DB row of this run **not re-queried** (UI only) |
| Tampered final submit (consent = No) | – | – | `403 SURVEY_TERMINATED`, stored as `terminated` |
| Second final submit on a terminated response | – | – | `403 SURVEY_TERMINATED` |
| `submissionMode: terminated` without matching rule | – | – | `422 NO_TERMINATION_RULE` |
| Branch Student → page 4 → page 6, Previous returns along the path | PASS | – | – |
| Branch Employed → page 3 → page 6 | – | PASS | no school/job-search answers stored |
| Branch Unemployed → page 5 → page 6, Previous keeps answers | PASS | – | – |
| Progress counts only pages on the path (“PAGE 3 OF 6”) | PASS | PASS | – |
| AND, OR, group `A AND (B OR C)`, is empty / not empty, is none of, `>=`, `<` | PASS | PASS (OR, NONE OF) | – |
| Hide-block action | PASS | – | – |
| Hidden / skipped required questions do not block Next / Submit | PASS | PASS | – |
| Required validation message on the current page | PASS | PASS | – |
| Disable-completion action (Submit disabled until “Yes”) | PASS | – | – |
| Randomized options with fixed “Other” last; grouped questions shuffled, heading and fixed item stay | PASS | PASS (visual) | – |
| Randomized order stable after refresh and page restore | PASS | – | seed stored in `metadata.randomization.seed` |
| Different order for two respondents | PARTIALLY SUPPORTED — unit-tested (different seeds), not compared live in two browser sessions | – | – |
| NPS: 0–10 control, category-specific follow-up prompts | PASS | PASS | – |
| NPS stored: score 4 (detractor) and score 10 (promoter, with follow-up) | PASS | PASS | `answers` has score + `<id>::followup`, `metadata.nps` correct |
| NPS passive (7–8) end-to-end in the browser | NOT TESTED (unit-tested) | – | – |
| NPS required follow-up error | NOT TESTED in browser (unit-tested) | – | – |
| Successful completion / thank-you page | PASS | PASS | row `status=submitted`, 2 submitted + terminated rows counted correctly |
| Re-submit of an already submitted response | NOT TESTED in this phase (Phase 1 duplicate protection unchanged; server test covers terminated mode only) | – | – |

###### 5.3 Editor
| Check | Result |
|---|---|
| Terminate settings (title + message) | PASS (screenshot) |
| Conditions row with operator and value | PASS |
| AND/OR + condition group UI | PASS |
| Logic validation message (“Choose a target block.”) shown and cleared | PASS |
| Randomize options / Shuffle order settings | PASS |
| Editor **Save** round-trip: 14 rules, groups and actions identical before / after | PASS |
| “Skip to page” selector interaction | NOT TESTED in browser (rules are stored and rendered via tests; created by script) |
| NPS settings popover (labels, follow-up prompts) | NOT TESTED in browser (SSR test only) |
| Answers → Summary: NPS score, categories, follow-up comments | PASS (NPS score 0 = 50 % promoters − 50 % detractors) |
| Answers → Submissions: **Terminated** badge, Summary excludes terminated | PASS (after fix below) |

###### 5.4 Phase 1 regression
- Phase 1 demo survey (`/p/MfoLpX81UXg`): loads, shows 5 pages, required validation works — PASS.
- Phase 1 unit tests — PASS.
- A full submission of the Phase 1 demo was **deliberately not repeated** to avoid writing new responses to it — NOT TESTED.

##### 6. Defects found during real testing and fixed
1. `dbSurveyResponseToSurveyResponse` dropped `status`, so terminated responses were shown as “Submitted” and not excluded from the Summary. Fixed in `src/utils/type-mappers.ts`; regression test `tests/phase2-response-mapper.test.ts`.
2. The Submissions table received the Summary list (terminated excluded). `useAnswersTab` now returns two lists: completed responses for analytics, non-draft responses (incl. terminated) for the table.
3. Type error introduced by the new action types in `question-visibility.ts` — narrowed to `hide_block` / `show_block`.

##### 7. Known limitations / open points
- **Legacy `jump_to_page` actions** existed in the data model but were inert; they are now live. Any existing survey that already contains such an action will start branching. A read-only scan of the 7 local surveys found `jump_to_page` only in the Phase 2 test survey; production data was not inspected.
- One rule per carrier block; no nested groups beyond one level.
- Jumps are forward-only (by design). Randomizing questions across pages is not supported (same page only).
- CSV export, insights and automation / webhook triggers were not reviewed for terminated responses — NOT TESTED. Terminated responses are excluded from Summary, so exports based on it exclude them.
- On the public page the first question appears after the response session is created (needed for the randomization seed); locally ~1–2 s.
- The public-write rate limit (30 / 5 min / IP) was hit once while running the tamper tests locally (“Too many requests”); production limits are unchanged.
- Editor question numbers count conditionally hidden questions, the respondent view does not (pre-existing behaviour).
- Pre-existing failing tests and `tsc` errors are listed in §5.1; they were not touched.

##### 8. Screenshots (`screenshots/`)
| File | Shows |
|---|---|
| `01-termination-consent-desktop.png` | termination screen |
| `02-branching-flow-desktop.png` | branch landed on the unemployed page, “PAGE 3 OF 6” |
| `03-conditional-questions-and-or-desktop.png` | conditional questions (AND / OR) |
| `05-validation-error-mobile.png` | required-field validation, mobile |
| `06-randomized-options-desktop.png`, `06b-randomized-options-mobile.png` | randomized options with fixed last item |
| `07-nps-question-desktop.png`, `07b-nps-question-mobile.png` | NPS 0–10 with follow-up |
| `08-successful-completion-mobile.png` | thank-you page |
| `10-randomization-settings-editor.png` | Randomize options / Shuffle order |
| `11-terminate-settings-editor.png` | terminate action settings |
| `12-logic-conditions-editor.png` | condition row |
| `13-and-or-condition-group-editor.png` | AND/OR group |
| `14-logic-validation-error-editor.png` | logic validation error |
| `15-nps-analytics-editor.png` | NPS analytics |
| `16-submissions-terminated-badge-editor.png` | Terminated badge |

No credentials, tokens or signed-in e-mail addresses appear in screenshots (editor screenshots are cropped to hide the sidebar).

##### 9. Local and production status
- **Local:** working; Phase 2 test survey `Phase 2 – Advanced Logic Test Survey` exists in the local DB (public code `boQ2HbcHDRs`) with fictional responses (2 submitted, terminated attempts). Phase 1 demo survey and its responses were not modified.
- **Production:** NOT DEPLOYED. No push, no commit, no Vercel / Railway action, no production database access.

##### 10. Deployment readiness
**Not approved for production.** Technically no migration is required and rollback is simply not deploying, but before a deployment decision:
1. Review/commit the working tree (Phase 0/1/2 changes are all uncommitted together).
2. Decide how to treat existing surveys that contain legacy `jump_to_page` actions.
3. Review CSV export / automations for terminated responses.
4. Run the same scenarios on a staging environment (not available in this phase) and execute the NOT TESTED items above.
5. Explicit approval from the owner.

<a id="src-docs-feature-advanced-logic-phase-2-phase-2-master-plan"></a>

### 5.2 — Phase 2 master plan

*Preserved source: former `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/PHASE_2_MASTER_PLAN.md`.*

#### Phase 2 Master Plan — Advanced Survey Logic, Branching, Termination & Randomization

Date: 2026-12-21 · Repository: `/Users/riya_singh/Desktop/Rgot/Open-Survey-Builder` (same application — no second app, no replaced theme/architecture/database/backend).

Related documents (same folder):
[ADVANCED_LOGIC_SPECIFICATION](#src-docs-feature-advanced-logic-phase-2-advanced-logic-specification) · [TERMINATION_AND_BRANCHING_SPECIFICATION](#src-docs-feature-advanced-logic-phase-2-termination-and-branching-specification) · [RANDOMIZATION_AND_NPS_SPECIFICATION](#src-docs-feature-advanced-logic-phase-2-randomization-and-nps-specification) · [IMPLEMENTATION_AND_TEST_PLAN](#src-docs-feature-advanced-logic-phase-2-implementation-and-test-plan) · [PHASE_2_SUMMARY](#src-docs-feature-advanced-logic-phase-2-phase-2-summary) · `PHASE_2_VISUAL_GUIDE.html`.
Phase 0 (`docs/FEATURE_DISCOVERY_PHASE_0/`) and Phase 1 (`docs/FEATURE_DEMO_SURVEY_PHASE_1/`) documentation is read-only for this phase.

##### 1. Goal
Make the existing builder support advanced respondent logic **that actually executes in the running application** — not just options that can be configured in the editor:

1. Real survey termination (end screen, no continuation, no completed submission, refresh-proof, stored status, configurable message).
2. Skip logic / page branching (skip to page, skip to question's page, multiple conditions, no invalid/circular destinations, correct progress, consistent Previous, skipped questions never block validation).
3. Advanced conditional logic (10 operators, AND/OR, multiple condition groups, show / hide / disable completion / terminate / skip), identical rules in editor and runtime.
4. Randomization (answer options, questions within a page, selected question groups, fixed positions, stable across refresh/back navigation, IDs never change).
5. A dedicated NPS question type (0–10, promoter 9–10 / passive 7–8 / detractor 0–6, follow-up, storage, rendering, analytics).
6. Editor controls (conditional logic panel + block options) in the existing theme, with validation and helpful messages.
7. Data integrity (visible-only validation, no duplicate answers, logic survives save/reload, existing responses still readable).

##### 2. Inputs read before starting
| Document | Findings used |
|---|---|
| [PHASE_0_SUMMARY](#src-docs-feature-discovery-phase-0-phase-0-summary) / [PHASE_0_MASTER_DISCOVERY](#src-docs-feature-discovery-phase-0-phase-0-master-discovery) | Only `show_block` / `hide_block` executed; `jump_to_page`, `require_answer`, `calculate`, `disable_completion` were UI-only; no NPS / randomization / termination; manual Save; whole survey is one JSON document; server does not validate question contents; production = commit `72b8fd0`. |
| [CODEBASE_ARCHITECTURE](#src-docs-feature-discovery-phase-0-codebase-architecture) | Express + Prisma + MySQL; `SurveyResponse.status` is a free `String`, `metadata` is JSON; respondent flow lives in `PublicSurvey.tsx` + `useSurveyResponseLogic`; `normalizeQuestion` (frontend) drops unknown fields. |
| [PHASE_1_SUMMARY](#src-docs-feature-demo-survey-phase-1-phase-1-summary) | Phase 1 added per-page validation, `disable_completion` enforcement, numeric operators, themed pickers, progress under subtitle, unique option ids. Demo survey (`/p/MfoLpX81UXg`, local; `/p/1RgQho2o36k`, production) and its responses must not be reseeded or edited. |

##### 3. Codebase audit (what works / what must change)
| Area | Current state (verified in source) | Phase 2 action |
|---|---|---|
| Condition operators | `expression-runtime.ts` already implements is / is not / is any of / is none of / empty / not empty / `>` `>=` `<` `<=`. Editor labelled them "is not any of" and only offered numeric operators for Number inputs. | Keep engine, relabel ("is none of"), allow numeric operators for NPS / number sources; add automated operator matrix. |
| AND / OR | One flat group per rule (`logic.match`). No nested groups. | Add `logic.groups[]` (each with its own AND/OR) combined with the flat conditions by `logic.match`. |
| Actions executed at runtime | `show_block`, `hide_block`, `disable_completion` (Phase 1). `jump_to_page` configurable but ignored. | Execute `jump_to_page`; add `jump_to_block` and `terminate_survey`. |
| Page model | Pages are derived in `PublicSurvey.tsx` from **visible** questions split at `pageBreak` blocks; empty pages silently disappear (so page numbers shift). | New pure module builds **structural** pages (stable numbers) and a navigation path over them; empty pages are skipped, not renumbered. |
| Navigation state | `pageIndex` +1 / −1 only; history not tracked. | Path-based navigation: Previous = predecessor on the computed path (refresh-safe, no history stack). |
| Validation | `handleNext` validates the current page; `handleSubmit` validates **all** visible questions (would block on pages skipped by branching). | Submit validates only questions on pages the respondent actually traversed; answers of skipped / hidden questions are not submitted. |
| Termination | Not implemented. Phase 1 emulated it with `disable_completion`. | New `terminate_survey` action, end screen, `terminated` response status (no schema change), server-side enforcement. |
| Response lifecycle | `startResponseSession` → `draft`; `submitResponse` → `submitted` (rejects second submit). Draft kept in `localStorage`. | Add `terminated` status; server verifies the rule before accepting; submit of a terminated response is rejected; refresh restores the end screen. |
| Randomization | None. | Seeded, deterministic shuffle (seed = response id) for options and for question groups within a page. |
| NPS | Linear scale (10 options, 1–10) only. | New `nps` question type / block, renderer, settings, analytics. |
| Analytics | `ResponsesProcessor` + `ResponseCardItem`; summary includes every non-draft response. | Exclude `terminated` from completed-response summaries, show them in Submissions with their own status; NPS card. |
| Server | `submitResponse` stores anything; no logic knowledge. | Small pure `survey-flow.ts` (parity-tested against the frontend) used only to verify termination. |

##### 4. Scope decisions
| Decision | Rationale |
|---|---|
| **No database migration.** | `SurveyResponse.status` is a plain string (`terminated` is a new value); termination details live in `metadata` JSON; new question fields live in the existing `questions` JSON column. |
| Logic is stored on the existing `Question.logic` object (backward compatible). | Old surveys keep working; `normalizeQuestion` is extended so new fields survive load/save. |
| Navigation/termination rules are evaluated when the respondent **leaves a page** (Next / Submit). | Avoids accidental termination on a mis-click; matches common survey tools; deterministic for refresh. |
| Jumps may only go **forward**. | Eliminates circular navigation by construction; editor validation + runtime guard both enforce it. |
| Randomization is seeded by the response id. | Same order after refresh / Previous without storing per-respondent order; analytics can re-derive it. |
| Skip-to-question lands on the **page** containing the question. | The renderer is page-based; documented as page-level granularity. |
| Server enforces termination for `terminated` / final submissions using a small mirror of the evaluator. | The client cannot be trusted; parity is covered by a shared test matrix. |

##### 5. Work packages
| WP | Output | Files (new unless noted) |
|---|---|---|
| WP0 | Documentation + audit | this folder |
| WP1 | Types + normalization for new logic / randomization / NPS fields | `src/types/survey.ts` (mod), `src/lib/question-normalization.ts` (mod) |
| WP2 | Flow engine (pages, rules, termination, path, active answers, config validation) | `src/features/survey-response/lib/survey-flow.ts` |
| WP3 | Randomization engine | `src/features/survey-response/lib/randomization.ts` |
| WP4 | NPS (type, block, renderer, answer helpers, analytics) | `src/lib/nps.ts`, `NpsQuestionRenderer.tsx`, edits to editor blocks / renderer / ResponsesProcessor |
| WP5 | Respondent runtime (path navigation, termination screen, refresh restore, progress, submit filtering) | `PublicSurvey.tsx`, `useSurveyResponseLogic.ts`, `response-draft-storage.ts` (mod), `SurveyTerminatedPage.tsx` |
| WP6 | Server enforcement (`terminated` status, session read, final-submit guard) | `server/src/lib/survey-flow.ts`, `server/src/controllers/survey.ts` (mod) |
| WP7 | Editor: logic panel (groups, new actions, targets, validation), block options (randomization, NPS) | `QuestionConditionalLogic.tsx`, `QuestionSettingsPopover.tsx`, `QuestionInlineEditor.tsx` (mod) |
| WP8 | Analytics / submissions (terminated status, NPS card) | `submission-rows.ts`, `SubmissionsTableView.tsx`, `useAnswersTab.ts`, `ResponseCardItem.tsx` (mod) |
| WP9 | Automated tests | `tests/phase2-*.test.ts(x)`, `server/tests/phase2-*.test.ts` |
| WP10 | Phase 2 test survey (new, clearly named) + real browser / API tests + screenshots | `scripts/demo/build-phase2-test-survey.mjs` |
| WP11 | Final documentation + HTML guide | this folder |

##### 6. Safety rules (applied throughout)
- Existing uncommitted Phase 0/1 work (41 changed paths at the start of Phase 2) is preserved: no reset, stash, discard or overwrite; new code is layered on top.
- No commit, no push, no deploy (Vercel / Railway), no production writes, no schema change.
- Existing surveys and responses are not deleted or reseeded; the Phase 1 demo survey is untouched. A new survey named **"Phase 2 – Advanced Logic Test Survey"** is created locally through the application's REST API.
- No credentials in documents, screenshots, logs or Git. Test respondents are fictional.
- A feature is marked PASS only after it was exercised (automated test and/or real browser + API). Everything else is reported as NOT TESTED / PARTIALLY SUPPORTED.

##### 7. Risks
| Risk | Mitigation |
|---|---|
| Frontend / server evaluators drift | One shared fixture matrix runs against both (`tests/phase2-flow-parity.test.ts`). |
| `normalizeQuestion` drops new fields | Round-trip unit test for every new field. |
| Terminated status leaking into summaries | Filter in `useAnswersTab`; regression test. |
| Changing Phase 1 behaviour | Phase 1 tests kept green; Phase 1 demo survey re-run as regression in the browser. |
| Randomization changing stored ids | Only display order changes; ids and stored answers are untouched (asserted in tests). |
| Production not updated | Explicit "NOT DEPLOYED" status; deployment checklist in the summary; stop before any production change. |

<a id="src-docs-feature-advanced-logic-phase-2-advanced-logic-specification"></a>

### 5.3 — Advanced logic specification

*Preserved source: former `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/ADVANCED_LOGIC_SPECIFICATION.md`.*

#### Advanced Logic Specification

##### 1. Rule model
A rule lives on one question (the *carrier*): `Question.logic`. Existing shape is kept; Phase 2 adds fields (all optional, backward compatible).

```ts
interface QuestionLogic {
  enabled?: boolean;                 // false → ignored
  match?: 'all' | 'any';             // how conditions + groups combine (AND / OR)
  conditions: LogicCondition[];      // flat conditions
  groups?: LogicConditionGroup[];    // NEW: nested groups, each with its own AND / OR
  actions: LogicAction[];
}
interface LogicConditionGroup { id: string; match: 'all' | 'any'; conditions: LogicCondition[] }
interface LogicCondition { id; questionId; operator; values: string[] }
```
Evaluation: `result = combine(match, [...conditions, ...groups.map(g => combine(g.match, g.conditions))])`.
Example: `A = 1 AND (B = 2 OR C = 3)` → `match: 'all'`, `conditions: [A=1]`, `groups: [{match:'any', conditions:[B=2, C=3]}]`.

Compatibility: surveys that only use `conditions` + `match` (and the legacy `conditionOperator`) behave exactly as before.

##### 2. Condition operators
| Editor label | `operator` | Semantics (answer = value of the source question) | Value input |
|---|---|---|---|
| Is | `is` | single value: equals; multi-answer (checkboxes): the selected set **contains** the value | one option / typed number |
| Is not | `isNot` | negation of Is (true when unanswered) | one option |
| Is any of | `isAnyOf` | answer equals **any** listed value (multi-answer: at least one selected value is listed) | multi-pick |
| Is none of | `isNotAnyOf` | negation of Is any of (true when unanswered) | multi-pick |
| Is empty | `isEmpty` | not answered (empty string / empty array / empty structure) | – |
| Is not empty | `isNotEmpty` | answered | – |
| Greater than | `greaterThan` | numeric `answer > value`; non-numeric or empty → false | number |
| Greater than or equal | `greaterThanOrEqual` | `>=` | number |
| Less than | `lessThan` | `<` | number |
| Less than or equal | `lessThanOrEqual` | `<=` | number |

Numeric operators are offered for sources whose answers are numbers: **Number** inputs and **NPS** (score 0–10). For other sources the editor hides them (an existing rule that already uses one is kept and still evaluated).

Audit result (before changes): the runtime engine (`expression-runtime.ts`) already implemented all ten operators; the editor mislabelled *is none of* and could not use the current question as a source. Phase 2 fixes labels, adds the operator matrix test, and allows the current question as a condition source (needed for "this answer → skip/terminate").

##### 3. Actions
| Action | Stored as | Runtime behaviour | Phase |
|---|---|---|---|
| Show block | `{type:'show_block', targetId}` | target hidden by default, shown when the rule matches | existing |
| Hide block | `{type:'hide_block', targetId}` | target hidden when the rule matches | existing |
| Disable completion | `{type:'disable_completion'}` | final Submit disabled while matched (Phase 1) | Phase 1 |
| **Terminate survey** | `{type:'terminate_survey', title?, message?}` | ends the survey on leaving the page, shows the end screen, response status `terminated` | **new** |
| **Skip to page** | `{type:'jump_to_page', page}` (1-based structural page) | next page becomes `page` (forward only) | existing field, now executed |
| **Skip to question** | `{type:'jump_to_block', targetId}` | next page becomes the page that contains the question (forward only) | **new** |
| Require answer / Calculate | existing | still UI-only (not part of Phase 2) | – |

###### Rule activation
- A rule with **no conditions and no groups** is inactive for `show_block` / `hide_block` / `disable_completion` (unchanged Phase 1 behaviour), but **always applies** for `jump_*` and `terminate_survey` (e.g. "after this page, always continue at page 5").
- Conditions with an empty source question are ignored by the editor validator ("choose a question") and evaluate to *not matched* at runtime.

###### Evaluation context
- Visibility (show/hide) is evaluated against all current answers, as before.
- Navigation and termination rules are evaluated against **effective answers**: answers of questions that are currently visible. Stale answers of hidden questions never drive branching.
- Rules are visited in survey order; for navigation the first matching rule/action wins; termination takes priority over a jump on the same page.

##### 4. Editor ↔ runtime parity
| Concern | Single source of truth |
|---|---|
| Operator semantics | `expression-runtime.ts` (frontend runtime + editor preview text) and `server/src/lib/survey-flow.ts` (termination check); shared fixture matrix in `tests/phase2-flow-parity.test.ts` runs both. |
| Rule → condition tree | `question-visibility.ts#mapLogicConditions` (extended for `groups`) reused by `survey-flow.ts`. |
| Config validation | `validateLogicConfiguration(questions)` in `survey-flow.ts`, used by the editor panel and by tests. |

##### 5. Editor configuration validation
`validateLogicConfiguration` returns issues `{ questionId, ruleId, actionId?, severity: 'error' | 'warning', message }`:
| Check | Severity | Message (example) |
|---|---|---|
| Condition without source question | error | "Choose the question this condition checks." |
| Condition needing a value without values | error | "Choose a value for this condition." |
| Source question deleted | error | "This condition refers to a question that no longer exists." |
| Numeric operator on non-numeric source | warning | "Greater/less than only works with numbers." |
| Show/hide/skip target missing or deleted | error | "Choose a target block." |
| `jump_to_page` page < 1, > last page, or not after the page where the rule is evaluated | error | "Choose a page after page N." |
| `jump_to_block` target on the same / earlier page | error | "Choose a question on a later page." |
| Rule can never be reached (all targets same page) | warning | – |
| Circular skip (a chain of forward jumps cannot loop; backward jumps are rejected) | error | "Skip logic can only move forward." |
| Show/hide rule with no conditions | warning | "Without conditions this rule never fires." |
| Terminate with empty custom message | none | default message "Thank you for your time. Based on your answers you are not eligible to continue this survey." |

Errors are shown inline in the logic panel (destructive text, same style as picker validation messages) and block nothing at save time (consistent with the existing editor); the runtime ignores invalid destinations safely.

##### 6. Data integrity rules
1. Required validation applies only to questions that are **visible and on a page the respondent traversed**.
2. Answers for hidden questions and for questions on skipped pages are **not** submitted (they stay in the browser draft in case the respondent navigates back).
3. Question ids never change; rules reference ids (not positions) except `jump_to_page`, which references a structural page number (editor validation flags it when pages are inserted/removed).
4. One response row per respondent session: `startResponseSession` creates the row; every later write (`terminated`, `partial`, `submitted`) updates that row (`responseId` + session token). A second final submit is rejected (`Response has already been submitted`).

<a id="src-docs-feature-advanced-logic-phase-2-termination-and-branching-specification"></a>

### 5.4 — Termination and branching specification

*Preserved source: former `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/TERMINATION_AND_BRANCHING_SPECIFICATION.md`.*

#### Termination and Branching Specification

##### 1. Pages
A **structural page** is the run of blocks between `pageBreak` blocks (the first page starts at the top of the survey). System blocks (hidden / calculated fields) are not rendered but still belong to a page. Page numbers are 1-based and **stable**: a page whose blocks are all hidden is *empty* (not renderable) but keeps its number; navigation skips it.

```
pages = split(questions, pageBreak)          // [{ number, questionIds[] }]
renderable(page) = some question on the page is visible, not a system block, not a pageBreak
```

##### 2. Trigger page of a rule
A navigation or termination rule is evaluated when the respondent **leaves** its *trigger page*:
`triggerPage = max(page of every condition source question)`; if the rule has no conditions, `triggerPage = page of the carrier block`.
This lets a rule be stored on the question it reads ("Employment status → …") or on any other block.

##### 3. Navigation algorithm
```
next(P, answers):
  1. effective = answers restricted to visible questions
  2. if a terminate rule with triggerPage <= P matches            → TERMINATE(rule)
  3. else first matching jump rule with triggerPage == P          → dest = target page / page of target block
       valid only if dest > P and dest <= lastPage               (otherwise ignored)
  4. else dest = P + 1
  5. dest = first renderable page >= dest ; none → END (the survey ends here: Submit)
path(answers):
  cur = first renderable page ; path = [cur]
  loop: r = next(cur) ; END / TERMINATE → stop ; cur = r ; push (guard: stop if cur already in path or > 200 steps)
```
- **Previous** = the page before the current one on `path(answers)`. If the current page is no longer on the path (answers changed) the respondent is moved to the last page of the path that is ≤ the current page.
- **Progress** = `(index of current page in path + 1) / path length`; the path is re-projected after every answer, so the bar always reflects the pages this respondent will actually see (no jumps backwards unless the path itself shortens/lengthens).
- **Last page** = the current page's `next()` is END; its primary button is **Submit**.
- **Loop safety:** jumps are forward-only (`dest > P`), so the path is strictly increasing and finite; the visited-set guard is a second line of defence for corrupted data.
- **Invalid destinations** (deleted target, page out of range, backward jump, empty page) never throw: the rule is ignored (or the empty page skipped) and the respondent continues to the next renderable page. The editor flags them as errors.

##### 4. Worked example (employment status)
| Page | Content | Rules |
|---|---|---|
| 1 | Employment status (Employed / Student / Unemployed) | Employed → skip to page 2 (explicit, optional); Student → skip to page 3; Unemployed → skip to page 4 |
| 2 | Employment details | no conditions → skip to page 4 |
| 3 | Education details | (falls through) |
| 4 | General feedback | – |

| Answer | Path | Progress |
|---|---|---|
| Employed | 1 → 2 → 4 | 1/3 → 2/3 → 3/3 |
| Student | 1 → 3 → 4 | 1/3 → 2/3 → 3/3 |
| Unemployed | 1 → 4 | 1/2 → 2/2 |

Previous from page 4 returns to page 2 (Employed), page 3 (Student) or page 1 (Unemployed). Required questions on pages 2/3 never block a respondent who did not visit them.

##### 5. Termination
###### 5.1 Action
`{ type: 'terminate_survey', title?: string, message?: string }`, stored in any rule. Example: *"Are you above 18 years old?"* — rule: `answer is "No"` → terminate with title "Thank you" and message "This survey is only for adults."

###### 5.2 Respondent behaviour
1. Respondent selects the answer; **nothing happens yet** (they can still change their mind).
2. On **Next / Submit** from the trigger page the flow engine returns TERMINATE.
3. The client calls `POST /api/surveys/respond` with `submissionMode: 'terminated'` (answers so far + `metadata.termination`). The server re-evaluates the rule against the supplied answers; only if a termination rule really matches does it store status `terminated`.
4. The page is replaced by the **termination screen** (themed like the thank-you page, no Previous/Next/Submit). The draft in `localStorage` is marked `terminated` with the message.
5. **Refresh / reopening the link / back button:** the hook reads the draft (and `GET /surveys/respond/session/:id`, authoritative) and shows the termination screen again; the questions cannot be reached. `Previous` does not exist on that screen.
6. If the respondent clears browser storage they start a *new* response session (identity-less public surveys cannot do better); the old response stays `terminated` and a second final submission for it is rejected by the server.

###### 5.3 Server enforcement (authoritative)
| Case | Result |
|---|---|
| `submissionMode:'terminated'` and a termination rule matches the supplied answers (or an unconditional termination rule exists) | 200, `status:'terminated'`, `answers` kept, `metadata.termination = { questionId, actionId, title, message, at }` |
| `submissionMode:'terminated'` but no rule matches | 422 `NO_TERMINATION_RULE` — nothing stored |
| final submit for a response that is already `terminated` | 403 `SURVEY_TERMINATED`, response unchanged |
| final submit whose answers match a conditional termination rule (client tampered with) | response converted to `terminated`, 403 `SURVEY_TERMINATED` |
| final submit for a `submitted` response | 400 `Response has already been submitted` (unchanged) |

Existing data is preserved: terminated responses keep all answers given so far; no other responses are modified. `terminated` is a new value of the existing free-text `status` column — **no migration**.

###### 5.4 Analytics
`terminated` responses are excluded from the Summary aggregates and completed-submission counts, and appear in **Submissions** with a "Terminated" badge (status filter option "Terminated").

###### 5.5 Messages
Per-rule `title` / `message`; defaults: title "Thank you", message "Thank you for your time. Based on your answers you are not eligible to continue this survey." The screen never shows a "Submit" button and never redirects unless the survey's completion redirect is configured (ignored for terminations).

##### 6. Consent question
The Phase 1 demo emulated "Consent = No" with `disable_completion`. With Phase 2 the same survey pattern is: *Do you agree to participate? is "No"* → **terminate survey** (title "No problem", message "You chose not to participate"). `disable_completion` remains available and unchanged.

##### 7. Edge cases covered by tests
| Case | Expected |
|---|---|
| Terminate rule on page 1, answer "No", Next | termination screen, no page 2 |
| Answer changed back to "Yes" before Next | continues normally |
| Refresh on the termination screen | still terminated |
| Terminated + direct API final submit | 403 |
| Jump + terminate on same page | terminate wins |
| Jump to deleted page / backward / page beyond end | ignored, sequential navigation |
| Jump to an empty (all hidden) page | skips to next renderable page |
| Required question on a skipped page | does not block Submit |
| Hidden question with stale answer | not submitted |
| Branching rejoin (example above) | correct path, progress and Previous |
| Two jump rules match | first in survey order wins |

<a id="src-docs-feature-advanced-logic-phase-2-randomization-and-nps-specification"></a>

### 5.5 — Randomization and NPS specification

*Preserved source: former `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/RANDOMIZATION_AND_NPS_SPECIFICATION.md`.*

#### Randomization and NPS Specification

##### Part A — Randomization

###### A.1 Settings (stored in the existing `questions` JSON; no schema change)
| Field | On | Meaning |
|---|---|---|
| `randomizeOptions?: boolean` | Single choice, Dropdown, Multiple choice, Multi-select, Ranking | show the options in a random order per respondent |
| `QuestionOption.fixed?: boolean` | option | the option keeps its position (e.g. "None of the above", "Other") while the others shuffle |
| `randomizationGroup?: string` | any answerable question | questions with the same group key **on the same page** swap places with each other |

Unsupported (documented, deliberately not shuffled): Rating, Linear scale, NPS and Matrix columns (scale order carries meaning); content blocks (headings, text, labels, dividers, images, page breaks, welcome / thank-you) never move.

###### A.2 Semantics
- **Randomize options:** movable options are permuted among the slots they occupy; fixed options keep their index. The "Other (please specify)" free-text row (`allowOther`) always stays last.
- **Randomize questions within a page:** inside each structural page, for every group key `g`, the questions with `randomizationGroup = g` are permuted among *their own slots*; every other block (headings, structural blocks, ungrouped = **fixed-position** questions) stays exactly where it is. Different groups on the same page shuffle independently ("selected question groups").
- Group key `page` is the editor shortcut "Shuffle with the other questions on this page"; keys `A`, `B`, `C` are generic groups.
- Questions never move across pages; page-break positions never change.
- Randomization is applied to **display order only**. Question ids, option ids, stored answers, logic rules and serial numbering by position-in-display are unaffected (serial numbers follow the displayed order so the respondent always sees 1, 2, 3 …).
- Visibility (logic) is evaluated on the original order; a hidden question's slot is simply not displayed.

###### A.3 Determinism and persistence
`order = shuffle(seed = responseId + ':' + scope)` using a seeded PRNG (xmur3 hash → mulberry32).
- Same response id ⇒ same order on refresh, Previous/Next, and after a browser restart (the response id is stored in the draft).
- Different respondents (response ids) get different orders; a new session gets a new order.
- Preview mode (no response id) uses a random per-mount seed.
- The seed is recorded at submission in `metadata.randomization = { seed }` so analytics can re-derive each respondent's order.
- While the response id is not yet available and the survey uses randomization, the respondent view waits (spinner) instead of showing one order and then switching.

###### A.4 Editor
Block options popover → **Randomization** section (answerable blocks only):
- Choice / ranking blocks: **Randomize options** switch; in the inline option list each option has a **Keep position** toggle (pin icon).
- All answerable blocks: **Question order** select — *Fixed position* (default) · *Shuffle with page* · *Group A* · *Group B* · *Group C*.
Helper text explains the rules ("Headings and other blocks stay where they are").

##### Part B — Dedicated NPS question

###### B.1 Type
`QuestionType 'nps'`, `QuestionBlockType 'nps'`, insert-menu entry **Net Promoter Score (NPS)** in *Rating & Ranking*. It is **not** a renamed Linear scale: it has its own renderer, fixed 0–10 domain, categorisation, follow-up, analytics and validation.

###### B.2 Definition
| Field | Default |
|---|---|
| `text` (title) | "How likely are you to recommend us to a friend or colleague?" (editable) |
| `description` | optional hint (editable) |
| `options` | 11 options, `id` = score (`"0"` … `"10"`), `text` = score |
| `scaleLeftLabel` / `scaleRightLabel` | "Not at all likely" / "Extremely likely" (editable) |
| `npsFollowUp` | `{ enabled:false, required:false, promoterPrompt:'What did we do well?', passivePrompt:'What could we do better?', detractorPrompt:'What went wrong, and how can we improve?' }` |

###### B.3 Categories
| Score | Category |
|---|---|
| 9 – 10 | Promoter |
| 7 – 8 | Passive |
| 0 – 6 | Detractor |

`NPS = %promoters − %detractors` (range −100…+100, rounded to an integer) over answered responses.

###### B.4 Answer storage
| Data | Stored as |
|---|---|
| Score | normal answer `{ questionId, value: "7" }` (string of the integer 0–10; same shape as other choice answers, so logic operators `is`, `is any of`, `>`, `<=` … work without special cases) |
| Follow-up text (optional) | answer `{ questionId: "<id>::followup", value: "text" }` |
| Category (convenience copy) | `metadata.nps = { "<id>": { score: 7, category: "passive" } }` written at submit |

###### B.5 Respondent view
Eleven themed buttons 0–10 in one row (wraps to two rows on narrow screens), left/right labels, selected state using the existing primary colours. When a score is chosen and the follow-up is enabled, a textarea appears below with the prompt of the matching category. Required NPS blocks block Next/Submit until a score is selected; a *required follow-up* blocks until text is entered.

###### B.6 Analytics
Summary card for an NPS question shows: responses, **NPS score**, promoters / passives / detractors (count and %), a 0–10 distribution, and the follow-up comments grouped by category. Existing Likert/Linear cards are unchanged.

###### B.7 Logic
NPS score is a number-like source: numeric operators are available. Typical rules: *NPS ≤ 6 → show "What went wrong?"*, *NPS ≥ 9 → skip to the referral page*.

##### Part C — What is explicitly out of scope
Randomizing Matrix rows, Likert/NPS option order, cross-page randomization, weighted/quota randomization, server-side validation of answers, `require_answer` and `calculate` actions, automation rules.

<a id="src-docs-feature-advanced-logic-phase-2-implementation-and-test-plan"></a>

### 5.6 — Implementation and test plan

*Preserved source: former `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/IMPLEMENTATION_AND_TEST_PLAN.md`.*

#### Implementation and Test Plan

##### 1. Architecture

```
Editor (React)                                   Respondent (React)                         Server (Express / Prisma / MySQL)
──────────────                                   ──────────────────                         ──────────────────────────────────
QuestionConditionalLogic  ─┐                     PublicSurvey.tsx                           POST /surveys/respond
QuestionSettingsPopover    ├─ writes ─► Question.logic / randomization / npsFollowUp         submissionMode: 'terminated' | 'partial' | final
QuestionInlineEditor      ─┘   (JSON in Survey.questions, saved with the existing Save)     └─ lib/survey-flow.ts (terminate check)
        │                                                │                                  GET  /surveys/respond/session/:id → status
validateLogicConfiguration  ◄──── shared ────►  survey-flow.ts (pure)                       SurveyResponse.status: draft|partial|submitted|terminated
                                                  ├ buildSurveyPages / resolveNavigation    SurveyResponse.metadata.termination / randomization / nps
                                                  ├ computeNavigationPath (progress, Previous)
                                                  ├ findTermination
                                                  └ getActiveAnswers
                                                randomization.ts (seeded shuffle)
                                                useSurveyResponseLogic (draft + session restore)
```

##### 2. Pure modules (no React) — easy to unit test
| Module | Exports |
|---|---|
| `src/features/survey-response/lib/survey-flow.ts` | `buildSurveyPages`, `getRuleTriggerPage`, `getEffectiveAnswers`, `findTermination`, `resolveNextPage`, `computeNavigationPath`, `getActiveQuestions`, `validateLogicConfiguration`, `DEFAULT_TERMINATION_MESSAGE` |
| `src/features/survey-response/lib/randomization.ts` | `createSeededRandom`, `shuffleWithFixed`, `getRandomizedQuestionOrder`, `applyOptionRandomization`, `usesRandomization` |
| `src/lib/nps.ts` | `getNpsCategory`, `summarizeNps`, `NPS_OPTIONS`, `buildNpsOptions`, `npsFollowUpKey` |
| `server/src/lib/survey-flow.ts` | `evaluateLogicRule`, `findMatchingTermination` |

##### 3. Data / API changes
| Item | Change | Migration |
|---|---|---|
| `Question` JSON | new optional fields: `logic.groups`, action types `terminate_survey` / `jump_to_block`, `randomizeOptions`, `randomizationGroup`, option `fixed`, `npsFollowUp`, types `nps` | none |
| `SurveyResponse.status` | new value `terminated` (column is a free `String`) | none |
| `SurveyResponse.metadata` | `termination`, `randomization`, `nps` keys | none |
| `POST /api/surveys/respond` | new `submissionMode: 'terminated'`; new error codes `SURVEY_TERMINATED` (403), `NO_TERMINATION_RULE` (422) | none |
| `GET /api/surveys/respond/session/:id` | unchanged shape; already returns `status` and `metadata` | none |
| Dashboards / lists | `terminated` excluded from Summary aggregates | none |

No Prisma schema change, therefore no rollback script is needed. Rollback = not deploying the code; stored `terminated` rows remain readable (they are ordinary rows with a different status string and are ignored by the old build's summaries only if filtered — the old build would list them as normal submissions).

##### 4. Implementation order
1. Types + normalization → 2. `survey-flow.ts` + tests → 3. `randomization.ts` + tests → 4. `nps.ts` + renderer + analytics → 5. respondent runtime → 6. server enforcement → 7. editor panels → 8. analytics/submissions → 9. Phase 2 test survey → 10. browser tests + screenshots → 11. documentation.

##### 5. Automated test plan
| Suite | File | Covers |
|---|---|---|
| Operators | `tests/phase2-logic-operators.test.ts` | all 10 operators incl. arrays, empty, numeric edge cases |
| Groups / AND / OR | same | flat AND, flat OR, nested group `A AND (B OR C)`, legacy `conditionOperator` |
| Flow engine | `tests/phase2-survey-flow.test.ts` | pages, trigger page, skip to page / block, forward-only, invalid targets, empty pages, loops, termination priority, progress, Previous, active questions, required-field scoping |
| Config validation | same | every issue in [ADVANCED_LOGIC_SPECIFICATION](#src-docs-feature-advanced-logic-phase-2-advanced-logic-specification) §5 |
| Randomization | `tests/phase2-randomization.test.ts` | determinism per seed, difference across seeds, fixed options, groups, content blocks fixed, ids unchanged, answers unaffected |
| NPS | `tests/phase2-nps.test.ts` | categories 0–10, NPS score maths, follow-up key, validation, normalization round-trip |
| Normalization | `tests/phase2-normalization.test.ts` | new fields survive `normalizeQuestion` |
| Frontend ↔ server parity | `tests/phase2-flow-parity.test.ts` | same fixtures through both evaluators |
| UI rendering (SSR) | `tests/phase2-ui.test.tsx` | NPS renderer, termination page, logic panel strings |
| Server | `server/tests/phase2-termination.test.ts` | terminated mode, 422 / 403 paths, no data loss, submitted rows unchanged |
| Regression | existing suite (Phase 0/1 tests) | unchanged results except the two pre-existing failures |

Pre-existing failures (before Phase 2): `tests/question-inline-editor.test.tsx` and `tests/responses-layout.test.tsx` (1 test each) — reported separately.

##### 6. Real-application test plan (local backend + MySQL + browser)
Test survey: **"Phase 2 – Advanced Logic Test Survey"**, created through the REST API with the signed-in browser session (no credentials stored), published locally. The Phase 1 demo survey is not modified.

| # | Scenario | Evidence |
|---|---|---|
| T1 | Age gate: "Are you above 18?" = No → Next → termination screen; stored `terminated` | screenshot + API |
| T2 | Same session, refresh → still terminated; direct API final submit → 403 | API |
| T3 | Consent = No → terminates; Consent = Yes → continues | screenshot |
| T4 | Show / hide conditional block | screenshot |
| T5 | AND rule; OR rule; nested group | respondent runs |
| T6 | Numeric rule (years > 5; NPS ≤ 6) | respondent runs |
| T7 | Employment branching (Employed / Student / Unemployed), three paths | screenshots, stored answers |
| T8 | Previous after branching | step log |
| T9 | Required question on skipped page does not block submit | submit succeeds |
| T10 | Randomized options / questions: order differs between two respondents, stays after refresh and Previous | DOM order logs, screenshots |
| T11 | NPS: scores 3 / 8 / 10 give detractor / passive / promoter, follow-up prompts, stored answer + metadata | API |
| T12 | Validation errors visible (required, invalid email, NPS required) | screenshot |
| T13 | Logic survives editor Save → reload (rules, groups, actions) | editor screenshot, API |
| T14 | AND/OR logic configuration in the editor | screenshot |
| T15 | Desktop and mobile (390 px) respondent runs | screenshots |
| T16 | Phase 1 demo survey regression: navigation, validation, previous submit protection | log |
| T17 | No duplicate answer records / no extra response rows per session | API row count |
| T18 | Successful completion | screenshot + API |

##### 7. Status vocabulary
PASS (executed and observed) · FAIL · PARTIALLY SUPPORTED · NOT TESTED · NOT DEPLOYED (production).

##### 8. Actual vs planned (recorded after implementation)
| Planned | Actual |
|---|---|
| `tests/phase2-flow-parity.test.ts` | Not created. Frontend/server parity is covered by `server/tests/survey-termination.test.ts` plus real-API tamper checks (T-API below). |
| `server/tests/phase2-termination.test.ts` | Implemented as `server/tests/survey-termination.test.ts` (Prisma mocked, like the other server tests). |
| `getRandomizedQuestionOrder`, `findMatchingTermination`, `NPS_OPTIONS` | Implemented under the names `applyQuestionOrderRandomization` / `applyRandomization`, `findServerTermination`, `buildNpsOptions`. |
| Rules attach to any block | A rule is evaluated per **carrier block** (one `logic` object per block). Page-level rules are expressed on a block of the trigger page; a block with no conditions fires unconditionally when its page is left. |
| `terminated` excluded from Summary aggregates | Done through an opt-in server flag `GET /surveys/:id/responses?includeTerminated=true` (default list unchanged) and a status filter in the editor. |
| – | Added `tests/phase2-response-mapper.test.ts` after the real-browser run exposed that `dbSurveyResponseToSurveyResponse` dropped `status` (see summary, defects fixed). |


## 6. Phase 3 integration and compatibility results

Phase 3 adapted every consumer of response data (summary counts, submissions, CSV incl. escaping and formula-injection protection, NPS export, insights, notifications, bulk delete) to the new statuses and answer shapes, and proved legacy-survey compatibility. Eight authenticated browser checks remain BLOCKED (section 8.3). Preserved documents:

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
See [LEGACY_COMPATIBILITY_AUDIT](#src-docs-feature-integration-phase-3-legacy-compatibility-audit). Two intentional behaviour changes for old surveys: a legacy forward `jump_to_page` now jumps (L1), and a jump / terminate rule without conditions now applies to everyone (L3, flagged in the editor). Everything else is unchanged. Production surveys could not be inspected.

##### 4. CSV behaviour
Completed responses only; four columns unchanged; quotes doubled; formula-leading values prefixed with `'`; NPS blocks add Promoters / Passives / Detractors / NPS-score rows; terminated respondents never appear (checked on real rows: the “Screen me out” answers and the 500-cup answers are absent). The real file download in the signed-in UI was BLOCKED.

##### 5. Automation / webhook behaviour
Automation and webhook rules are stored configuration only – no client or server code executes them for any status, so a terminated response cannot trigger one. E-mail notifications fire only for `submitted` (a terminated or tampered-then-terminated response sends nothing). There is intentionally no termination event for webhooks. Details: [EXPORT_AND_AUTOMATION_AUDIT](#src-docs-feature-integration-phase-3-export-and-automation-audit).

##### 6. NPS and randomization browser results
NPS-A (0, 7, 8, 9, 10) → NPS **20**; NPS-B (0, 6, 7, 9, 10) → NPS **0**. Two isolated browsers received different group orders (Echo-Delta-Charlie-Alpha-Bravo vs Bravo-Delta-Charlie-Echo-Alpha); fixed items and the “Other” option kept their place; the order was identical after refresh. Details: [NPS_AND_RANDOMIZATION_TEST_REPORT](#src-docs-feature-integration-phase-3-nps-and-randomization-test-report).

##### 7. API / DB verification
Responses stored with `status` `submitted` / `terminated`, `metadata.nps`, `metadata.termination`, `metadata.randomization.seed`; tamper requests → 403 / 422 / 400; replay of a terminated response → 403; read-only DB inspection only; no schema change.

##### 8. Desktop and mobile
Desktop and 390 px: termination, NPS follow-up, randomized group pass with no horizontal overflow. Signed-in Answers area on either size: BLOCKED.

##### 9. Bugs found and fixed
C1 terminated-only survey empty page; C2 wrong “last received”; C3 CSV escaping / injection / NPS rows; D1 terminated rows could not be deleted; D2 terminated counted as drop-off; A2 silent no-condition rules (warning). See [INTEGRATION_TEST_REPORT](#src-docs-feature-integration-phase-3-integration-test-report) §9.

##### 10. Remaining limitations
* Signed-in browser verification BLOCKED (see above) – needs the user to sign in.
* Server does not enforce required fields / strip answers of skipped pages (only termination is verified).
* The completion-rate helper and `overview.terminated` exist but are not displayed.
* New frontend + old backend: `form_terminate` gets HTTP 400, ignored by the client → deploy the server first.
* No webhook execution exists; no termination event.
* Pre-existing failing tests and type/lint errors remain (3 tests, 99 `tsc` errors, 46 eslint errors).
* Production data and production backend version remain unverifiable from the repository.

##### 11. Files created / modified (Phase 3 only)

Created: `docs/FEATURE_INTEGRATION_PHASE_3/*` (6 Markdown files, `PHASE_3_VISUAL_GUIDE.html`, 6 screenshots), [PROJECT_PHASE_TRACKER](#src-docs-project-phase-tracker), `scripts/demo/build-phase3-test-surveys.mjs`, `src/features/survey-editor/lib/response-populations.ts`, `tests/phase3-flow-parity.test.ts`, `tests/phase3-legacy-compat.test.ts`, `tests/phase3-terminated-consumers.test.tsx`, `server/tests/phase3-terminated-consumers.test.ts`.

Modified: `server/src/controllers/survey.ts` (delete), `server/src/controllers/survey-insights.ts`, `server/src/validators/survey-insights.ts`, `src/features/survey-response/lib/insights-client.ts`, `src/features/survey-response/pages/PublicSurvey.tsx` (one tracking call), `src/features/survey-response/lib/survey-flow.ts` (warning), `src/features/survey-editor/components/SummaryCard.tsx`, `NoResponsesView.tsx`, `AnswersTab.tsx`, `src/features/survey-editor/hooks/useAnswersTab.ts`, `src/features/survey-editor/lib/CSVExporter.ts`.

##### 12. Screenshots
`docs/FEATURE_INTEGRATION_PHASE_3/screenshots/` – no e-mails, tokens or credentials are visible in any image.

##### 13. Tracker
[PROJECT_PHASE_TRACKER](#src-docs-project-phase-tracker).

##### 14. Full test suite results
Frontend 306 pass / 2 fail (pre-existing); server 127 pass / 1 fail (pre-existing); 86 new Phase 3 tests all pass; `tsc` 99 (unchanged, pre-existing) frontend / 0 server; eslint 68 problems pre-existing, none in Phase 3 files; frontend and server builds succeed.

##### 15. Local vs production
**Local:** implemented and tested as listed. **Production:** NOT DEPLOYED, production database not accessed, no commit, no push. Phase 4 (staging / QA / release readiness) has not started.

<a id="src-docs-feature-integration-phase-3-phase-3-master-plan"></a>

### 6.2 — Phase 3 master plan

*Preserved source: former `docs/FEATURE_INTEGRATION_PHASE_3/PHASE_3_MASTER_PLAN.md`.*

#### Phase 3 — Master Plan (Integration, Compatibility & Edge-Case Hardening)

Written **before any Phase 3 code change**, after a read-only audit of the repository, the Phase 0–2 documentation and the local database (structure only, no response data read).

##### 1. Starting point (verified)

* Working tree = Phase 0–2 changes, uncommitted. No Prisma schema change in any phase so far.
* Local services: API `:3011`, Vite `:8080`, local MySQL. Production is not touched in this phase.
* Known pre-existing failures: `tests/question-inline-editor.test.tsx`, `tests/responses-layout.test.tsx`, `server/tests/config.test.ts`.

##### 2. Audit findings that drive the plan

| # | Finding | Evidence | Action |
|---|---|---|---|
| A1 | `jump_to_page` existed in the editor at `HEAD` but **no runtime executed it** (only the never-called `automation-rules.ts`). Phase 2 now executes it. Old surveys that contain such rules change behaviour. | `git grep jump_to_page HEAD` | Document as the main legacy risk; keep rules untouched; add editor warning for rules without conditions; unit-test all legacy shapes |
| A2 | At `HEAD` a rule with **no conditions** was inert for every action. Phase 2 navigation/termination rules with no conditions apply to everyone. | `isLogicEnabled` at `HEAD` vs `isLogicRuleActive` | Keep (it is a Phase 2 feature, used by the Phase 2 test survey); add an editor **warning** and document |
| A3 | Local DB scan (7 surveys): only the Phase 2 test survey contains `jump_to_page` (4, all valid, forward); 5 surveys have no logic at all; none uses legacy `conditionalLogic`. | read-only API scan | Fixtures for the legacy shapes are unit-tested instead |
| B1 | Server-side termination check (`findServerTermination`) is a hand-written mirror of the client engine → drift risk. | code | Client/server **parity test** |
| B2 | Server does not enforce required fields or strip answers from skipped pages. | `submitResponse` | Document; no new blocking behaviour (a hidden/skipped required question can never block a submission) |
| C1 | Answers tab: Submissions view only shows when `completedResponses.length > 0`, so a survey with only terminated responses shows an empty state. | `AnswersTab.tsx` | Fix |
| C2 | `SummaryCard` “last received” uses the *oldest* response of a desc-sorted list. | `SummaryCard.tsx` | Fix + show terminated count |
| C3 | CSV: quotes not escaped, no formula-injection guard, NPS has no summary rows. | `CSVExporter.ts` | Harden, keep format backward compatible |
| C4 | CSV and analytics use `completedResponses` (submitted/partial, never terminated/draft); Submissions table uses non-draft rows incl. terminated. | `useAnswersTab.ts` | Verify + tests |
| D1 | Bulk delete (`deleteResponses`) only deletes `submitted`, so terminated rows can never be removed from the UI. | `survey.ts` | Include `terminated` |
| D2 | Insights: submissions count = `submitted` only (correct), but a terminated session counts as a **drop-off** and can be inferred as a “completed” session. | `survey-insights.ts` | Add `form_terminate` event (column is a plain string: no migration), exclude from drop-off |
| D3 | E-mail notifications only fire for `status === 'submitted'`. Duplicate protection and access limits count `submitted` only. | `survey-notifications.ts`, `duplicate-protection.ts` | Verify with tests |
| D4 | Webhook / automation rules are **configuration only**; nothing executes them anywhere (client or server). | grep | Document exactly; no webhook can fire for any response status |
| D5 | Retention clean-up and account data export include every status (intentional: it is the owner's data). | code | Document |

##### 3. Work packages

1. **Legacy compatibility** — audit (this plan + [LEGACY_COMPATIBILITY_AUDIT](#src-docs-feature-integration-phase-3-legacy-compatibility-audit)), fixtures, unit tests, editor warning.
2. **Terminated consumers** — fixes C1–C3, D1, D2 + tests; documented per consumer in [EXPORT_AND_AUTOMATION_AUDIT](#src-docs-feature-integration-phase-3-export-and-automation-audit).
3. **Parity test** client vs server termination.
4. **Phase 3 test survey** created through the real API (never touching the Phase 1/2 surveys).
5. **Browser verification** — NPS (0, 7, 8, 9, 10, follow-ups, edit/reload, CSV), randomization with two isolated browser sessions, skip/termination edge cases, Answers audit, desktop + 390 px.
6. **API-level** tampering / duplicate tests with real requests.
7. **Regression** — full frontend + server suites, `tsc`, lint, build; failures classified pre-existing / new / fixed / remaining.
8. **Docs** — the six Markdown files, visual guide, screenshots, tracker update.

##### 4. Out of scope / guardrails

No schema migration, no UI redesign, no new features beyond the consistency fixes above, no commit/push/deploy, no production access, no deletion of existing surveys or responses. Any schema-affecting finding is reported and waits for approval.

##### 5. Outcome

See [PHASE_3_SUMMARY](#src-docs-feature-integration-phase-3-phase-3-summary). All work packages were executed except the signed-in browser parts of package 5 (Answers tab, CSV download, NPS editor edit/reload), which are BLOCKED because no login was available; they are recorded as such, not as passed.

<a id="src-docs-feature-integration-phase-3-integration-test-report"></a>

### 6.3 — Integration test report

*Preserved source: former `docs/FEATURE_INTEGRATION_PHASE_3/INTEGRATION_TEST_REPORT.md`.*

#### Integration Test Report (Phase 3)

Environment: local only. Frontend `:8080` (Vite), API `:3011` (Express + Prisma), local MySQL. Browsers: the Cursor in-app browser (desktop and a 390 × 844 emulated phone) and an isolated Playwright browser. Production was **not** contacted and its database was **not** accessed. Nothing was committed, pushed or deployed.

Labels: **PASS** · **FAIL** · **PARTIALLY SUPPORTED** · **NOT TESTED** · **BLOCKED**. “Unit” = automated test; “Browser” = executed against the real local app; “DB” = row inspected in the local database; “Real API” = real HTTP request to the local API.

##### 1. Test data

* Separate Phase 3 surveys (never the Phase 1 / Phase 2 surveys): *NPS Test* (`7NfHRbzPYsA`) and *Randomization & Flow Test* (`0kG4QaGRMVs`), created via the real API. All respondents fictional.
* Response rows of the flow survey now: 6 `submitted`, 5 `terminated` (plus drafts that are never listed).
* Existing Phase 1 / 2 demo surveys and their responses were not modified.

##### 2. Skip and termination edge cases (frontend and server)

| # | Case | Evidence | Result |
|---|---|---|---|
| 1 | Forward skip to a **question** (ROUTE = “Skip to the final questions” → `TARGET`) | Browser + DB: stored answers contain ROUTE and TARGET only; the skipped `NUM`/`MULTI` questions are absent | PASS |
| 2 | Forward skip to a **page** | Unit (`survey-flow`, Phase 2 + 3) and Phase 2 browser run | PASS |
| 3 | Multiple rules on one page, AND / OR / condition groups | Unit; Phase 2 browser run | PASS |
| 4 | Operators `is empty`, `is not empty`, `>`, `>=`, `<`, `<=` | Unit; numeric `>100` verified in the browser (cups = 500 → terminated) and by real API | PASS |
| 5 | Hidden **required** question never blocks Next / Submit | Unit; the required `TARGET` question is reached only through the skip and the respondent could submit | PASS |
| 6 | Skipped question with an existing answer → answer not submitted | Unit (`getSubmittableAnswers`); DB response 2 has no `NUM` answer | PASS |
| 7 | Previous after branching follows the path actually taken | Unit; Phase 2 browser run | PASS |
| 8 | Refresh after branching / after termination | Browser: the termination end screen is restored after refresh (no Next/Submit); the same draft response id and order are restored after refresh | PASS |
| 9 | Termination from a choice (“Screen me out”) – desktop and 390 px | Browser + DB: `status = terminated`, `metadata.termination.title = “Screened out”` | PASS |
| 10 | Termination from a number (> 100 cups) | Browser + DB: `terminated`, title “Too many cups” | PASS |
| 11 | A terminated response is never a normal completed response | DB: status `terminated`; not in Summary, CSV, NPS, notifications (§4) | PASS |

##### 3. API tampering and duplicate submissions (Real API, local server)

| # | Request | Expected | Actual | Result |
|---|---|---|---|---|
| T1 | Re-submit an already terminated response with non-matching answers | rejected | **403** `SURVEY_TERMINATED` | PASS |
| T2 | New session, claim `submissionMode: terminated` with answers that match no rule | rejected | **422** `NO_TERMINATION_RULE` | PASS |
| T3 | Normal final submit whose answers must terminate (cups = 500) | not stored as submitted | **403** `SURVEY_TERMINATED`; row stored as `terminated` | PASS |
| T4 | Same response again with clean answers after it was terminated | rejected | **403** `SURVEY_TERMINATED` | PASS |
| T5 | Clean final submit | accepted | **201**, `status = submitted` | PASS |
| T6 | Duplicate final submit of the same response | rejected | **400** | PASS |

The public write endpoints are rate limited (30 requests / 5 minutes / IP). During the run the limit returned **429**; the local API was restarted to reset the in-memory counter and the requests were repeated – this is expected protection, not a defect.

##### 4. Counters and populations (real application functions on real DB rows)

Flow survey (11 non-draft rows):

| Counter | Value | Correct population? |
|---|---|---|
| Rows in Submissions table | 11 | submitted + terminated |
| Completed (Summary, charts, CSV, NPS) | 6 | submitted only |
| Terminated | 5 | shown in the Submissions table with a Terminated status; “screened out” line in the Summary |
| Partial / draft | 0 / never listed | – |
| Completion rate helper | 54.5 % (6 ÷ 11) | terminated lowers it, never raises it (helper; not shown in the UI) |

CSV produced by `buildResponsesCsv` from those rows contains **no** answer of any terminated respondent: `ROUTE` shows `Normal 5` + `Skip to the final questions 1` and no “Screen me out”; `NUM` shows only `20 ×3` and `50 ×2`, not the `500` of the screened-out respondents. PASS.

NPS survey: see [NPS_AND_RANDOMIZATION_TEST_REPORT](#src-docs-feature-integration-phase-3-nps-and-randomization-test-report) (NPS-A 20, NPS-B 0, matching the hand calculation).

##### 5. Consumers of terminated responses

See [EXPORT_AND_AUTOMATION_AUDIT](#src-docs-feature-integration-phase-3-export-and-automation-audit): 19 consumers, each with its behaviour and evidence (unit / server test, real API, or code reading). One row (individual submission detail / download) was not exercised in a signed-in browser.

##### 6. Desktop and mobile

| Check | Desktop | 390 px mobile |
|---|---|---|
| Termination end screen | PASS (`01-termination-screen-desktop.png`) | PASS (`05-termination-mobile.png`) |
| NPS passive follow-up | PASS (`02-…desktop.png`) | PASS (`03-…mobile.png`, 0–10 wraps to two rows, no horizontal overflow) |
| Randomized group | PASS (two sessions, see NPS/randomization report) | PASS (`04-randomized-group-mobile.png`) |
| Required NPS follow-up blocks Next | PASS (`06-…desktop.png`) | not separately recorded |
| Signed-in Answers tab, Submissions table, filters, sorting, pagination, empty states, CSV download | **BLOCKED** | **BLOCKED** |

##### 7. Blocked / not tested (honest list)

The signed-in browser session was lost after the local API had to be restarted to reset the rate limiter; the account password is not available to the agent and no token was forged. Therefore these were **not executed in a browser**:

* Answers tab visual check: Summary counters, NPS card, Submissions table with the Terminated badge, filter / sort / pagination / empty states – verified instead by the Phase 3 server-side-rendered component tests (Summary card, Submissions table, empty states) and by running the real processing functions on the real database rows (§4).
* Real CSV download in the browser – the file content was produced by the same function the button calls (§4).
* Editing an existing NPS question in the editor, save and reload – **BLOCKED**.
* The new editor warning for rules without conditions – covered by a unit test (`validateLogicConfiguration`); not seen in the editor UI.
* Webhook / automation execution – there is nothing to execute (configuration only).

##### 8. Regression – full suites

| Check | Result | Classification |
|---|---|---|
| Frontend `vitest` | **306 passed / 2 failed** (308) | the 2 failures are pre-existing: `question-inline-editor`, `responses-layout` (expects `max-w-6xl`, the layout uses `max-w-none`). Unchanged by Phases 2–3 |
| Server `vitest` | **127 passed / 1 failed** (128) | pre-existing: `config.test.ts` (expects only `https://app.example.com`, config also adds `https://open-survey-builder.vercel.app`). Unchanged |
| New Phase 3 tests | frontend **72** (3 files: legacy 35, consumers 31, parity 6) + server **14** = **86, all PASS** | new, passing |
| Phase 1 and Phase 2 tests | all still pass (they are part of the 306 / 127) | no regression |
| `tsc` frontend | 99 errors | same count as before Phase 3 – all pre-existing (type-inference problems in untouched code paths such as `PublicSurvey.tsx` line 112 / 593, `AnswersTab.tsx` line 270, `CustomDomainRoutePage.tsx`) |
| `tsc` server | 0 errors | clean |
| `eslint` (whole repo) | 68 problems (46 errors, 22 warnings) | pre-existing, in unrelated files. The files created or changed in Phase 3 have **no** lint findings |
| `vite build` / server `tsc` build | both succeed | – |

No failing test was hidden, deleted, skipped or weakened. Fixed in this phase: none of the three pre-existing failures (out of scope; they predate Phase 0 and are listed for Phase 4). Remaining: those three.

##### 9. Bugs found and fixed in Phase 3

| # | Bug | Fix |
|---|---|---|
| C1 | A survey with only terminated responses showed an empty page and hid the Submissions table | Table shows whenever there are non-draft rows; explanatory empty state |
| C2 | “Last received” used the *oldest* response | uses the newest; terminated count shown separately |
| C3 | CSV: quotes not escaped, formula injection possible, NPS had no summary | hardened + NPS summary rows |
| D1 | Terminated rows could never be bulk-deleted | delete covers `submitted` and `terminated` (never drafts) |
| D2 | A terminated respondent counted as a drop-off in form insights and could be inferred as “completed” | new `form_terminate` event, excluded from drop-off |
| A2 | Rules that jump / terminate without conditions apply to everyone, silently | editor warning added (rule untouched) |

Test-authoring mistakes fixed along the way (not product bugs): a wrong expected NPS value in my own test, and a wrong expected status for the tampered-submit server test (the real, correct behaviour is 403).

<a id="src-docs-feature-integration-phase-3-nps-and-randomization-test-report"></a>

### 6.4 — NPS and randomization test report

*Preserved source: former `docs/FEATURE_INTEGRATION_PHASE_3/NPS_AND_RANDOMIZATION_TEST_REPORT.md`.*

#### NPS & Randomization Test Report (Phase 3)

Result labels: **PASS** / **FAIL** / **PARTIALLY SUPPORTED** / **NOT TESTED** / **BLOCKED**. Only things that were actually executed are marked PASS. All respondents are fictional. Everything ran on the local app, the local API and the local MySQL database. The Phase 1 and Phase 2 surveys and their responses were not touched.

##### 1. Test surveys (separate from earlier phases)

Both were created through the real REST API by `scripts/demo/build-phase3-test-surveys.mjs` (no mock data).

| Survey | Public code | Purpose |
|---|---|---|
| Phase 3 – NPS Test | `7NfHRbzPYsA` | two NPS questions: **NPS-A** with *required* category follow-ups, **NPS-B** with *optional* ones |
| Phase 3 – Randomization & Flow Test | `0kG4QaGRMVs` | randomized group of 5 questions with fixed items before/inside/after, skip rules, termination, edge cases |

##### 2. NPS

###### 2.1 Respondent flow (browser, desktop; five respondents, each answering both NPS questions)

| Score | Category shown by the app | NPS-A follow-up (required) | NPS-B follow-up (optional) | Result |
|---|---|---|---|---|
| 0 | detractor | required prompt “A-DETRACTOR…” answered | optional, answered | PASS |
| 6 | detractor | – | optional, left empty, submit allowed | PASS |
| 7 | passive | required prompt “A-PASSIVE: what would make it a 9 or 10?” shown and answered | optional, left empty, submit allowed | PASS |
| 8 | passive | required prompt answered | – | PASS |
| 9 | promoter | required prompt answered | optional, answered | PASS |
| 10 | promoter | required prompt answered | optional, left empty | PASS |

Boundaries 6 → detractor and 7 → passive, 8 → passive and 9 → promoter were exercised with real clicks; the category is stored in the response metadata (below). The required follow-up is shown only after a score is chosen. **Empty required follow-up blocks Next** – executed in the browser with score 7 on NPS-A: the page stays on page 1 and the message “Please fix this page before continuing – NPS-A … — Please tell us why you chose this score.” appears (`06-nps-required-followup-validation-desktop.png`). PASS. For NPS-B (optional) an empty follow-up never blocks (three responses were stored without one).

###### 2.2 Database (read-only inspection of the stored rows)

Every response is `status = submitted`; `answers` contains the score under the question id and the follow-up under `<questionId>::followup`; `metadata.nps[questionId] = { score, category }`.

| Response | NPS-A score → category | NPS-B score → category |
|---|---|---|
| 1 | 0 → detractor (+ follow-up) | 7 → passive |
| 2 | 7 → passive (+ follow-up) | 9 → promoter (+ follow-up) |
| 3 | 8 → passive (+ follow-up) | 10 → promoter |
| 4 | 9 → promoter (+ follow-up) | 0 → detractor (+ follow-up) |
| 5 | 10 → promoter (+ follow-up) | 6 → detractor |

One extra row is `draft` (an opened survey without answers) – never listed or counted.

###### 2.3 Analytics and CSV – computed by the real application code on the real database rows

The real `processResponses` and `buildResponsesCsv` functions of the app were run (read-only, via `tsx`) on the stored rows of the NPS survey:

| | Total | Promoters (9-10) | Passives (7-8) | Detractors (0-6) | NPS = %P − %D | Expected | Result |
|---|---|---|---|---|---|---|---|
| NPS-A (0, 7, 8, 9, 10) | 5 | 2 (40 %) | 2 (40 %) | 1 (20 %) | **20** | 40 − 20 = 20 | PASS |
| NPS-B (0, 6, 7, 9, 10) | 5 | 2 (40 %) | 1 (20 %) | 2 (40 %) | **0** | 40 − 40 = 0 | PASS |

The score is `round((promoters − detractors) / total × 100)`. Displayed category percentages are rounded one by one, so with uneven totals the displayed %P − %D can differ from the score by 1 (documented, not a bug).

CSV rows produced for NPS-A (same function the Export button calls):

```
"NPS-A: …","Promoters (9-10)",2,40%
"NPS-A: …","Passives (7-8)",2,40%
"NPS-A: …","Detractors (0-6)",1,20%
"NPS-A: …","NPS score (%promoters - %detractors)",5,20
```

PASS (function output on real data). The actual file download from the signed-in Answers tab was **BLOCKED** (see §5).

###### 2.4 Editor

| Check | Result |
|---|---|
| Existing NPS question edit → save → reload keeps the configuration | **BLOCKED** – the browser session for the signed-in editor was lost after the local API had to be restarted (to reset the 30-request rate limiter) and no credentials were available; no token was forged |
| NPS configuration is stored and read back by the API (the same fields were read by the public page and the respondent app rendered the three prompts and `required` flag from them) | PASS (indirect) |
| Phase 2: NPS settings UI in the editor | was **NOT TESTED** in Phase 2 and is still **NOT TESTED** in a browser |

##### 3. Randomization – two live sessions

Session A = the Cursor in-app browser; session B = a separate, isolated Playwright browser (own cookies / localStorage), same survey, same time.

| Check | Session A | Session B | Result |
|---|---|---|---|
| Order of the randomized group | Echo, Delta, Charlie, Alpha, Bravo | Bravo, Delta, Charlie, Echo, Alpha | PASS – different respondents get different orders |
| Fixed items | `FIXED-FIRST` first; `FIXED-NOTE`, `FIXED-LAST` after the group | identical positions | PASS |
| Randomized options | “Other (fixed last)” stays last in both | `Three, Two, One, Other (fixed last)` | PASS |
| Stable after refresh (B reloaded, same response id `73faf368…`) | – | identical order and option order | PASS |
| Stable after Previous | covered by the unit/flow tests (seed = response id, order is a pure function of the seed); not re-recorded in a separate browser run | | PASS (unit) |
| Group, content block, fixed items keep their position | PASS (unit + both orders above) | | PASS |
| Answers tied to the correct question ids | Stored answers use question ids; the analytics grouped them under the right questions (e.g. `RAND-Echo` → “Two”, `RAND-Alpha` → “Two” / “One”) | | PASS |
| Randomization seed stored | `metadata.randomization.seed` – six browser-created responses (desktop and mobile) stored six different seeds; responses created directly through the API have no seed because no browser rendered the survey | | PASS |
| Exports and analytics unaffected by the shown order | CSV/analytics order follows the editor order, not the respondent order | | PASS |
| 390 px mobile | randomized group renders (`04-randomized-group-mobile.png`), no horizontal overflow | | PASS |

##### 4. Mobile (390 px) – NPS

NPS passive follow-up at 390 px: the 0–10 buttons wrap into two rows (0–5, 6–10), the required follow-up appears below, no horizontal overflow (`scrollWidth` = viewport width). PASS. Screenshot `03-nps-passive-followup-mobile.png`.

##### 5. Not verified

* Signed-in Answers tab (visual NPS card, filters, sorting) and real CSV download in a browser – BLOCKED (no login).
* NPS editor save/reload – BLOCKED.

<a id="src-docs-feature-integration-phase-3-export-and-automation-audit"></a>

### 6.5 — Export and automation audit

*Preserved source: former `docs/FEATURE_INTEGRATION_PHASE_3/EXPORT_AND_AUTOMATION_AUDIT.md`.*

#### Export, Analytics & Automation Audit — Terminated Responses (Phase 3)

A **terminated** response is a respondent who was screened out by a `terminate_survey` rule. It is stored in the existing `SurveyResponse.status` string column as `terminated` (no schema change). This document states, for every consumer of responses, what happens to such a row. Evidence = code read + automated test + real API/DB check, as marked.

##### 1. Populations

| Population | Statuses | Used by |
|---|---|---|
| **Completed** | `submitted`, `partial`, legacy rows without status | Summary, question analytics, NPS, CSV |
| **Submission rows** | everything except `draft` (so also `terminated`) | Submissions table |
| **Submitted only** | `submitted` | notifications, duplicate protection, response limits, `GET /responses` default, insights “submissions” |
| **All** | every status | retention clean-up, account data export |

`draft` rows (a respondent who opened the survey) are never listed by the API and never counted.

##### 2. Behaviour per consumer

| # | Consumer | Behaviour for a terminated response | Change in Phase 3 | Evidence |
|---|---|---|---|---|
| 1 | **Summary counters** (“N total”) | Not counted. A separate “N screened out” line appears only when N > 0 | new line (`data-testid="summary-terminated-count"`) | unit test PASS |
| 2 | **Last received** date | Newest completed response (was: the *oldest*, a latent bug) | fixed | unit test PASS |
| 3 | **Completion rate** | Completed ÷ (completed + terminated); a screened-out respondent cannot raise it. Implemented as the helper `countResponses`; the current UI does not show this number | helper added | unit test PASS (**not displayed in the UI**) |
| 4 | **Question analytics / charts** | Computed from the completed population only | none | unit test PASS |
| 5 | **NPS analytics** | Excluded. NPS = round(%promoters − %detractors) over completed responses. A test proves that including terminated rows would change the score | none | unit test PASS; DB-verified values in [NPS_AND_RANDOMIZATION_TEST_REPORT](#src-docs-feature-integration-phase-3-nps-and-randomization-test-report) |
| 6 | **Submissions table** | Listed with a clear **Terminated** badge; completed rows stay “Submitted” | mapper fix was Phase 2; terminated-only survey no longer shows an empty page | unit test PASS |
| 7 | **Empty state, terminated only** | “No completed responses yet. N respondent(s) … screened out … listed under Submissions.” and Export is disabled | new | unit test PASS |
| 8 | **CSV export** | Contains **no** terminated data (completed population). Format unchanged: same four columns; an NPS block is appended (see §3) | hardened, see §3 | unit test PASS |
| 9 | **Individual submission download / response detail** | Same pipeline as the Submissions table: terminated rows can be opened and are marked Terminated | none | code read; not separately exercised in a signed-in browser (**NOT TESTED**) |
| 10 | **API `GET /surveys/:id/responses`** | Default: `submitted` only (existing integrations unchanged). `?includeTerminated=true` adds terminated rows. Partial/draft are never returned | none (Phase 2) | server test PASS |
| 11 | **Form insights** — views / starts | A terminated respondent still counts as a view and a start | none | server test PASS |
| 12 | **Form insights** — submissions / conversion | Not a submission, so conversion is not inflated | none | server test PASS |
| 13 | **Form insights** — drop-off | A terminated respondent is **no longer a drop-off** and cannot be inferred as “completed”. New event `form_terminate` is sent by the respondent app after the server accepted the termination; `overview.terminated` is returned by the API (the UI does not display it yet) | **new** (`form_terminate`; the event column is a plain string, no migration) | server test PASS |
| 14 | **E-mail notifications** | Not sent – they only fire for `status === 'submitted'`. A tampered final submit that must terminate is stored as terminated and also sends nothing | none | server test PASS |
| 15 | **Automation rules / webhooks** | Rules are stored configuration only; **nothing in the client or server executes them for any response status**. A terminated response can therefore never fire a webhook “as a success”. There is **no** termination event for webhooks (support would be a new feature and is deliberately not added) | none | code search (no executor), documented |
| 16 | **Duplicate protection / access limits / response limit** | Count `submitted` (or submitted/partial/draft when configured) only. A screened-out respondent does not use up a response and is not a “duplicate” of a later attempt | none | server test PASS |
| 17 | **Respondent resubmission** | A terminated response cannot be resubmitted as a normal one (403 `SURVEY_TERMINATED`) | none (Phase 2) | real API PASS, see [INTEGRATION_TEST_REPORT](#src-docs-feature-integration-phase-3-integration-test-report) |
| 18 | **Bulk delete / data erasure** | Terminated rows are now deletable (previously only `submitted`, so they could never be removed from the UI). Soft delete never touches drafts | **fixed** | server test PASS |
| 19 | **Retention clean-up, account export** | Include every status (the owner’s data). Intentional | none | code read |

Backward compatibility: no existing API response shape changed; the only additions are the optional `terminated` field in the insights overview, the optional `form_terminate` event type, and the existing opt-in `includeTerminated` query flag. Mixed-version note: a **new frontend talking to an old backend** gets HTTP 400 for the unknown `form_terminate` event; the client ignores insight errors, so respondents are not affected, but the drop-off figure would stay as before. Deploy the server first.

##### 3. CSV format

Header: `Question,Answer,Count,Percentage` (four columns; the file always ends with a newline).

Hardening (all in `src/features/survey-editor/lib/CSVExporter.ts`, covered by tests):

* quotes are doubled, commas / newlines are kept inside quoted fields;
* a value beginning with `=`, `+`, `-`, `@` (or tab / CR) is prefixed with `'` so a spreadsheet cannot execute it (formula injection);
* NPS summary rows are appended after the normal rows of an NPS question:

```
"<question> (NPS)","Promoters (9-10)",<n>,<p>%
"<question> (NPS)","Passives (7-8)",<n>,<p>%
"<question> (NPS)","Detractors (0-6)",<n>,<p>%
"<question> (NPS)","NPS score (%promoters - %detractors)",<total>,<score>
```

* an NPS question with no answers adds no summary rows;
* terminated responses are never in the file.

The real downloaded file could not be opened in a browser in this phase (see the blocker in [INTEGRATION_TEST_REPORT](#src-docs-feature-integration-phase-3-integration-test-report)); the file content is produced by the same pure function that the tests call (`buildResponsesCsv`).

##### 4. Open items

* Webhook / automation **execution** does not exist anywhere; if it is implemented later it must filter on `status === 'submitted'` and decide explicitly about a termination event.
* The `overview.terminated` and the completion-rate helper are available but not shown in the UI (no UI redesign in this phase).

<a id="src-docs-feature-integration-phase-3-legacy-compatibility-audit"></a>

### 6.6 — Legacy compatibility audit

*Preserved source: former `docs/FEATURE_INTEGRATION_PHASE_3/LEGACY_COMPATIBILITY_AUDIT.md`.*

#### Legacy Compatibility Audit (Phase 3)

Question: *do surveys and responses that existed before Phase 2 keep working, and which of them change meaning?*
Method: read-only audit of `HEAD` (`72b8fd0`) versus the working tree, a read-only scan of the local database through the API, and unit tests with legacy fixtures. No stored rule, survey or response was rewritten or deleted.

##### 1. Action formats found in the codebase

| Format | Where it comes from | Runtime at `HEAD` | Runtime now (Phase 2 + 3) |
|---|---|---|---|
| `question.logic.rules[]` with `actions: show_question / hide_question` | editor (Phase 1 and earlier) | executed | executed, unchanged |
| `question.logic.rules[]` with `conditionOperator` (AND/OR flag, no `match`) | older editor | executed | executed, `conditionOperator` is still read when `match` is missing |
| Legacy single `conditionalLogic` (“show when X = Y”) | oldest editor | executed | executed, unchanged |
| `disable_completion` | Phase 1 | executed | executed, unchanged |
| `calculate`, `require_answer` | editor UI only | **inert** | **inert** (never navigate, never terminate) |
| `jump_to_page` (editor default “page 2”) | editor UI | **inert** (no runtime) | **executed** (forward only) |
| `skip_to_page`, `skip_to_question` (Phase 2) | Phase 2 | – | executed (forward only); stored as the same `jump_to_page` / `jump_to_block` action types |
| `terminate_survey` (Phase 2) | Phase 2 | – | executed, verified by the server |
| Surveys with no `logic` / `null` / `{}` / missing arrays | all | linear flow | linear flow, unchanged |

##### 2. Behaviour changes for old surveys (potentially breaking)

| # | Case | Old behaviour | New behaviour | Risk | Handling |
|---|---|---|---|---|---|
| L1 | A legacy `jump_to_page` rule that points **forward** and whose conditions match | nothing happened; respondent continued page by page | the respondent is taken to the target page (pages in between are skipped, their answers are not submitted) | **Medium** – the only intentional meaning change; it is what the editor always promised | Documented; editor shows the rule; rule is never rewritten. The local database contained 4 such rules, all in the Phase 2 test survey |
| L2 | `jump_to_page` pointing at the same / an earlier page, or at a deleted question | nothing happened | still nothing happens (ignored at runtime); the editor shows a validation message | none | unit-tested |
| L3 | Jump / terminate rule with **no conditions** | nothing happened (a rule without conditions was inert) | applies to **every** respondent who reaches that page | **Medium** for old surveys that contain an empty rule | the editor now shows a warning (“No conditions: every respondent who reaches this page will skip ahead / will be screened out.”); stored rule untouched |
| L4 | `show_question` / `hide_question` without conditions | inert | inert (unchanged on purpose) | none | unit-tested |
| L5 | Rule with no actions or an unknown action type | inert | inert | none | unit-tested |

No other legacy rule changes meaning.

##### 3. Safety properties (all unit-tested)

| Property | Result |
|---|---|
| Survey without logic: every page visited in order, every answer submitted, server never terminates | PASS |
| Sparse / old question JSON (missing arrays, `null` logic, empty logic) does not throw | PASS |
| Invalid destination (missing question, same page, earlier page) is ignored, never throws, never loops | PASS |
| Jumps only move **forward**, so the path is strictly increasing – no infinite loop. Rules pointing at each other cannot cycle. A 1000-page survey with a jump on every page terminates | PASS |
| A hidden or skipped **required** question never blocks Next or Submit | PASS |
| Stale answer of a hidden / skipped question is dropped from the submission (`getSubmittableAnswers`) | PASS |
| Stored rules are never mutated while evaluated | PASS |
| Old responses without `status`, `metadata`, with unknown question ids or odd value shapes are still processed by the Answers pipeline | PASS |
| Client engine and server engine agree on termination (seeded fuzz parity test) | PASS – no drift found |

##### 4. Local database scan (read-only, structure of logic only)

7 surveys existed at the start of Phase 3: 5 without any logic, 1 Phase 1 demo (8 rules, none of them a jump), 1 Phase 2 test survey (4 `jump_to_page`, all valid and forward). None used the legacy single `conditionalLogic`. Fixtures for the other legacy shapes are therefore covered by unit tests, not by stored data. **Production data was not inspected** (rule 8); production may contain `jump_to_page` rules created in the editor – see “Open items”.

##### 5. Open items

* **Production surveys unknown.** Before deploying, an owner-side review of any production survey that has `jump_to_page` rules is recommended (L1) and of rules with an empty condition list (L3). This cannot be checked from the repository.
* **Server does not enforce required fields or strip answers from skipped pages** (it trusts the client for those). Only termination is verified server-side. Documented limitation, no new blocking behaviour was added.

Evidence: `tests/phase3-legacy-compat.test.ts` (35), `tests/phase3-flow-parity.test.ts` (6).


## 7. Phase 4 security and validation results

Phase 4 added server-side answer validation (`SERVER_ANSWER_VALIDATION`), re-evaluated termination on the server, security findings F-01…F-19 and the release-readiness plans. Final status of every finding: section 14.1. Preserved documents:

<a id="src-docs-feature-release-readiness-phase-4-phase-4-summary"></a>

### 7.1 — Phase 4 summary

*Preserved source: former `docs/FEATURE_RELEASE_READINESS_PHASE_4/PHASE_4_SUMMARY.md`.*

#### Phase 4 Summary — Staging, Security, Full QA & Release Readiness

**Release decision: PARTIALLY READY.** Local quality gates pass with no regression, but four mandatory items are blocked or missing: signed-in browser checks (Phase 3 closure), a staging environment, production data compatibility, and the public rate-limit decision. Nothing is committed, pushed or deployed; production was not touched. Phase 5 was not started.

##### 1. Phase 3 closure
Still **PARTIALLY COMPLETE**. No signed-in session exists (`sb_auth_token` absent in both local tabs); no session was logged out or overwritten. The 7 browser checks are BLOCKED; unit/SSR evidence is reported as such. → [PHASE_3_CLOSURE_REPORT](#src-docs-feature-release-readiness-phase-4-phase-3-closure-report). To unblock: sign in at `http://localhost:8080/login`.

##### 2. Server-side validation (the main code change)
Before: the API only verified termination. A real-API probe showed required answers, hidden answers, skipped-page answers, bad formats, unknown ids and duplicates were all stored as a normal "submitted" response; malformed ids returned 500.
After: new `server/src/lib/answer-validation.ts` validates and cleans **final** submissions (422 / 400 with question ids; skipped/hidden/unknown/duplicate entries dropped), enforces `disable_completion`, and has a rollout switch `SERVER_ANSWER_VALIDATION`. 34 real-API cases before/after + 46 automated tests, including a 500-case parity fuzz against the browser's own functions (mutation-checked). No schema change; existing data untouched.

##### 3. Security findings (read-only audit)
Fixed in the working tree: server-side validation (F-01), non-user JWT accepted as login (F-02), public survey payload leaking owner id / notification recipients / automation rules / retention (F-03), unbounded rate-limit map (F-04), missing CORS header (F-05), 500 on malformed ids (F-07).
Open: **F-08 public rate limit (decision, high)**, F-12 default production origin in CORS, F-06 CSP/HSTS, F-09 in-memory limiter, F-10 `debug_token.js`, F-11 stray tracked files, F-13 stale config test, F-17 health check without DB. → [SERVER_VALIDATION_AND_SECURITY_AUDIT](#src-docs-feature-release-readiness-phase-4-server-validation-and-security-audit).

##### 4. Regression
Respondent flow verified in a real browser on desktop and mobile (no overflow, validation, progress, hidden-required, skip, termination, refresh-restore, submit, retry). Editor, Answers, analytics, CSV and bulk-delete are covered by automated tests only; browser verification is BLOCKED. Back button not tested. → [FULL_REGRESSION_TEST_REPORT](#src-docs-feature-release-readiness-phase-4-full-regression-test-report).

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
Production surveys/DB cannot be inspected read-only → **BLOCKED** (SQL for the owner supplied, untested). **No staging exists**; an infrastructure list, env checklist, DB-isolation plan, deployment order and rollback plan are prepared; nothing was created. → [PRODUCTION_COMPATIBILITY_AUDIT](#src-docs-feature-release-readiness-phase-4-production-compatibility-audit), [STAGING_READINESS_PLAN](#src-docs-feature-release-readiness-phase-4-staging-readiness-plan), [DEPLOYMENT_AND_ROLLBACK_PLAN](#src-docs-feature-release-readiness-phase-4-deployment-and-rollback-plan).

##### 7. Deployment blockers
1. Phase 3 signed-in checks (needs user login).
2. No staging environment (needs approval to create).
3. Production data compatibility unknown (needs read-only data).
4. F-08 rate-limit decision (and verification of the client IP seen behind Vercel).
5. Explicit approval to commit / deploy.
6. Deploy order constraint: API first (`monitor`), then frontend, then `enforce`.

##### 8. Files
**Created:** `server/src/lib/answer-validation.ts`; `server/tests/phase4-answer-validation.test.ts`; `server/tests/phase4-rate-limit-prune.test.ts`; `tests/phase4-server-validation-parity.test.ts`; `docs/FEATURE_RELEASE_READINESS_PHASE_4/` (9 documents, 9 screenshots, `evidence/`).
**Modified:** `server/src/controllers/survey.ts`; `server/src/middleware/auth.ts`; `server/src/middleware/rate-limit.ts`; `server/src/app.ts`; `server/src/lib/survey-flow.ts` (Phase 2 file, refactored: `walkSurvey` + exports); [PROJECT_PHASE_TRACKER](#src-docs-project-phase-tracker).
**Not touched:** frontend source, Prisma schema/migrations, `vercel.json`, Railway config, any `.env`.

##### 9. Screenshots (`screenshots/`)
01 terminated state restored after refresh (desktop) · 02 required validation (desktop) · 03 numbers page: required + progress 40 % (desktop) · 04 choices page: progress 60 %, hidden-required (desktop) · 05 submission success (desktop) · 07 validation + progress (mobile) · 08 termination screen (mobile) · 09 skip-to-question, 2 of 3 pages (mobile) · 10 submission success (mobile).

##### 10. Next step
Wait for approval. Suggested order: (a) user signs in → agent closes Phase 3 checks; (b) decision on F-08/F-12; (c) approval to create staging; (d) owner runs the read-only SQL; (e) only then a commit/PR and Phase 5 planning.

<a id="src-docs-feature-release-readiness-phase-4-phase-4-master-plan"></a>

### 7.2 — Phase 4 master plan

*Preserved source: former `docs/FEATURE_RELEASE_READINESS_PHASE_4/PHASE_4_MASTER_PLAN.md`.*

#### Phase 4 — Master Plan: Staging, Security, Full QA & Release Readiness

Date: 2026-12-21 · Repository: `Open-Survey-Builder` (single app, no second repo) · git `HEAD` = `72b8fd0`, nothing committed, pushed or deployed.

##### 1. Scope and non-negotiable rules

Phase 4 continues in the existing repository, preserves all Phase 0–3 work, creates no new application and does not redesign the UI. It does **not** touch production (database, deployments, Vercel/Railway settings), does **not** commit or push, does **not** reset or overwrite demo surveys/responses, does **not** perform destructive database operations, and does not use mock APIs or fabricated results. Anything that would modify staging infrastructure, need a database migration or change an external environment waits for explicit approval.

##### 2. Starting point (read from the Phase 0–3 documents and the working tree)

| Fact | Source |
|---|---|
| ~85 changed paths, all uncommitted; `HEAD` = `origin/main` = `72b8fd0` | `git status`, Phase 0 audit |
| Production frontend = build of `72b8fd0`; production never received Phases 1–3 code | [LOCAL_VS_PRODUCTION_AUDIT](#src-docs-feature-discovery-phase-0-local-vs-production-audit) |
| No schema migration needed by any phase (`SurveyResponse.status` is a free string) | Phases 2–3 |
| Phase 3 baseline: FE tests 306 pass / 2 fail, server 127 pass / 1 fail, FE `tsc` 99 errors, server `tsc` 0, ESLint 68 | Phase 3 summary |
| Phase 3 browser checks that need a signed-in session were BLOCKED | Phase 3 summary |
| A demo survey (`1RgQho2o36k`) was created on production through the app API in Phase 1 | tracker |

No earlier phase is treated as production-ready.

##### 3. Work breakdown and result

| # | Work item | Result |
|---|---|---|
| 1 | Read history, inspect tree, update tracker first | Done (tracker updated before any code change) |
| 2 | Close Phase 3 BLOCKED checks | **Still BLOCKED** — no signed-in session in either browser tab (`sb_auth_token` absent). See [PHASE_3_CLOSURE_REPORT](#src-docs-feature-release-readiness-phase-4-phase-3-closure-report) |
| 3 | Server-side validation and data integrity | Implemented, unit-, parity- and real-API-tested. See [SERVER_VALIDATION_AND_SECURITY_AUDIT](#src-docs-feature-release-readiness-phase-4-server-validation-and-security-audit) |
| 4 | Full regression | Executed to the extent possible without login. See [FULL_REGRESSION_TEST_REPORT](#src-docs-feature-release-readiness-phase-4-full-regression-test-report) |
| 5 | Read-only security / configuration audit | Done; 3 fixes applied, remaining findings listed |
| 6 | Production compatibility audit | **BLOCKED** (no credentials / no read-only DB access). Read-only SQL for the owner supplied |
| 7 | Staging readiness | No staging exists. Plan prepared; nothing created |
| 8 | Quality gates | Run; no regressions vs. baseline |
| 9 | Desktop 1440×900 and mobile 390×844 QA | Respondent flow done with real screenshots; signed-in screens BLOCKED |
| 10 | Documentation + tracker + final report | This folder |

##### 4. Order of execution (and why)

1. Tracker first, then a refactor of `server/src/lib/survey-flow.ts` that exposes `walkSurvey` (no behaviour change; the Phase 2/3 termination and parity tests were re-run and pass).
2. A **baseline** real-API probe against the unmodified controller (so "before" is evidence, not memory).
3. Server validation module + controller wiring + auth/payload/rate-limit fixes.
4. Unit tests, client/server parity + seeded fuzz tests, endpoint tests; mutation-checked the parity test.
5. **After** real-API probe against the running dev API.
6. Quality gates, browser QA with screenshots, audits, documents.

##### 5. Decisions recorded

| Decision | Reason |
|---|---|
| Server validation ships with `SERVER_ANSWER_VALIDATION=enforce\|monitor\|off` (default `enforce`) | Allows a safe rollout order (backend in `monitor`, then frontend, then `enforce`) so an old browser build can never be rejected unexpectedly |
| No schema change | Cleaning happens on write only; stored responses are never rewritten |
| Terminated submissions are stored as before (raw answers) | Existing Phase 2/3 behaviour and consumers rely on it; only *final* submissions are cleaned |
| Did not "fix" `config.test.ts` | Pre-existing stale expectation; editing it would look like weakening tests. Documented instead |
| Did not browse the real demo survey in the browser | Page views write insight events to that survey; used a read-only offline check against its JSON instead |
| Did not raise the public rate limit | Policy decision — recorded as finding F-08 for the owner |

##### 6. Stop conditions honoured

No Phase 5 work, no commit, no push, no deploy, no production change. Final report ends with the readiness decision and waits for explicit approval.

<a id="src-docs-feature-release-readiness-phase-4-phase-3-closure-report"></a>

### 7.3 — Phase 3 closure report

*Preserved source: former `docs/FEATURE_RELEASE_READINESS_PHASE_4/PHASE_3_CLOSURE_REPORT.md`.*

#### Phase 3 Closure Report

Date: 2026-12-21 · Result: **Phase 3 stays "PARTIALLY COMPLETE" — 8 checks remain BLOCKED (no signed-in session).**

##### 1. Session inspection (read-only)

| Step | Evidence |
|---|---|
| Listed Cursor browser tabs | local login tab `b54241` (`/login`), a production owner tab (not touched), a local tab `7161d4` |
| Read `localStorage` of the two local tabs | `sb_auth_token` **absent** in both (checked key presence only; no token value read or printed) |
| Re-checked at the end of the phase | still absent |
| Existing sessions logged out / overwritten? | **No.** The production tab was never used |

Per the Phase 4 instruction the user must sign in manually at `http://localhost:8080/login`; the earlier request to do so was dismissed, so it was not repeated. The checks stay BLOCKED. Signing in later lets them be run from that same session.

##### 2. The eight Phase 3 checks

| # | Check | Status | What substitutes (and why it is not equivalent) |
|---|---|---|---|
| 1 | Answers tab, desktop 1440 and mobile 390 | **BLOCKED** | SSR tests (`tests/responses-layout.test.tsx` — 1 of its tests is a pre-existing failure — and `tests/phase3-terminated-consumers.test.tsx`) cover the layout; no browser evidence |
| 2 | Real CSV download, contents, NPS summary | **BLOCKED** | `tests/phase3-terminated-consumers.test.tsx` covers CSVExporter (formula-injection, terminated rows, NPS columns) and passes |
| 3 | NPS question edit and config save/reload | **BLOCKED** | `tests/phase2-nps.test.ts` and `tests/phase2-normalization.test.ts` (NPS round-trip) pass; no editor evidence |
| 4 | Jump / termination rule warning visibility in the editor | **BLOCKED** | `validateLogicConfiguration` is covered by `tests/phase2-survey-flow.test.ts` / `tests/phase3-legacy-compat.test.ts`; no editor evidence |
| 5 | Summary and Submissions counts | **BLOCKED** | population logic is covered by `tests/phase3-terminated-consumers.test.tsx`; no browser evidence |
| 6 | Terminated response visibility and status | **BLOCKED** | server `tests/phase3-terminated-consumers.test.ts` passes; respondent-side termination was exercised in the browser (screenshots 01, 08) and stored as `terminated` |
| 7 | Bulk deletion with disposable data | **BLOCKED** | server `response-deletion` tests pass (terminated rows included); needs an authenticated owner request |
| 8 | Tracker status for Phase 3 | **Unchanged** — stays "Partially complete" until 1–7 are run or an exception is agreed |

##### 3. Honest statement

Unit/SSR evidence is **not** a substitute for the browser checks and is not reported as such. No Phase 3 item was marked passed on the strength of tests alone.

##### 4. What the user must do to close Phase 3

1. Open `http://localhost:8080/login`, sign in with a local account.
2. Tell the agent. It will run checks 1–7 against the disposable surveys from Phases 2–3 (the Phase 3 flow survey `0kG4QaGRMVs` now also has Phase 4 test rows; responses created by the probes are labelled fictional/test) and then update the tracker.

##### 5. Side effect to be aware of

Phase 4 real-API probes and browser runs created additional **submitted and terminated test responses** on the fictional Phase 3 flow survey (`0kG4QaGRMVs`). Counts documented in Phase 3 (before Phase 4) are therefore no longer current for that survey. No production or demo-survey data was touched.

<a id="src-docs-feature-release-readiness-phase-4-server-validation-and-security-audit"></a>

### 7.4 — Server validation and security audit

*Preserved source: former `docs/FEATURE_RELEASE_READINESS_PHASE_4/SERVER_VALIDATION_AND_SECURITY_AUDIT.md`.*

#### Server-side Validation & Security Audit

Date: 2026-12-21 · All checks below ran against the **local** API (`:3011`, local MySQL) or in tests. Nothing was run against production. No secret values appear in this document.

##### 1. Server-side validation and data integrity

###### 1.1 What was wrong (verified by a real-API probe BEFORE any change)

The probe (`evidence/server_validation_probe.py`, results in `evidence/probe_before_group*.json`) posts to `POST /api/surveys/respond` with a real response-session token on the fictional Phase 3 flow survey (`0kG4QaGRMVs`: required questions, a hidden-required question shown by `show_block`, skip-to-page / skip-to-question rules, a terminate rule).

| Requirement | Before | Finding |
|---|---|---|
| Required questions validated server-side | `[]`, a missing required answer, a blank string → **201 stored as "submitted"** | **FAIL** (F-01) |
| Hidden questions cannot bypass visibility | answer for a hidden question → 201, stored | **FAIL** |
| Skipped-page answers not stored as valid | answers of skipped pages injected → 201, stored | **FAIL** |
| Terminated respondents cannot submit normally | 403 `SURVEY_TERMINATED` | PASS (Phase 2/3) |
| Tampered termination rejected | 422 `NO_TERMINATION_RULE` | PASS (Phase 2/3) |
| Duplicate submissions rejected safely | same response twice → 400 "already submitted" (unit-tested); duplicate *entries* for one question → stored twice | partial |
| Invalid question ids / answer formats | unknown ids, `answers:"string"`, objects of unknown shape, `abc` for a number → **201 stored** | **FAIL** |
| Malformed envelope | numeric `surveyId` / object `responseId` → **500** | **FAIL** (F-07) |
| Ownership / authorization | session token of another response → 403; no token → 403; owner endpoints without token → 401 | PASS |
| Token confusion | response-session JWT used as a login Bearer → **500** on `/api/auth/profile` | **FAIL** (F-02) |

###### 1.2 What was changed

| File | Change |
|---|---|
| `server/src/lib/answer-validation.ts` (new) | `checkFinalSubmission(survey, answers)`: shape/size checks, duplicate collapse (last wins), drops unknown / hidden / skipped-page / content-block answers, required + format validation mirroring `src/lib/answer-values.ts` (number range, text length, email, phone, URL, date, time, matrix rows, ranking completeness, NPS score + required follow-up), `disable_completion` enforcement, rollout flag `SERVER_ANSWER_VALIDATION=enforce\|monitor\|off` |
| `server/src/lib/survey-flow.ts` | `walkSurvey()` exposes the visited pages/visibility (termination logic unchanged and re-verified) |
| `server/src/controllers/survey.ts` | `submitResponse`: type guards for `surveyId`/`responseId` (400, not 500); validation on **final** submissions only (existing-response path and create path); answers stored are the cleaned list. Partial and terminated submissions are unchanged. `getSurveyByPublicCode` no longer returns `userId`, `teamId`, `notifications`, `automationRules`, `retention` |
| `server/src/middleware/auth.ts` | `auth` / `optionalAuth` accept only JWTs carrying a string `userId` |
| `server/src/middleware/rate-limit.ts` | expired buckets are swept once > 5000 clients are tracked |
| `server/src/app.ts` | CORS `allowedHeaders` now includes `x-response-session-token` |

No schema or migration change. Stored responses are never rewritten; only new final submissions are cleaned.

###### 1.3 Behaviour of the new API responses

| Case | Status | Body |
|---|---|---|
| Missing/invalid required or formatted answer | 422 | `{message, code:"VALIDATION_FAILED", issues:[{questionId, message}]}` |
| `answers` not a list, entry without id, unknown value shape, > 5000 entries, string > 200 000 chars | 400 | `code:"INVALID_ANSWERS"` |
| `disable_completion` rule matches | 422 | `code:"COMPLETION_DISABLED"` |
| Non-string `surveyId` / `responseId` | 400 | `code:"INVALID_REQUEST"` |
| Everything else | unchanged | |

###### 1.4 Real-API results AFTER the change (`evidence/probe_after_group*.json`)

| Case | Before | After |
|---|---|---|
| V01 valid normal path | 201 | 201, stored `ROUTE, NUM, MULTI` |
| V02 valid skip path | 201 | 201, stored `ROUTE, TARGET` |
| V03 valid walk path (hidden-required shown) | 201 | 201, stored 5 answers incl. hidden-required |
| R01–R05 required missing / blank / empty list | 201 | **422** `VALIDATION_FAILED` with the exact question ids |
| H01 hidden question answered | 201 stored | 201, hidden answer **dropped** |
| S01 skipped-page answers injected | 201 stored | 201, skipped answers **dropped** (stored `ROUTE, TARGET`) |
| S02 skip path, target missing | 201 | **422** |
| F01 invalid number | 201 | **422** "Enter a valid number." |
| F02 unknown question id | 201 stored | 201, unknown id **dropped** |
| F03 `answers` is a string | 201 | **400** |
| F04 entry without `questionId` | 201 | **400** |
| F05 object of unknown shape | 201 | **400** |
| F06 duplicate entries | 201 (both stored) | 201, collapsed (last wins) |
| T01 answers that must terminate (normal submit) | 403 | 403 (unchanged) |
| T02 claimed termination without a rule | 422 | 422 (unchanged) |
| E01 numeric `surveyId` | **500** | **400** |
| E02 object `responseId` | **500** | **400** |
| E03 unknown survey | 404 | 404 |
| A01–A04 cross-session / no-token access | 403 | 403 |
| U owner endpoints without token (6 probes) | 401 | 401 |
| U response-session token as Bearer (`/auth/profile`) | **500** | **401** |

Also verified through the real UI: a respondent completing the Phase 3 flow survey on desktop and on mobile (including `Previous`, refresh-restore and a retry after a 429) was accepted and stored by the new validation.

###### 1.5 Client / server consistency

`tests/phase4-server-validation-parity.test.ts` runs the **browser** functions (`computeNavigationPath`, `getActiveQuestions`, `getFirstValidationError`, `getSubmittableAnswers`, `isCompletionDisabledForAnswers`) and the **server** function on the same surveys and answers and requires the same accept/reject decision, the same first error (question id + message) and the same stored answer set — hand-written cases plus 500 seeded random surveys (>300 compared, >20 accepted and >20 rejected so the comparison is not vacuous). A mutation check (disabling required enforcement on the server) makes 3 of its tests fail, proving the test detects drift.

Known, intentional differences: the server drops answers for unknown ids and for `::followup` keys of non-NPS questions (the browser keeps them); the server rejects structured values with an unknown shape (the browser never produces them).

###### 1.6 Compatibility of existing data

* Existing responses are untouched and remain readable (no migration, no rewrite; read paths unchanged — `server/tests/surveys.*`, `response-deletion` and `phase3-terminated-consumers` suites pass).
* The real "Complete Controls Demo" survey (local copy of 42 questions, 15 question/input types incl. matrix, ranking, file upload, Likert, date/time/URL/email/phone) was checked **offline** (read-only) with a full valid answer set: accepted, 22 answers kept, 6 dropped as belonging to hidden/skipped branches; with no answers: rejected with 5 issues. (`evidence/offline_demo_survey_check.ts`.) The demo survey in the browser was deliberately not opened, to avoid writing insight events to it.
* Sparse/legacy shapes are unit-tested: no logic, legacy `conditionalLogic`, legacy `jump_to_page`, unknown question types, hidden/calculated fields, missing `options`/`isRequired`.

##### 2. Security and production-configuration audit (read-only)

Severity: **H** = fix/decide before production, **M** = should fix, **L** = hygiene. Status: FIXED (code in the working tree, not deployed), OPEN, DECISION.

| ID | Area | Finding | Sev | Status |
|---|---|---|---|---|
| F-01 | Data integrity | No server-side required/hidden/skipped/format enforcement | H | **FIXED** (§1) |
| F-02 | Auth | `auth` accepted any JWT signed with the secret (response-session tokens gave 500/identity confusion) | H | **FIXED** |
| F-03 | Public data | Public survey endpoint returned `userId`, `teamId`, notification recipients/templates, automation (webhook) rules and retention config to every respondent | H | **FIXED** (verified on the live local API: none of the 5 fields present; unit-tested) |
| F-04 | Availability | In-memory rate-limit map never evicted | M | **FIXED** (sweep above 5000 entries; unit-tested) |
| F-05 | CORS | Header `x-response-session-token` (sent by the respondent app) was not in `allowedHeaders`; harmless with the same-origin Vercel rewrite, but breaks respondents if `VITE_API_URL` ever points at the API host directly | M | **FIXED** |
| F-06 | Hardening | No `Content-Security-Policy` / `Strict-Transport-Security` headers from the API (only `X-Frame-Options`, `nosniff`, `Referrer-Policy`) | L | OPEN (frontend headers belong in `vercel.json`; HSTS is added by Vercel/Railway edges — verify on staging) |
| F-07 | Robustness | Non-string ids → 500 | L | **FIXED** |
| F-08 | Availability / UX | Public write limiter = **30 requests / 5 min / IP** shared by `/respond`, `/response-session` and `/public/:code/insights`. One respondent uses ~8–12 of these. Observed in this phase: three respondent runs from one machine exhausted it and the UI showed "Submission failed — Too many requests" (retry worked after the window reset). Shared NAT (office, school, mobile carrier) will hit this. Behind Vercel → Railway, `trust proxy = 1` keys on the proxy hop, so real users may share **one** bucket (unverified; test on staging) | **H (decision)** | DECISION — raise/split the limit (e.g. separate bucket for insights) and verify which IP Express sees through the Vercel rewrite |
| F-09 | Rate limit | Limiter is per-process memory; correct only for a single API instance. Resets on every deploy | M | OPEN (acceptable at one Railway instance; Redis/db-backed if scaled) |
| F-10 | Secrets | `server/debug_token.js` (tracked) falls back to a documented placeholder secret and prints a signed token; production refuses placeholder secrets (`config.ts`), so impact is limited to a misleading file | L | OPEN (delete or untrack before release) |
| F-11 | Hygiene | Tracked empty `backup.sql`, tracked `.gitignore copia` | L | OPEN |
| F-12 | Config | `defaultProductionOrigins` always adds `https://open-survey-builder.vercel.app` in production, so a **staging** API would also accept the production frontend origin | M | OPEN (staging must be deployed with its own explicit origins; consider removing the default when staging exists) |
| F-13 | Test debt | `server/tests/config.test.ts` expects only `https://app.example.com` but the code (intentionally) also merges the production Vercel origin → the 1 pre-existing server test failure | L | OPEN (pre-existing, not weakened) |
| F-14 | Uploads | Recording upload: 50 MB cap, MIME allow-list, rate-limited, optional auth; avatar/branding uploads authenticated, rate-limited, served with `nosniff`; SVG sanitising is regex based (`sanitizeSvgContent`) — adequate for the common cases, but a maintained sanitiser is recommended (L). Files live under `UPLOADS_DIR` (`/data/uploads` volume in the Dockerfile) | — | OK; persistence of the Railway volume must be confirmed on staging |
| F-15 | Errors / logging | Controllers log only `[scope] message`; client receives generic messages; no token/password logging found (`rg console.*` over `server/src`) | — | OK |
| F-16 | Config | `JWT_SECRET` ≥ 32 chars and not a known placeholder is enforced in production; `DATABASE_URL`/`JWT_SECRET` required; `.env` files are git-ignored (only `.env.example` files tracked) | — | OK |
| F-17 | Health | `/health` and `/api/health` return `{status:"ok"}` only (no DB ping), so Railway health can pass while the DB is down | L | OPEN (optional DB-aware readiness endpoint) |
| F-18 | Deploy | Dockerfile runs `prisma migrate deploy` on every start; Phase 4 adds **no** migration, so a Phase 4 deploy cannot alter the schema | — | OK |
| F-19 | Files | Express JSON body limit 10 MB applies to unauthenticated `/respond`; the new validator caps entries (5000), string length (200 000, data-URLs exempt), array sizes (1000), files per answer (50) | L | OK |

###### Environment variable requirements (names only)

| Where | Variable | Notes |
|---|---|---|
| API (Railway) | `DATABASE_URL`, `JWT_SECRET` | required; secret ≥ 32 chars in production |
| API | `NODE_ENV=production`, `PORT` | Dockerfile sets `NODE_ENV` |
| API | `FRONTEND_URL`, `ALLOWED_ORIGINS` / `CORS_ORIGINS` | exact origins, no wildcard |
| API | `UPLOADS_DIR` | must point at the persistent volume (`/data/uploads`) |
| API | `SMTP_*`, `PASSWORD_RESET_ENABLED` | optional |
| API | `SERVER_ANSWER_VALIDATION` | **new**, optional; `enforce` (default) / `monitor` / `off` |
| Frontend (Vercel) | `VITE_API_URL` | leave unset: same-origin `/api` is rewritten by `vercel.json` to the API host |

Values were not read or printed; only names/requirements from the repository templates and `config.ts`.

##### 3. Residual risk

* Mirror drift between browser and server rules is the main new risk; it is covered by the parity/fuzz test but should be watched on staging in `monitor` mode before `enforce`.
* Date/time **min/max** options and `file upload` size/type are not enforced server-side (the browser validates them; the server validates formats only). Listed for Phase 5 hardening.
* reCAPTCHA / payment questions are stubs (known, out of scope).

<a id="src-docs-feature-release-readiness-phase-4-production-compatibility-audit"></a>

### 7.5 — Production compatibility audit

*Preserved source: former `docs/FEATURE_RELEASE_READINESS_PHASE_4/PRODUCTION_COMPATIBILITY_AUDIT.md`.*

#### Production Compatibility Audit

Date: 2026-12-21 · Status: **BLOCKED for production data** (no safe read-only access). Local data is **not** used to infer production data.

##### 1. Can production surveys be inspected read-only?

| Route | Possible? | Why |
|---|---|---|
| Authenticated app / API | No | No credentials supplied; the only production browser tab is the owner's own session — it was deliberately not used (rules 6, 9, 10: no session reuse, no production writes, no exposure) |
| Direct production database | No | No `DATABASE_URL`/network access; Phase 0 and the rules forbid touching it. The repo's `backup.sql` is 0 bytes and unusable |
| Unauthenticated public API (`GET /api/surveys/public/:code`) | Only for *published* surveys whose public code is known | The only production code on record is the Phase 1 demo (`1RgQho2o36k`), created by us; it cannot tell us about the owner's real surveys. It was not queried again in Phase 4 |
| Railway / Vercel dashboards | No access | |

Every compatibility question below is therefore **BLOCKED**, not "assumed fine".

##### 2. What cannot be confirmed (BLOCKED)

| Item | Why it matters | Status |
|---|---|---|
| Which surveys use `jump_to_page` and with what page numbers | Phase 3 interprets page numbers as 1-based forward jumps | BLOCKED |
| Surveys with terminate rules | Production code (HEAD) has no termination at all; none should exist | BLOCKED (expected: none) |
| Old JSON shapes (`conditionalLogic`, missing `options`, `logic.enabled` absent) | Phase 3 + the new validator tolerate them (tests), but production samples are unseen | BLOCKED |
| Status values in `SurveyResponse.status` | Code understands `draft`, `partial`, `submitted`, `terminated`; anything else would be listed "other" | BLOCKED |
| Required questions that are required but unreachable / hidden | **New with Phase 4:** the server now enforces required on the *walked path*; a survey whose required question can never be shown would block every submission only if the browser also blocks it (the browser already does) | BLOCKED |
| Deployed Railway commit and env | unknown | BLOCKED |
| Production DB schema equals the 2 repo migrations | `prisma migrate deploy` runs at container start; unverified | BLOCKED |

##### 3. Compatibility reasoning that **is** evidence-based

| Statement | Basis |
|---|---|
| Phase 2–4 add **no** schema migration; `SurveyResponse.status` and `SurveyInsightEvent.eventType` are free strings | `server/prisma/schema.prisma` + `server/prisma/migrations/` unchanged (`git status`) |
| An old production frontend (HEAD build) can talk to the new API | The API contract only gets stricter on **final** submissions; the old browser also validated required questions on submit and sent every answer it had. Differences (old browser sends answers for hidden/skipped questions) are *cleaned*, not rejected. Risk that remains: an old browser submitting something the new walk considers a required-and-visible question that the old browser did not enforce (e.g. a question the old build treated as unsupported). Hence the rollout flag |
| The new frontend works with the old API | Termination submission (`submissionMode: 'terminated'`) is rejected by an API without Phase 2 code → the **API must be deployed before the frontend** |
| Responses stored before Phase 4 stay readable | No read-path or data change |

##### 4. Safe way to close this audit (needs the owner)

The queries below were **not executed** by the agent and are untested as written (MySQL 8 JSON functions); run them first against the local MySQL to confirm syntax. They are read-only SQL for a **database snapshot/replica or a read-only user** (never the live write user), result sent back without personal data:

```sql
-- 1. status values in use
SELECT status, COUNT(*) AS n FROM SurveyResponse GROUP BY status;

-- 2. surveys that use branching / termination / randomization / NPS (counts only)
SELECT
  SUM(JSON_SEARCH(questions, 'one', 'jump_to_page',      NULL, '$[*].logic.actions[*].type') IS NOT NULL) AS with_jump_to_page,
  SUM(JSON_SEARCH(questions, 'one', 'jump_to_block',     NULL, '$[*].logic.actions[*].type') IS NOT NULL) AS with_jump_to_block,
  SUM(JSON_SEARCH(questions, 'one', 'terminate_survey',  NULL, '$[*].logic.actions[*].type') IS NOT NULL) AS with_terminate,
  SUM(JSON_SEARCH(questions, 'one', 'disable_completion',NULL, '$[*].logic.actions[*].type') IS NOT NULL) AS with_disable_completion,
  SUM(JSON_SEARCH(questions, 'one', 'nps',               NULL, '$[*].type') IS NOT NULL) AS with_nps,
  COUNT(*) AS surveys
FROM Survey;

-- 3. legacy conditionalLogic still in use
SELECT COUNT(*) FROM Survey WHERE JSON_SEARCH(questions, 'one', 'dependsOn', NULL, '$[*].conditionalLogic.*') IS NOT NULL;

-- 4. answer shapes: non-array answers or answers without questionId
SELECT COUNT(*) FROM SurveyResponse WHERE JSON_TYPE(answers) <> 'ARRAY';
```

Alternatively, with owner permission, an owner-signed-in export of a few non-sensitive surveys' JSON can be replayed through the local test harness (`scripts/` + `phase3-legacy-compat` fixtures). Either way nothing is written to production.

##### 5. Verdict

Production compatibility: **BLOCKED / UNKNOWN**. This alone prevents a "READY FOR PRODUCTION" decision.

<a id="src-docs-feature-release-readiness-phase-4-staging-readiness-plan"></a>

### 7.6 — Staging readiness plan

*Preserved source: former `docs/FEATURE_RELEASE_READINESS_PHASE_4/STAGING_READINESS_PLAN.md`.*

#### Staging Readiness Plan

Date: 2026-12-21 · **No staging environment exists. Nothing was created, deployed or changed. No staging test is claimed.**

##### 1. Investigation (read-only)

| Looked at | Finding |
|---|---|
| `vercel.json`, `.vercel/project.json`, `server/.vercel/project.json` | one linked Vercel project: `open-survey-builder` (production). `vercel.json` rewrites `/api/*`, `/health`, `/uploads/*` to the **production** Railway host (`api-production-ea2740da…`) — a preview build made from this file would talk to production |
| `server/railway.toml` | one Dockerfile service, restart `ON_FAILURE` ×5; no environment split |
| Docs ([DEPLOYMENT](#src-docs-deployment), [PRODUCTION_DEPLOYMENT_STATUS](#src-docs-production-deployment-status), [FINAL_DATABASE_VERIFICATION](#src-docs-final-database-verification)) | the word "staging" appears only as "run `migrate deploy` against a disposable/staging DATABASE_URL" |
| `docker-compose.yml` | local MySQL 8 + Mailpit + backend + frontend for developer machines — not a hosted staging |
| `.github/` | absent (no CI) |
| Env files | `.env*` git-ignored; names only are in `.env.example` |

Conclusion: **staging does not exist** (no frontend URL, no backend URL, no isolated MySQL, no staging uploads volume, no CORS entry).

##### 2. Infrastructure list (to be created **after approval**)

| # | Component | Requirement |
|---|---|---|
| 1 | Railway **environment** `staging` (same project) or a separate project | own service for the API built from `server/Dockerfile` |
| 2 | Railway **MySQL** for staging | **separate instance**; empty; never restored from production without written approval; `prisma migrate deploy` creates the schema |
| 3 | Persistent volume for staging API | mounted at `/data/uploads`, separate from production |
| 4 | Vercel **Preview/branch deployment** (or a second Vercel project) | its own `vercel.json` rewrite target → staging API (the committed `vercel.json` currently points to production — a staging copy or `VERCEL_ENV`-aware rewrite is required) |
| 5 | Staging public hostnames | e.g. `staging-api…railway.app`, `…-staging.vercel.app` |
| 6 | Staging SMTP sink | none, or a Mailpit/Mailtrap — **never** the production SMTP account |
| 7 | Seed data | fictional accounts/surveys only (re-use `scripts/demo` generators) |

##### 3. Environment configuration checklist

| Side | Variable | Staging value rule |
|---|---|---|
| API | `NODE_ENV` | `production` (staging must run the production code path) |
| API | `DATABASE_URL` | **staging MySQL only** — verify the host differs from production before the first start |
| API | `JWT_SECRET` | new random ≥ 32 chars, **different from production** (tokens must not cross environments) |
| API | `FRONTEND_URL`, `ALLOWED_ORIGINS` | the staging Vercel origin only. Note F-12: `config.ts` always appends the production Vercel origin in production mode — remove the default or accept it knowingly |
| API | `UPLOADS_DIR` | `/data/uploads` (staging volume) |
| API | `SMTP_*`, `PASSWORD_RESET_ENABLED` | sink or unset |
| API | `SERVER_ANSWER_VALIDATION` | `monitor` first, then `enforce` |
| Frontend | `VITE_API_URL` | unset (same-origin `/api` through the staging rewrite) |
| Both | secrets | stored only in the platform secret store; never committed or printed |

##### 4. Database isolation plan

1. New MySQL instance with its own credentials; the staging API gets only that `DATABASE_URL`.
2. Pre-flight assertion in the runbook: the staging DB host/name must differ from production's (read from the platform UI, not printed in logs).
3. Schema via `prisma migrate deploy` (2 existing migrations; Phase 4 adds none).
4. Data: fictional seed only. Any production-derived data requires explicit approval and anonymisation.
5. Staging credentials are never usable against production (separate users, separate network rules).

##### 5. Deployment order (staging, then production)

1. Create staging DB + volume + API service (approval needed).
2. Deploy API (`SERVER_ANSWER_VALIDATION=monitor`), check `/health`, `/api/health`, capabilities.
3. Deploy frontend preview pointing to the staging API.
4. Run the staging test plan (below), including the **old-frontend vs new-API** and **new-frontend vs old-API** pairs if possible.
5. Switch API to `enforce`, rerun validation probes.
6. Only then plan the production release ([DEPLOYMENT_AND_ROLLBACK_PLAN](#src-docs-feature-release-readiness-phase-4-deployment-and-rollback-plan)).

##### 6. Staging test plan (not yet run)

* Phase 3 BLOCKED checks 1–7 with a staging login.
* `evidence/server_validation_probe.py` against the staging flow survey (adjust `BASE`/`CODE`).
* Rate-limit behaviour behind the Vercel rewrite: which client IP does Express see (F-08)? Do 40 anonymous requests from different networks share one bucket?
* Uploads persistence: upload, redeploy the API, fetch the file again.
* CORS: respondent from the staging origin and a rejected foreign origin.
* Health/readiness, cold-start time, log review for secrets.
* Mobile 390 and desktop 1440 passes of respondent and Answers screens.

##### 7. Dependencies / blockers

| Blocker | Owner |
|---|---|
| Approval to create staging infrastructure (rule 14) | user |
| Railway + Vercel access for the person creating it | user |
| Decision on F-08 (rate limits), F-12 (default production origin) | user |
| A signed-in account to close Phase 3 checks | user |
| Production read-only data (SQL in the compatibility audit) | user |

##### 8. Rollback plan for staging

Staging is disposable: delete the preview deployment, the staging service/volume/MySQL. No production resource is touched by creating or removing it.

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

### 8.6 Rate-limit decision (F-08) — preserved decision record

<a id="src-docs-final-project-release-rate-limit-decision"></a>

### 8.6.1 — Rate-limit decision record (F-08)

*Preserved source: former `docs/FINAL_PROJECT_RELEASE/RATE_LIMIT_DECISION.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### F-08 — Public Rate Limit: Investigation, Decision and Rollout

**Status: TESTED LOCALLY. Production limit NOT changed (needs approval and a staging check of the real client address).**

##### 1. What was wrong

`publicWriteRateLimit` was **one shared bucket** (`public-write`, 30 requests / 5 min) keyed by `req.ip`, applied to every public write endpoint
(`/surveys/respond`, `/surveys/:id/response-session`, `/surveys/public/:code/insights`, `/surveys/public/:code/access`, `/surveys/recordings/upload`).

##### 2. Measured request cost of one respondent (real browser, local)

6-page respondent flow with Start → pages → Submit (Resource Timing in the page):

| Request | Count |
|---|---|
| `GET /api/surveys/public/:code` | 1 (2 with a refresh) |
| `POST /api/surveys/:id/response-session` | 1 |
| `POST /api/surveys/public/:code/insights` (view, start, page reached, submit) | **10** |
| `POST /api/surveys/respond` (final submit; + partial saves if enabled) | 1 |

≈ **12 write requests per respondent**; every refresh adds a `form_view` insight and a session read.
With a 30-request bucket, **two respondents per IP per five minutes** exhausted the limit → false `429` for classrooms, offices and mobile-carrier NAT.
This was reproduced in Phase 4 (the respondent saw "Too many requests" during QA).

##### 3. Client address behind Vercel → Railway (reasoning; staging must confirm)

`vercel.json` rewrites `/api/*` to the Railway API. Chain: browser → Vercel edge → Railway edge → app.
Express was configured with `trust proxy = 1`, so `req.ip` is the **right-most** `X-Forwarded-For` entry = the address the *Railway edge* saw, which for rewritten traffic is
**Vercel's egress address, not the visitor**. If so, every visitor shares one bucket. This cannot be verified without a deployed chain (not available to the agent, production must not be probed with load).
Mitigations implemented:

* `TRUST_PROXY_HOPS` (default `1` = unchanged behaviour). Set to `2` only after staging shows the Vercel→Railway chain adds two trusted hops.
* `RATE_LIMIT_DIAGNOSTICS=true` adds an opaque `X-RateLimit-Bucket` fingerprint (8 hex chars of a SHA-256, no address) to responses, so on staging an operator can call `/api/health` from two networks and confirm **different** buckets — without log access and without exposing IPs.
* The raw `X-Forwarded-For` header is **never** read by the limiter any more (the old code fell back to its left-most, spoofable entry when `req.ip` was missing).
* The new limits are sized so that, even if the chain collapses everyone into one IP bucket, normal traffic is not blocked (see §4); identity buckets protect individual sessions regardless of the IP.

Spoofing (verified with unit tests and real HTTP): with `hops=1`, extra left-most entries do not change a client's bucket; with `hops=2` the second-from-right entry is used and prepended entries are ignored. The risk of `hops=2`: a client that reaches the Railway URL **directly** (bypassing Vercel) could pick its own bucket by forging the entry in front of its real address. That is why `2` must only be enabled after staging proves the chain and why per-identity buckets exist.

##### 4. Decision — endpoint-specific limits (defaults, all overridable per environment)

| Bucket | Key | Window | Max | Why |
|---|---|---|---|---|
| `public-read` (public survey GET, session read) | IP | 5 min | 600 | cheap reads, stops enumeration of codes |
| `public-insights` | IP | 5 min | 1200 | ≈ 100 respondents × 12 events per IP |
| `public-insights-session` | `sessionId` only | 5 min | 120 | one client cannot flood events, independent of NAT |
| `public-response-session` | IP | 5 min | 120 | creates DB rows; ≈ 120 respondents starting per IP |
| `public-submit` | IP | 5 min | 240 | final / partial / terminated writes |
| `public-submit-response` | `responseId` only | 5 min | 30 | retry / partial-save storm for one response |
| `public-access` (password unlock) | IP + public code | 15 min | **10** | brute-force protection stays strict |
| `public-recording-upload` | IP | 5 min | 30 | unchanged |

Auth (10 / 15 min), avatar upload (10 / 5 min) and invitations (10 / 15 min) are unchanged.
Overrides: `PUBLIC_RATE_LIMIT_{READ,INSIGHTS,INSIGHTS_SESSION,SESSION,SUBMIT,SUBMIT_RESPONSE,ACCESS,UPLOAD}_MAX` (positive integers; invalid values are ignored).
Responses now carry `RateLimit-Limit / Remaining / Reset` and `Retry-After`; CORS exposes them to the browser.
Rate limiting was **not** disabled anywhere.

##### 5. Evidence

* Unit / integration: `server/tests/phase5-security.test.ts` — 50 respondents × 11 requests behind one IP → 0 false 429; one session flood → 429 after 120 while another session on the same IP is unaffected; response-id retry cap; password unlock stays at 10 per form; spoofing and hop tests; limiter memory ceiling.
* Real HTTP against the local API: `evidence/rate_limit_probe.py` → `evidence/rate_limit_probe_output.json` (500 requests from 50 sessions: all passed; 125-event single-session flood: 120 passed, 5 blocked; unlock: 10 passed, 2 blocked; spoofed leading `X-Forwarded-For` values did not change the bucket).

##### 6. Rollout (needs approval)

1. Deploy to staging with `RATE_LIMIT_DIAGNOSTICS=true`. From two different networks call `/api/health`; compare `X-RateLimit-Bucket`.
   * different values → keep `TRUST_PROXY_HOPS=1` (or the value that gives different buckets);
   * same value → set `TRUST_PROXY_HOPS=2`, redeploy, repeat; also confirm a direct call to the Railway URL cannot choose a bucket (accepted residual risk if it can, because identity buckets still apply).
2. Run the public flow with 20 simulated respondents from one IP on staging: expect 0 × 429.
3. Production: deploy with defaults; watch `429` rate in Railway logs for 48 h; tune with the env overrides (no redeploy of code).
4. Rollback: set the three `*_MAX` overrides high (e.g. 100000) or redeploy the previous image.

##### 7. Remaining risk

* The in-memory store is per process: with more than one API replica limits multiply (see F-09). Railway runs one replica today; scale-out requires a shared store (Redis) — not built, documented.
* The real address chain is unverified until staging exists.


## 9. Complete feature inventory

The authoritative feature catalogue (final), the original Phase 0 inventory and the feature test matrix are preserved below. New in Phases 1–5: NPS question, randomization, termination / screen-out, jump / skip / complete actions, AND/OR condition groups, numeric operators, validation limits, server-side validation, endpoint-specific rate limits, readiness endpoint.

<a id="src-docs-final-project-release-final-feature-catalog"></a>

### 9.1 — Final feature catalog

*Preserved source: former `docs/FINAL_PROJECT_RELEASE/FINAL_FEATURE_CATALOG.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### Final Feature Catalog

Source of truth: code in the working tree (`src/types/survey.ts`, `src/features/**`, `server/src/**`) and the Phase 0–5 test evidence. "Verified" = executed in a test or browser run (see [FINAL_TEST_REPORT](#src-docs-final-project-release-final-test-report)); signed-in editor items are marked BLOCKED.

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
Controls: JWT (HS256, 24 h) for users; scoped 2-hour tokens for response sessions and password-protected forms; rate limits (see [RATE_LIMIT_DECISION](#src-docs-final-project-release-rate-limit-decision)); zod / manual validation; server answer validator.

##### 9. Database behaviour

MySQL 8 via Prisma (MariaDB adapter). `Survey.questions` is JSON (the full block definition, including `logic`); `SurveyResponse.answers` JSON list of `{questionId, value}`; `status` ∈ draft / partial / submitted / terminated (free string); `metadata` JSON (randomization seed, NPS, termination); `SurveyInsightEvent.eventType` free string (`form_view`, `form_start`, `question_reached`, `form_submit`, `form_terminate`). Two migrations (`mysql_init`, `user_two_factor`); **none added** in Phases 1–5. The container runs `prisma migrate deploy` on start.

##### 10. Security controls

See [FINAL_SECURITY_AUDIT](#src-docs-final-project-release-final-security-audit): session-token separation, ownership checks, public payload minimisation, server validation, CORS allow-list, rate limits, security headers, upload controls, generic errors, no secrets in logs.

##### 11. Deployment architecture

See [FINAL_DEPLOYMENT_REPORT](#src-docs-final-project-release-final-deployment-report) §1.

<a id="src-docs-feature-discovery-phase-0-survey-builder-feature-inventory"></a>

### 9.2 — Survey builder feature inventory (Phase 0)

*Preserved source: former `docs/FEATURE_DISCOVERY_PHASE_0/SURVEY_BUILDER_FEATURE_INVENTORY.md`.*

#### Survey Builder Feature Inventory

##### How to read this document

**Statuses** — PASS · PARTIALLY IMPLEMENTED · UI ONLY · BACKEND ONLY · NOT IMPLEMENTED · NOT VERIFIED.

**Evidence level** (a visible button was never treated as proof):
- **B** = exercised in a real browser on `localhost:8080` (editor authoring and/or respondent view). These sessions happened in the previous task (a local demo survey in the local database) and in Phase 0 (read-only clicking through menus/panels). Nothing was exercised on production (no login available).
- **C** = read in source code only.
- **D** = database / command check.

**HEAD vs working tree.** Production = commit `72b8fd0` (HEAD). `localhost:8080` = HEAD + 9 uncommitted modified files. The **Status column describes HEAD (what production runs)**. Where the working tree differs, the last column says so ("WT:").

"Backend connected" means the data is saved through `PUT /surveys/:id` (the survey JSON) and read back on the public page. There are no per-question endpoints (see [API_AND_DATABASE_FLOW](#src-docs-feature-discovery-phase-0-api-and-database-flow)).

How to access (editor): Dashboard → **New survey** (creates a survey immediately) → open survey → in the editor click the **+** between blocks or type `/` → pick a block; click a block's **⋯ (Block options)** for Required, Turn into, Logic, etc.; **Save** in the header.

##### 1. Basic controls

| Feature | In UI | In source | Backend | Status | Evidence | Limitations / notes |
|---|---|---|---|---|---|---|
| Short text | yes (Insert → Short text) | `blockType shortText`, `inputType text`; `QuestionRenderer` text input | yes | **PASS** | B | |
| Long text | yes | `longText`, textarea | yes | **PASS** | B | |
| Radio / single choice | yes (Multiple choice) | `MultipleChoiceRenderer` (radio) | yes | **PASS** | B | Bulk Insert options dialog exists (B). "Other" free-text option not found. |
| Checkboxes | yes | `CheckboxesRenderer` | yes | **PASS** | B | |
| Dropdown | yes | native `<select>` renderer | yes | **PASS** | B | Not searchable. |
| Multi-select | yes (Insert → Multi-select) | same checkbox renderer as Checkboxes | yes | **PASS** | B | Visually identical to Checkboxes (no dropdown-style multi-select). |
| Number | yes | `inputType number`; letters rejected by the input | yes | **PASS** | B | No min/max at HEAD. WT: min/max value validation on Submit. |
| Email | yes | `inputType email` (HTML input only) | yes | **PARTIALLY IMPLEMENTED** | B (renders) / C | HEAD: no format validation, server accepts anything. WT: regex check on Submit. |
| Phone | yes | `inputType tel` | yes | **PARTIALLY IMPLEMENTED** | B / C | Same as email; no country/format masking. |
| Date | yes | `inputType date` native picker | yes | **NOT VERIFIED** | C | Renders; value capture/submission not exercised. |
| Time | yes | `inputType time` | yes | **NOT VERIFIED** | C | Same. |
| URL / Link | yes (Insert → Link) | `inputType url` | yes | **PARTIALLY IMPLEMENTED** | B / C | Same as email. |

##### 2. Advanced controls

| Feature | In UI | In source | Backend | Status | Evidence | Limitations / notes |
|---|---|---|---|---|---|---|
| Linear scale | yes (likert 5/7/10) | `QuestionRenderer` scale buttons | yes | **PASS** | B | Labels configurable. |
| Rating | yes (stars) | rating renderer | yes | **PASS** | B | |
| NPS | **no dedicated block** | – | – | **NOT IMPLEMENTED** | C | Can be emulated with a 0–10 linear scale; no NPS scoring/categories. |
| Matrix / grid | yes | `MatrixQuestionRenderer` | yes | **PASS** | B | Rows/columns authoring UI not individually verified (rows/columns present in demo data). |
| Ranking | yes | `RankingQuestionRenderer` — up/down buttons | yes | **PASS** | B | No drag-and-drop for respondents. |
| File upload | yes | `FileUploadQuestionRenderer`; file stored as base64 `dataUrl` in the answer JSON | yes | **PASS** (attach) | B | Limits 2 MB/file, 6 MB total; no virus scan; stored inside DB JSON, not as files. Download/preview of uploaded files in Responses view **NOT VERIFIED**. |
| Image selection (choice with images) | partial | option `media` rendered by choice renderers | yes | **PARTIALLY IMPLEMENTED** | B (render) / C | Renders when options carry images; no dedicated "Picture choice" block and **no authoring UI to attach an image to an option was found**. Demo used data set outside the UI. |
| Image block | yes (Insert → Image) | `QuestionRenderer` image | – | **PARTIALLY IMPLEMENTED** | C | Editor "upload" calls `URL.createObjectURL(file)` → a temporary `blob:` URL is saved in the survey (`src/features/survey-editor/hooks/useQuestionMedia.ts:9`). Such a URL only works in the author's own browser session; respondents and later sessions cannot load it. **Needs browser confirmation.** |
| Video block | yes | same hook | – | **PARTIALLY IMPLEMENTED** | C | Same limitation as Image. |
| Audio block | yes | renderer reads `mediaUrl` or `media.url` | – | **PARTIALLY IMPLEMENTED** | B (renders with `mediaUrl`) / C | The editor's URL field writes `embedUrl` (`QuestionInlineEditor.tsx` ~L440–575), but the audio renderer does not read `embedUrl` → a URL typed in the UI probably shows "Audio media has not been configured". **Needs browser confirmation.** |
| Embed block | yes | iframe from `embedUrl` | – | **PARTIALLY IMPLEMENTED** | B (iframe renders) | Remote content not verified; iframe allow-list/sandbox not reviewed. |
| Signature | yes | canvas signature renderer | yes | **NOT VERIFIED** | C | |
| Payment | listed but disabled | capability flag `payment` unavailable | – | **NOT IMPLEMENTED** | B / D | `/api/system/capabilities` reports unavailable. |
| reCAPTCHA | listed but disabled | capability `recaptcha` unavailable | – | **NOT IMPLEMENTED** | B / D | Same. |
| Hidden field | yes (block + Settings → Hidden fields card) | `hiddenField` block | – | **UI ONLY** | B | HEAD: block is **shown to respondents** as "This question type cannot be answered in the current build." and values are never captured. WT: hidden from respondents, URL params saved to `metadata.hiddenFields`. |
| Calculated field | yes (block + Settings → Computed fields card) | `computed-fields.ts` | – | **UI ONLY** | B / C | HEAD: shown as error text; library runs only in tests (no runtime caller). WT: hidden, still not computed. |

##### 3. Survey functionality

| Feature | In UI | In source | Backend | Status | Evidence | Limitations / notes |
|---|---|---|---|---|---|---|
| Welcome screen | yes (Welcome block) | `welcomeEnabled` + text columns | yes | **PASS** | B | |
| Section headings (H1/H2/H3, Title) | yes | content blocks | yes | **PARTIALLY IMPLEMENTED** | B (H1) / C | H1 verified; H2, H3 and Title rendering not individually verified. |
| Text / description block | yes | `textBlock` | yes | **PASS** | B | |
| Label block | yes | `label` | yes | **NOT VERIFIED** | C | |
| Divider | yes | `divider` | yes | **NOT VERIFIED** | C | |
| Page break (multi-page) | yes | `pageBreak` splits pages | yes | **PASS** | B | |
| Thank-you screen | yes | `thankYou*` columns, `redirectUrl` | yes | **PASS** | B | Redirect after submit not exercised. |
| Required / optional | yes (Block options → Required) | `isRequired`; `getFirstValidationError` | client only | **PASS** | B | Enforced only in the browser; server does not re-check. |
| Validation rules | yes (Block options → Min/Max, etc.) | working tree only | client only | **NOT IMPLEMENTED** at HEAD | B (WT) / C | HEAD has required-only. WT adds length/value/format validation. Not applied on the server in either case. |
| Conditional logic (show / hide) | yes | `question-visibility.ts` | yes | **PASS** | B | Rule must be stored on a third question (a question cannot target itself). WT adds numeric operators. |
| AND / OR across conditions | yes (match all / any) | `QuestionLogic.match` | yes | **PASS** | B | Fixed in commit `753f5a9`. |
| Skip / jump logic | action exists | `jump_to_page` defined | – | **UI ONLY** | C | No runtime executes it. |
| Other actions (require answer, calculate, disable completion) | yes | defined in types | – | **UI ONLY** | C | Only `show_block` / `hide_block` are executed. |
| Survey automation rules | yes (Settings → Automation rules card) | `automation-rules.ts` | saved (`automationRules` column) | **UI ONLY** | B / C | No runtime import outside tests (`rg evaluateAutomationRules`). |
| Termination / screen-out logic | no | – | – | **NOT IMPLEMENTED** | C | |
| Randomization (question or option order) | no | – | – | **NOT IMPLEMENTED** | C | No shuffle setting found. |
| Progress indicator | yes (Settings → Progress bar, top/bottom) | `PublicSurveyProgressBar` | yes | **PASS** | B | |
| Navigation (Next/Previous, back) | yes | `PublicSurvey` pages | – | **PASS** | B | `autoJumpSingleQuestionPages` toggle is **UI ONLY**. |
| Draft saving for respondents | toggle `saveLocalDraft` | localStorage draft always used | – | **PARTIALLY IMPLEMENTED** | C | Toggle appears unused. |
| Preview inside editor | no | `PreviewTab` component unused; `?preview=true` ignored | – | **NOT IMPLEMENTED** | C | The only way to see the respondent view is to publish and open `/p/:code`; opening it also creates a draft response. |
| Publishing | yes (Share → Public Status) | `updateSurvey` → `publicCode` | yes | **PASS** | B (local) | Local only; production not exercised. |
| Public link / share / embed | yes | `ShareSurveyButton`, share metadata | yes | **PARTIALLY IMPLEMENTED** | B / C | Link works locally; embed snippet and social metadata not verified. |
| Appearance / theming | yes (Settings → Appearance live preview) | `appearance` JSON | yes | **PASS** | B | |
| Branding, SEO, custom head code | yes | `branding, seo` | yes | **NOT VERIFIED** | C | |
| Password protection, close date, max submissions, duplicate protection | yes (Settings → Access) | `public-form-access.ts` | yes | **NOT VERIFIED** | C | Server tests exist in `server/tests/`. |
| Response submission | yes | `submitResponse` | yes | **PASS** | B / D | Stored in `SurveyResponse.answers` (13 rows locally). |
| Response management: Summary / Submissions views | yes | `AnswersTab`, insights | yes | **PASS** | B | |
| Response export (CSV), deletion | yes | `CSVExporter`, `deleteResponses` | yes | **NOT VERIFIED** | C | Not exercised (deletion forbidden in Phase 0). |
| Partial submissions | yes | `partial-submissions.ts` | yes | **NOT VERIFIED** | C | |
| Email notifications | yes | `survey-notifications.ts`, nodemailer | needs SMTP | **NOT VERIFIED** | C | |
| Recording (screen/audio/video) | yes | `recordings` endpoints | yes | **NOT VERIFIED** | C | |
| Version history | yes | `survey-revisions.ts` | yes | **PARTIALLY IMPLEMENTED** | D | 54 revision rows exist, UI dialog not opened. |
| Teams / invitations / custom domains | yes | `team.ts`, `custom-domains.ts` | yes | **NOT VERIFIED** | C | |
| Authentication: email+password, admin approval | yes | `auth.ts` | yes | **PASS** | B (local) | Production login not exercised. |
| 2FA (TOTP) | yes | `auth.ts` | yes | **NOT VERIFIED** | C | |
| Google sign-in | button gated | capability `googleAuth` | – | **NOT IMPLEMENTED** | D | Unavailable per capabilities. |
| Password reset | gated | needs SMTP | – | **NOT VERIFIED** | C / D | Capability flag controls it. |
| Autosave | not enabled | `useSmartAutoSave` exists, `autoSaveEnabled:false` | – | **NOT IMPLEMENTED** (disabled) | C | Edits are saved only with the Save button. |

##### 4. Summary counts (inventory rows above)

66 rows: PASS 26 · PARTIALLY IMPLEMENTED 12 · UI ONLY 5 · NOT IMPLEMENTED 9 · NOT VERIFIED 14 · BACKEND ONLY 0

##### 5. Things that look available but are not (high-risk for demos)

1. Hidden field and Calculated field blocks (HEAD) show an error message to respondents.
2. Jump/skip logic, "require answer", "calculate", "disable completion", Automation rules — configurable, never executed.
3. Image and video **upload** in the editor likely produces unusable `blob:` URLs. (source-level finding)
4. Audio URL typed in the editor is likely ignored by the audio renderer. (source-level finding)
5. Email/phone/URL/min/max validation does not exist in production and never exists on the server.
6. No Preview; opening the public link creates response sessions.
7. "New survey" creates a database record immediately; leaving without Save loses edits.

<a id="src-docs-final-feature-test-matrix"></a>

### 9.3 — Feature test matrix

*Preserved source: former `docs/FINAL_FEATURE_TEST_MATRIX.md`.*

#### Final Feature Test Matrix — Open Survey Builder

**Date:** 2026-12-17  
**Legend:** PASS = executed & verified · FAIL = executed & broken · BLOCKED = cannot run without external dependency · NOT RUN = intentionally skipped this session

---

##### Automated suites (this session)

| Suite | Result |
|-------|--------|
| Frontend `npm test` | **123/123 PASS** (53 files) |
| Backend `npm test` | **100/100 PASS** (32 files) |
| Frontend `npm run build` | **PASS** |
| Backend `npm run build` (`tsc`) | **PASS** |

---

##### Feature matrix

| Module / Feature | Automated | Manual / API | Status | Notes |
|------------------|-----------|--------------|--------|-------|
| Register / login / approval gate | Auth tests | Prior E2E audit | **PASS** | First user admin; others pending |
| Change password | Auth tests | — | **PASS** | |
| Password reset request API | Auth + capability gate | — | **PASS** | No email without SMTP (**BLOCKED** delivery) |
| Account export / delete | Capability-gated controllers | — | **PASS** (code+tests) | Requires confirm password |
| Google OAuth | Capability false | — | **BLOCKED** | Not implemented; UI disabled |
| 2FA | Capability false | — | **BLOCKED** | Not implemented |
| Survey CRUD / duplicate / publish | Ownership + revision tests | Prior E2E | **PASS** | |
| Revision restore preserves publish | survey-revisions | — | **PASS** | Phase 2 |
| Password-protected public forms | password-gate | Prior E2E | **PASS** | |
| Closed form / max submissions | form-access + controller wiring | — | **PASS** (unit/API) | Enforced on session/submit; public shell shows closed |
| Themes/appearance on public form | appearance tests + PublicSurvey wiring | — | **PASS** | Appearance/branding passed to layout |
| Likert defaults / option normalize | question-normalization | — | **PASS** | Phase 2 |
| Matrix / ranking / file / signature mapping | normalization + answer-values | — | **PASS** | Phase 2 |
| Image/video/audio content blocks | QuestionRenderer | — | **PASS** (code) | Uses `media` or `mediaUrl` |
| Page breaks → multi-page navigation | PublicSurvey | — | **PASS** (code) | Next/Previous paging |
| Legacy conditional logic | expression-runtime + visibility | — | **PASS** | |
| Advanced show/hide logic | question-visibility tests | — | **PASS** | |
| Response submit + MySQL persist | Prior prod audit + respond tests | Prod previously | **PASS*** | *Live prod not re-probed this session |
| Answers summary / orphan handling | ResponsesProcessor | — | **PASS** | Phase 2 |
| CSV export | CSVExporter unit paths | Click download | **PASS** (unit) / **NOT RUN** (browser download) |
| Insights track + dashboard panel | insights tests + FE wiring | — | **PASS** | Public track + Answers FormInsightsPanel |
| Notifications on submit | survey-notifications + wired submit | SMTP | **PASS** (code) / **BLOCKED** (delivery) |
| Retention cleanup job | retention-cleanup + scheduled in index | — | **PASS** | Hourly after boot |
| Recordings upload validation | recordings.flow | Capture UX | **PASS** (API) / **NOT RUN** (browser media) |
| Teams invite/accept/roles | team tests | Invitee browser | **PASS** (API) / **NOT RUN** (full invitee UI) |
| Custom domain API routes | custom-domains helpers + routes mounted | DNS | **PASS** (API mounted) / **BLOCKED** (real DNS/SSL) |
| Payment / reCAPTCHA | Capability-gated stubs | Providers | **BLOCKED** | Local stubs only |
| Authenticated survey/folder delete | — | Policy skip on prod | **NOT RUN** | Use disposable env |
| Live production MySQL CLI | — | No docker/creds | **BLOCKED** | |
| Responsive UI | Prior audit | — | **PASS** (prior) / **NOT RUN** (this session browser) |

---

##### Counts (this finalization pass)

| Status | Count |
|--------|------:|
| PASS (automated this session) | **223** (FE 123 + BE 100) |
| PASS (builds) | **2** |
| FAIL | **0** |
| BLOCKED (external) | **6** (Google, 2FA, SMTP delivery, payment, reCAPTCHA, live DNS/MySQL CLI) |
| NOT RUN | **4** (browser CSV/media/invitee/prod deletes) |

Do not treat prior production audit rows as re-executed unless noted.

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
See section 2.2 (code-base architecture, API and database flow) — preserved verbatim.


## 11. Database schema and compatibility

### 11.1 Schema summary (Prisma, MySQL 8 — `server/prisma/schema.prisma`)

Models: `User` (email, passwordHash, status `pending|approved|rejected`, role `user|admin`, 2FA fields), `Team`, `TeamMember` (roles), `Folder`, `Survey` (public code, JSON questions/settings/appearance/branding/notifications/retention/hiddenFields, publish flags), `SurveyResponse` (`status` free string, `answers` JSON, `metadata` JSON, participant, soft delete / purge fields), `QuestionRecording`, `ResponseDeletion`, `TeamInvitation`, `SurveyRevision`, `SurveyInsightEvent`, `CustomDomain`, `DomainRoute`, `PasswordResetToken`. Migrations: `20260326120000_mysql_init`, `20260327120000_user_two_factor`. **No migration was added in Phases 1–5**; `prisma migrate deploy` (run by the Docker `CMD` on every start) is a no-op for this release.

### 11.2 Compatibility rules the code relies on

* `SurveyResponse.status = 'terminated'` is a normal string value — no enum change. Consumers (summary counts, completion rate, CSV, insights, bulk delete) were updated in Phase 3 to treat it separately from `submitted`.
* Questions are stored as JSON; new fields (conditions, actions, `termination`, NPS settings, randomization) are optional, so legacy surveys without them behave exactly as before. Legacy `jump_to_page` rules without conditions are supported by the flow engine (Phase 3 `legacy-compat` tests).
* Answers may be stored in older shapes (string, array, object). The server validator accepts the known shapes and only rejects structurally invalid bodies (`answers` not a list of `{questionId, value}`).

### 11.3 Local vs production data

Production data known from earlier phases: a small MySQL restored from a verified local dump (3 users, 2 surveys, 3 responses at restore) plus smoke-test rows; no larger legacy dataset was ever available. See the preserved *Production deployment status* and *Database verification* documents below.

### 11.4 Production legacy-data audit — **BLOCKED**

No read-only production credentials, snapshot or dump is available to the assistant, and none may be created. Prepared and ready:

* `server/scripts/legacy-compat-audit.ts` — read-only audit (surveys, `jump_to_page`, rules without conditions, termination rules, response statuses / metadata / answer shapes); prints aggregate JSON, exit code 2 on blockers. Run it against a **snapshot or a read-only database user**.
* `docs/FINAL_PROJECT_RELEASE/evidence/production_readonly_queries.sql` — four read-only `SELECT` queries (syntax verified on local MySQL) for the same questions.
* Local run output for reference: `docs/FINAL_PROJECT_RELEASE/evidence/legacy_compat_audit_LOCAL_output.json`. Local data must not be used to claim production compatibility.

### 11.5 Preserved source documents
<a id="src-docs-mysql-migration"></a>

### 11.5.1 — MySQL migration

*Preserved source: former `docs/MYSQL_MIGRATION.md`.*

#### MySQL Migration Notes

##### What changed

| Area | Before | After |
|------|--------|-------|
| Prisma provider | `postgresql` | `mysql` |
| Driver adapter | `@prisma/adapter-pg` + `pg` | `@prisma/adapter-mariadb` + `mariadb` |
| JSON columns | PostgreSQL `JSONB` | MySQL `JSON` |
| Long strings | unbounded `TEXT` | `@db.Text` / `TEXT` (short fields stay `VARCHAR(191)`) |
| Docker DB | `postgres:15-alpine` | `mysql:8.0` |
| `DATABASE_URL` | `postgresql://...` | `mysql://USER:PASS@HOST:3306/DB` |

Application code uses the Prisma Client API only (no `$queryRaw`). Controllers, validators, JWT auth, and business logic were preserved.

##### Migration history

PostgreSQL migration SQL is archived under:

`server/prisma/migrations_postgres_archive/`

A single MySQL baseline replaces them:

`server/prisma/migrations/20260326120000_mysql_init/`

That baseline SQL was regenerated with:

```bash
cd server
npx prisma migrate diff --from-empty --to-schema=prisma/schema.prisma --script
```

Prisma/MySQL leave `Json` columns without SQL `DEFAULT` values; Prisma Client applies schema `@default(...)` on write. Do not invent unsupported MySQL JSON defaults.

##### Applying schema locally

```bash
cd server
cp ../.env.example .env   # or create server/.env
# set DATABASE_URL=mysql://survey:survey@localhost:3306/open_survey
npx prisma migrate deploy
# or for empty/dev DBs:
npx prisma db push
```

##### Backup restore

`backup.sql` in the repo root is currently empty. When you provide a dump:

1. Inspect whether it is MySQL or PostgreSQL dialect.
2. If it is already MySQL, restore with `server/scripts/restore-mysql.sh`.
3. If it is PostgreSQL, convert identifiers/`JSONB`/boolean literals before restore, or import into a fresh schema via Prisma + seed instead of replaying the dump.
4. Confirm credentials with the operator before overwriting any existing database.

##### Compatibility checks performed in code

- UUID primary keys remain Prisma `@default(uuid())` (client-generated; no `gen_random_uuid()` dependency).
- `Prisma.JsonNull` usage for optional JSON fields is retained (supported on MySQL).
- No Postgres `ILIKE`, arrays, or schema `"public"` usage in application code.
- Seed script and Prisma client both use the MariaDB adapter.

<a id="src-docs-production-schema-init-plan"></a>

### 11.5.2 — Production schema init plan

*Preserved source: former `docs/PRODUCTION_SCHEMA_INIT_PLAN.md`.*

#### Production MySQL Schema Initialization Plan

**Status:** Awaiting your explicit confirmation before any production database writes.

##### Context

- Application target: **MySQL 8** (Prisma `provider = "mysql"`).
- `backup.sql` is **0 bytes** — no PostgreSQL restore is possible or planned.
- No existing production MySQL data has been identified.
- Init migration: `server/prisma/migrations/20260326120000_mysql_init/`
- Postgres SQL lives only under `server/prisma/migrations_postgres_archive/` (archive; not applied).

##### Proposed plan (fresh empty database)

1. Provision a **new empty** MySQL 8 database + app user on Railway (or equivalent).
2. Point the API service `DATABASE_URL` at that empty database (TLS if required by provider).
3. On first API deploy / boot, run **only**:
   ```bash
   npx prisma migrate deploy
   ```
   This applies `20260326120000_mysql_init` and creates application tables, indexes, and FKs.
4. **Do not** run `prisma migrate reset`, `db push --force-reset`, or seed scripts against production.
5. **Do not** restore `backup.sql`.
6. Verify `_prisma_migrations` contains the MySQL init migration, then smoke-test register/login.

##### What will be created

Same schema validated in Phase 4 local testing, including (non-exhaustive):

- `User`, `Team`, `TeamMember`, `TeamInvitation`, `Folder`
- `Survey`, `SurveyRevision`, `SurveyResponse`, `SurveyInsightEvent`
- `QuestionRecording`, `ResponseDeletion`
- `CustomDomain`, `DomainRoute`, `PasswordResetToken`
- `_prisma_migrations`

##### Risks / safeguards

| Risk | Mitigation |
|------|------------|
| Writing to a non-empty DB | Only use a newly created empty database; refuse unknown hosts |
| Destructive commands | Never `migrate reset` / force-push in production |
| Data loss from empty dump | N/A — starting fresh by design |
| Wrong dialect | Confirm `provider = "mysql"` before migrate |

##### Confirmation required

Reply with explicit approval, for example:

> **Approved:** create a fresh empty MySQL 8 database and run `prisma migrate deploy` only.

Until that confirmation is received **and** Railway (or another host) credentials are available, no production DB writes will be executed.

<a id="src-docs-final-database-verification"></a>

### 11.5.3 — Database verification

*Preserved source: former `docs/FINAL_DATABASE_VERIFICATION.md`.*

#### Final Database Verification — Open Survey Builder

**Date:** 2026-12-17  
**Engine:** MySQL 8 via Prisma 7 (`@prisma/adapter-mariadb`)  
**Policy:** No production MySQL mutations or destructive operations this session.

---

##### Schema

| Item | Status |
|------|--------|
| `server/prisma/schema.prisma` | Present (257 lines) |
| Init migration `20260326120000_mysql_init` | Present under `server/prisma/migrations/` |
| Lock file `provider = mysql` | Present |

###### Models in use

`User`, `Team`, `TeamMember`, `Folder`, `Survey`, `SurveyResponse`, `QuestionRecording`, `ResponseDeletion`, `TeamInvitation`, `SurveyRevision`, `SurveyInsightEvent`, `CustomDomain`, `DomainRoute`, `PasswordResetToken`

Questions, settings, appearance, notifications, etc. are stored as JSON columns on `Survey` / responses — intentional flexibility.

---

##### Verification methods this session

| Check | Result |
|-------|--------|
| Prisma schema validate (prior sessions / package aligned) | Used in migration phase |
| Backend CRUD unit/integration tests (mocked Prisma) | **100 PASS** |
| Live production CRUD via API | Verified in prior E2E audit (2026-12-17); **not re-executed** this finalization session |
| Local Docker MySQL | **BLOCKED** — Docker CLI unavailable on this machine |
| Direct SQL shell against Railway | **BLOCKED** — avoid exposing proxy credentials |

---

##### Integrity expectations (enforced in app layer)

- Survey ownership / team role checks before mutate/list.  
- Responses tied to `surveyId`; session tokens scoped to response+survey.  
- Soft-delete / retention cleanup job moves/purges per retention settings.  
- Revisions snapshot JSON fields; restore preserves `isPublished`.  
- Insight events keyed by `surveyId` + `sessionId`.

---

##### Migrations guidance (disposable DBs only)

```bash
cd server
npx prisma generate
npx prisma migrate deploy   # against disposable/staging DATABASE_URL only
```

**Do not** run migrate against production without backup + explicit approval.

---

##### Verdict

Schema and application data paths are MySQL-native and consistent with production architecture. Live disposable MySQL smoke was **not** runnable here (no Docker). Production persistence remains evidenced by the prior E2E audit against Railway MySQL; treat a post-deploy smoke (register → survey → respond → list) as mandatory after the next approved release.

<a id="src-docs-final-project-release-final-production-compatibility-report"></a>

### 11.5.4 — Production compatibility report (Phase 5 snapshot)

*Preserved source: former `docs/FINAL_PROJECT_RELEASE/FINAL_PRODUCTION_COMPATIBILITY_REPORT.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### Production Data Compatibility (Mandatory Gate)

##### Gate status: **BLOCKED**

No production snapshot and no approved read-only database connection exists in this environment, and production must not be written to or load-tested. Nothing below claims production compatibility from local data.
Local results are shown only to prove that the audit tooling works.

##### 1. What must be verified

| Concern | Why it matters |
|---|---|
| Legacy `jump_to_page` rules | Phase 2 changed their behaviour (forward-only jumps through the shared flow engine) |
| Jump / terminate rules **without conditions** | they now apply to **every** respondent — a survey could unexpectedly redirect or screen out everyone |
| Surveys that would terminate a respondent who has answered nothing | direct symptom of the above |
| `Survey.questions` not a JSON array | flow engine and validator assume a list |
| Response `answers` not a list / `metadata` not an object | readers and the enforce-mode validator |
| Historical `submitted` responses the validator would now reject | predicts the "would-reject" rate in `monitor` mode |
| Status values in use | only `draft`, `partial`, `submitted`, `terminated` are understood |
| Legacy `conditionalLogic` (`dependsOn`) | still supported; confirm usage |

##### 2. Tools prepared (read-only, no PII)

1. **`server/scripts/legacy-compat-audit.ts`** — run by the owner against a restored production **snapshot or a SELECT-only database user**:
   ```bash
   cd server
   DATABASE_URL='<read-only snapshot URL>' npx tsx scripts/legacy-compat-audit.ts > audit.json
   ```
   It issues only reads (`findMany`), prints aggregate JSON (counts + survey ids, no titles, answers, emails or connection data), and exits `2` when it finds a blocker (conditionless terminate rule, survey that terminates with no answers, non-array questions / answers). It replays every historical `submitted` response through `walkSurvey` and `checkFinalSubmission`.
2. **`evidence/production_readonly_queries.sql`** — four plain SQL statements (status counts, rule-type counts, legacy conditional logic, non-array answers). Syntax verified on the local MySQL 8 (`evidence/readonly_queries_LOCAL_output.txt`).

Return `audit.json` (it contains no personal data) and the query output; the gate is then re-assessed.

##### 3. Local run (tool validation only — NOT production evidence)

`evidence/legacy_compat_audit_LOCAL_output.json` (15 surveys, 114 responses at the time):

* 3 surveys with terminate rules — **all** have conditions; no survey terminates on empty answers.
* 1 local test survey has a jump rule without conditions (flagged by the tool, as intended).
* 4 responses have non-array `answers` (legacy object-form and one deliberately malformed test body); 19 historical submitted responses (16 in one local test survey) would be rejected by enforce mode — all are local test artefacts.
* The tool exits `2` on this data (the non-array finding), which demonstrates that the blocker detection works.

Consequence worth deciding before `enforce` in production: **enforce rejects an `answers` value that is not a list** of `{questionId, value}`. Pre-Phase-4 the API stored anything. The first-party client always sends a list; the monitor period is the evidence that no other consumer exists (`[answer-validation:monitor]` lines with `code: INVALID_ANSWERS`).

##### 4. Backward-compatibility reasoning that is evidence-based

* No schema migration in Phases 1–5 (`server/prisma/migrations` unchanged).
* Old frontend → new API: only **final** submissions are stricter; the old browser validated required questions itself and sent all answers it had (hidden / skipped answers are now dropped server-side, not rejected).
* New frontend → old API: a terminated respondent would be stored as `submitted` → **deploy the API first**.
* Existing responses are read-only data for the new code; no read path was changed to require new fields.

##### 5. Verdict

Production compatibility: **BLOCKED (unknown)** until the owner supplies the audit output. This blocks `READY FOR PRODUCTION`.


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

### 12.3 Preserved API documents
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

### 14.3 Preserved security documents
<a id="src-docs-final-project-release-final-security-audit"></a>

### 14.3.1 — Security audit and remediation (Phase 5 snapshot)

*Preserved source: former `docs/FINAL_PROJECT_RELEASE/FINAL_SECURITY_AUDIT.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### Final Security Audit and Remediation (Phase 4 findings closed in Phase 5)

Scope: `server/` (Express 5 + Prisma + MySQL), `vercel.json`, repository hygiene. Nothing was tested against production. No secret values appear in this document.
Status vocabulary: **FIXED** (code in the working tree, tested locally, **not deployed**) · **MITIGATED** · **OPEN**.
Earlier numbering (F-01 … F-19) is from [SERVER_VALIDATION_AND_SECURITY_AUDIT](#src-docs-feature-release-readiness-phase-4-server-validation-and-security-audit); F-20 / F-21 are new in Phase 5.

##### 1. Findings

| ID | Sev | Root cause | Fix | Test evidence | Remaining risk |
|---|---|---|---|---|---|
| F-01 server-side answer validation | H | server trusted the client | `answer-validation.ts`, `SERVER_ANSWER_VALIDATION=enforce\|monitor\|off` (Phase 4) | 37 + 7 tests; Phase 5 re-probe: 34 real-HTTP cases identical to Phase 4 "after"; monitor probe | production sequence (monitor → enforce) not yet run |
| F-02 / **F-20** token confusion | **H** | `auth` accepted any JWT with a `userId`. The 5-minute **2FA login challenge** (`{userId, purpose:'2fa-login'}`, issued after the *password* step) therefore worked as a full session → **2FA bypass** for accounts with 2FA enabled (2FA is on by default, `TWO_FACTOR_ENABLED`) | `auth` / `optionalAuth` reject tokens with `purpose` or `scope`; algorithm pinned to HS256 | `phase5-security.test.ts`: challenge token → 401, scoped token → 401, expired / wrong secret / `alg=none` → 401, normal token → 200 | token lifetime 24 h with no server-side revocation (accepted, see §3) |
| F-03 public payload leak | H | public survey GET returned owner / team / notification / automation / retention fields | fields removed (Phase 4) | unit + live local API | – |
| F-04 / F-09 limiter memory | M | map never evicted; per-process | sweep (≥ 5000 buckets, ≤ 1×/s) + hard ceiling 50 000 (oldest 10 % evicted) | `phase4-rate-limit-prune`, `phase5-security` (60 000-key flood stays ≤ 50 000) | per-process: correct for **one** replica only; resets on deploy; scale-out needs Redis |
| F-05 CORS header | M | `x-response-session-token` not allowed | added (Phase 4) | preflight test (204, header listed) | – |
| F-06 CSP / HSTS | L | none of them set | **API**: strict CSP (`default-src 'none'; frame-ancestors 'none'…`), HSTS (production only), `Permissions-Policy`, CORP. **Frontend** (`vercel.json`): HSTS, nosniff, referrer policy, permissions policy (camera/microphone kept for the recording feature), `X-Frame-Options: SAMEORIGIN` for everything except `/p/*` (respondent pages may be embedded), CSP in **Report-Only** | header tests + real `curl` of the API, production-mode run shows `Strict-Transport-Security` | frontend CSP is report-only until staging shows no violations (YouTube/Vimeo embeds, Google Fonts, user media); `vercel.json` headers are untested until a Vercel deploy |
| F-07 non-string ids → 500 | L | missing guard | 400 `INVALID_REQUEST` (Phase 4) | tests | – |
| **F-08** public rate limit | **H** | one shared 30 / 5 min bucket; ~12 requests per respondent; client IP behind Vercel unverified | endpoint-specific limits + identity buckets + `TRUST_PROXY_HOPS` + diagnostics (see [RATE_LIMIT_DECISION](#src-docs-final-project-release-rate-limit-decision)) | 28 tests + real-HTTP probe | real client IP chain must be verified on staging; production limits unchanged until approval |
| F-10 `server/debug_token.js` | L | one-off debug script: signs a token with a placeholder-secret fallback and prints it | inspected: no import / script / Docker reference, history shows it was added in a feature commit; **deleted** | file gone, `git status` shows ` D` | recoverable from Git history |
| F-11 stray tracked files | L | empty `backup.sql`, outdated duplicate `.gitignore copia` | both inspected (0 bytes; `.gitignore copia` is a strict subset of `.gitignore`) and deleted; `/backup*.sql`, `/*.dump`, `/*.sql.gz`, `*.sqlite` now ignored | `git check-ignore` confirms; migrations still tracked | – |
| **F-12** CORS origins | M | production fallback origin always merged → a staging API would accept the production frontend | origins come **only** from `FRONTEND_URL` / `ALLOWED_ORIGINS` / `CORS_ORIGINS`; the legacy built-in origin is used **only when none is configured** (with a warning) so an existing deployment with incomplete env keeps working | config tests; real run with `NODE_ENV=production ALLOWED_ORIGINS=https://staging.example.com`: staging origin 200 + preflight 204 with credentials, production Vercel origin **403**, HSTS present; wildcard entries are dropped | **verify `ALLOWED_ORIGINS` is set explicitly on Railway production** (then the fallback is dead code) |
| F-13 stale config test | L | code and test disagreed | resolved by F-12 (code now matches the test's intent); the test was **not** edited | server suite 195 / 195 | – |
| F-14 uploads | L | SVG sanitiser is regex based | unchanged (inspected: auth + rate limit + MIME allow-list + 50 MB cap + `nosniff`; API CSP now also makes any directly opened SVG inert) | existing upload tests pass | consider a maintained sanitiser |
| F-15 / F-16 errors, config | – | – | inspected again: generic 500 body, CORS rejection = 403 `Origin not allowed`, monitor log contains only survey id, error code and counts, JWT secret rules unchanged | tests | – |
| **F-17** health | L | `/health` never touched the DB | `/health` stays a pure liveness probe; **new** `/health/ready` and `/api/health/ready` run `SELECT 1` and return 200 `{status:'ok',database:'ok'}` or 503 `{status:'degraded',database:'unavailable'}` (generic body, no driver text) | 3 tests incl. error-leak check; real call against the local MySQL → 200 | Railway health check path is configuration (not changed) – recommend `/health/ready` only if restarts on DB blips are acceptable |
| F-18 / F-19 | – | – | unchanged (no migration in this release; body limits and validator caps) | – | – |
| **F-21** unlimited public reads | L | `GET /public/:code` and `GET /respond/session/:id` had no limit | `public-read` bucket, 600 / 5 min / IP | probe | – |

##### 2. Areas inspected with no change needed

* **Survey ownership / authorization:** every `/api/surveys/:id…`, responses, insights, recordings, revisions and team route sits behind `auth`; `surveys.ownership`, `surveys.get-by-id.security`, `team.roles` suites pass (195 / 195).
* **Response privacy:** the response list requires an owner / team member; a respondent can only read or finish its own session with the signed 2-hour session token (`scope: response-session`, checked server-side).
* **Public survey payload:** owner-private fields removed (F-03).
* **Input validation:** zod validators on insights; manual guards on `/respond`; answer validator caps size / shape.
* **Uploads:** see F-14.
* **Logging:** no tokens, passwords or answers are logged (`rg console.` over `server/src`).
* **Dependencies:** `npm audit` was **not** run (it contacts the registry; not requested) — recommended before release.

##### 3. Accepted / documented risks

1. User session JWT lifetime 24 h, no refresh token and no server-side revocation: a stolen token works until expiry. Changing this is a product decision.
2. In-memory rate limiting (single replica only).
3. Frontend CSP is report-only; enforcement is a follow-up once staging reports are clean.
4. Production Railway environment variables cannot be inspected from the repository (see [FINAL_ENVIRONMENT_CONFIGURATION_GUIDE](#src-docs-final-project-release-final-environment-configuration-guide) checklist).

##### 4. Unresolved critical / high

None known in the code. **F-08 and F-12 need a staging check of the real proxy chain and the production `ALLOWED_ORIGINS` value before deployment** (release gate, not a code defect).

<a id="src-docs-final-security-audit"></a>

### 14.3.2 — Security audit (earlier program)

*Preserved source: former `docs/FINAL_SECURITY_AUDIT.md`.*

#### Final Security Audit — Open Survey Builder

**Date:** 2026-12-17  
**Scope:** Local codebase after Phase 2 + finalization wiring. No production secrets inspected or changed.

---

##### Verified controls (PASS)

| Control | Evidence |
|---------|----------|
| Auth required on private survey/response routes | `auth` middleware; ownership/team checks in controllers |
| Unauthenticated survey UUID access | Prior remediation + `surveys.get-by-id.security` tests |
| Form password hashed (bcrypt); not returned to clients | `prepareSurveySettingsForStorage` + `sanitizeSurveyForClient` |
| Password-gate unlock token | JWT scoped access; password-gate tests |
| IDOR / foreign survey access | Ownership tests return 403 |
| Password policy (min length + complexity) | Auth validators |
| Rate limiting on auth / public write / invites / avatar | `createRateLimitMiddleware` in `app.ts` |
| CORS allowlist | Exact origin matching; 403 on deny |
| Security headers | `Referrer-Policy`, `X-Content-Type-Options`, `X-Frame-Options` |
| Upload MIME allowlists + size limits | `uploads.ts`; invalid type → 400 |
| Recording missing file → 400 (not 500) | Phase 2 + recordings tests |
| Capability gating for password-reset token minting when disabled | Still returns generic success (anti-enumeration) |
| Account export/delete respect capability flags | 403 when disabled |
| XSS hardening for redirects / media URLs | Prior safe-url remediation (code retained) |
| Prisma parameterized queries | No raw SQL string concatenation in app paths |

---

##### Residual risks (accepted or ops-owned)

| Item | Severity | Status |
|------|----------|--------|
| In-memory rate limits (per process) | Medium | Documented; needs Redis/shared store for multi-instance |
| Client-settable `publicCode` uniqueness only | Low | Prefer server-only generation later |
| File-upload answers as inline base64 in JSON | Medium | Works; large files stress DB/API — object storage recommended at scale |
| Password reset without SMTP | Low | Capability off; no email leaked |
| Custom domain CNAME target is placeholder | Low | Provider snapshot local placeholder until real DNS config |
| Production MySQL via public proxy | Medium | Ops: prefer private networking (prior audit) |

---

##### Critical / High findings this pass

**None open in local code** after Phase 2 + finalization. Prior Critical UUID leak and form-password plaintext issues remain fixed in source.

---

##### Regression tests

- `server/tests/surveys.get-by-id.security.test.ts`
- `server/tests/password-gate.test.ts`
- `server/tests/security.headers.test.ts`
- `server/tests/code-injection-policy.test.ts`
- `server/tests/auth.*.test.ts` (password policy / account)

All included in **100/100** backend PASS run on 2026-12-17.

---

##### Recommendations before production scale-out

1. Shared rate-limit store when running >1 API replica.  
2. Private MySQL networking; rotate any credentials that were ever exposed in chat/logs.  
3. Move large uploads/recordings to object storage.  
4. Enable SMTP only with verified From domain + monitoring.  
5. Re-run IDOR/password-gate probes on production after next deploy approval.

<a id="src-docs-security-remediation-report"></a>

### 14.3.3 — Security remediation report

*Preserved source: former `docs/SECURITY_REMEDIATION_REPORT.md`.*

#### Security Remediation Report

**Date:** 2026-12-16  
**Scope:** Critical / High / Medium findings from [FINAL_PRODUCTION_AUDIT_REPORT](#src-docs-final-production-audit-report) §8 and the Security Review  
**Status:** **Deployed and verified** — Railway API `143aa6ee-ebbe-484d-9fb4-bb550745314e`; Vercel bundle `/assets/index-Q3vH144P.js` from commit `127d841`.

Critical/High production checks: **PASS** (2026-12-16). See [FINAL_PRODUCTION_AUDIT_REPORT](#src-docs-final-production-audit-report).

---

##### 1. Root causes

###### Critical — Form password hashing unused

| Item | Detail |
|------|--------|
| **Root cause** | `prepareSurveySettingsForStorage` (bcrypt hash + strip plaintext) existed in `server/src/lib/public-form-access.ts` but **create/update survey controllers never called it**. The UI sent `settings.access.passwordProtection.password` as plaintext into MySQL JSON. Gate logic required `passwordHash`, so protection was ineffective and plaintext could persist. |
| **Why hashing looked “implemented”** | Helpers + public unlock path already used bcrypt; only the **write path** was disconnected. |

###### High — Published survey UUID exposure

| Item | Detail |
|------|--------|
| **Root cause** | `GET /api/surveys/:id` used `optionalAuth` and, for unauthenticated callers, returned the **full Prisma survey** when `isPublished` was true—**without** `sanitizeSurveyForClient` and **without** password-gate checks. Public `GET /api/surveys/public/:code` already returns `id`, so UUID fetch was trivial. |
| **Impact** | Question content, owner `userId`, and any stored form password material could leak. Password gate could be bypassed by reading questions via UUID. |

###### Medium

| Finding | Root cause |
|---------|------------|
| Redirect XSS | Thank-you / Figma links used raw `href={url}` with no scheme allowlist. |
| Rate limiting | In-memory limiter OK for single instance; Express `trust proxy` was unset so `req.ip` behind Railway was unreliable. |
| Account password policy | Zod allowed 6-character passwords with no complexity. |

---

##### 2. Files changed

###### Backend

- `server/src/lib/public-form-access.ts` — hash/verify/sanitize + legacy plaintext compat
- `server/src/controllers/survey.ts` — wire prepare on create/update; auth-only get-by-id; sanitize list/get/create/update responses
- `server/src/controllers/public-form-access.ts` — best-effort legacy upgrade after successful unlock
- `server/src/app.ts` — `trust proxy`; `GET /api/surveys/:id` requires `auth`
- `server/src/middleware/rate-limit.ts` — clearer client key + test reset helper
- `server/src/validators/auth.ts` — min 8 + letter + number for new/changed passwords
- `server/tests/public-form-access.lib.test.ts` — **new**
- `server/tests/surveys.get-by-id.security.test.ts` — **new**
- `server/tests/password-gate.test.ts` — legacy unlock case
- `server/tests/input-validation.test.ts` — weak password rejection
- `server/tests/auth.security.test.ts` — forwarded-IP rate limit case
- `server/tests/auth.account-management.test.ts` — complex new-password fixture

###### Frontend

- `src/lib/safe-url.ts` — **new** http(s)-only URL helper
- `src/features/survey-editor/components/ThankYouPage.tsx`
- `src/features/survey-response/components/QuestionItem.tsx`
- `src/components/survey/response/QuestionItem.tsx`
- `src/features/survey-editor/components/PreviewTab.tsx`
- `src/components/auth/EmailAuthForm.tsx`
- `src/features/auth/pages/ResetPassword.tsx`
- `src/components/profile/AccountSettingsTab.tsx`
- `tests/safe-url.test.tsx` — **new**

###### Docs

- [SECURITY_REMEDIATION_REPORT](#src-docs-security-remediation-report) (this file)

---

##### 3. Exact code changes (summary)

1. **Create/update surveys** call `prepareSurveySettingsForStorage` before persisting `settings`; API responses use `sanitizeSurveyForClient` (never return `password` / `passwordHash`; expose `hasPassword`).
2. **`verifyPublicFormPassword` / `isSurveyPasswordProtected`** accept bcrypt hashes **or** legacy plaintext (`password` field or non-bcrypt `passwordHash`) with timing-safe compare; successful unlock can upgrade legacy settings to bcrypt.
3. **`GET /api/surveys/:id`** requires JWT + ownership/team access; unauthenticated → **401**. Public flows continue to use **`/api/surveys/public/:publicCode`** (unchanged URLs `/p/:code`).
4. **Thank-you / Figma links** only render when `getSafeHttpUrl` returns `http:`/`https:`.
5. **`app.set('trust proxy', 1)`** + rate-limit client key uses Express `req.ip` / `X-Forwarded-For`.
6. **Register / password change / reset** require length ≥ 8 and at least one letter and one number. **Login** still accepts existing weaker passwords (login schema unchanged aside from max length).

---

##### 4. Before / after security behavior

| Scenario | Before (production today) | After (local fix; pending deploy) |
|----------|---------------------------|-----------------------------------|
| Unauthenticated `GET /api/surveys/:uuid` on published survey | **200** full record (confirmed live still **200**) | **401** |
| Owner `GET /api/surveys/:uuid` | Full record including hash/plaintext if present | **200** sanitized (`hasPassword`, no secrets) |
| Other user `GET /api/surveys/:uuid` | **403** | **403** |
| Save form password in settings | Plaintext JSON possible; gate ineffective | bcrypt `passwordHash`; plaintext stripped |
| Legacy plaintext already in DB | Gate often ineffective | Still unlockable; upgraded to bcrypt on unlock/save |
| Public `/p/:code` load + submit | Works | Preserved |
| `javascript:` thank-you redirect | Rendered as href | No link; close-tab message |
| New account password `abcdef` | Allowed | Rejected |
| Existing 6-char account login | Works | Still works (login policy unchanged) |

---

##### 5. Test results

| Suite | Result |
|-------|--------|
| Backend `npm test` (vitest) | **89/89 PASS** |
| Frontend targeted: `safe-url`, `survey-entry-exit-pages` | **8/8 PASS** |
| Frontend full `npm test` | **107/108 PASS** — 1 failure in `tests/editor-shell-chrome.test.tsx` (`navigator.onLine` under SSR); **unrelated** to this remediation |
| Backend `npm run build` (`tsc`) | **PASS** |
| Frontend `npm run build` (Vite) | **PASS** |

Covered: password hash/verify/sanitize, legacy plaintext unlock, get-by-id authz, create hashing, public password gate, input validation, rate limit (+ forwarded IP), redirect XSS, thank-you regression.

---

##### 6. Database compatibility impact

| Item | Impact |
|------|--------|
| Schema / Prisma migrations | **None** — settings remain JSON |
| Existing bcrypt form hashes | Preserved on save when password field empty |
| Existing plaintext form passwords | Still verify; upgraded to bcrypt on successful unlock or next settings save |
| Existing account password hashes | Unchanged; login still works for pre-policy passwords |
| Survey `publicCode` / public links | Unchanged |
| Destructive ops | **None** |

No SQL migration required. Optional future one-shot job to rehash remaining plaintext settings is **not** required for safety if unlock/save upgrade paths stay enabled.

---

##### 7. Migration / deployment requirements

**Do not deploy until approved.**

1. **Railway (API first)** — deploy `server/` with these changes.  
2. Smoke after API deploy:  
   - `GET /api/surveys/:publishedId` without token → **401**  
   - `GET /api/surveys/public/:code` → **200**  
   - Owner authenticated get-by-id → **200**, no `passwordHash`  
   - Optional: set form password, unlock, confirm respond still works  
3. **Vercel (frontend)** — redeploy so thank-you/Figma URL hardening and password UX min lengths ship. API-only deploy already closes Critical/High server issues.  
4. No env var changes required for these fixes (`trust proxy` is code-side).  
5. No DB backup/restore needed for this remediation.

---

##### 8. Remaining security risks

| Risk | Severity | Notes |
|------|----------|-------|
| In-memory rate limits across multiple API instances | Medium | Still process-local; fine for single Railway replica; use Redis/shared store if scaling horizontally |
| Client-settable `publicCode` | Low | Uniqueness only; prefer server-only generation later |
| Password-reset tokens stored plaintext (when SMTP on) | Low | Capability currently disabled in prod |
| Custom-domain script injection controllers | Low | Controllers exist but routes **not** mounted in `app.ts` |
| Weak **existing** account passwords | Medium | Login allows them; only new/changed passwords enforce policy |
| Production until redeploy | High/Critical | Live API still returns **200** for unauthenticated published UUID fetch |

---

##### 9. Stop / approval gate

Local remediation is complete and tested.

**Stopped before production deployment.**  

Approve explicitly to deploy Railway API (required) and Vercel frontend (recommended for Medium redirect/UX alignment).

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

### 15.2 Preserved source documents
<a id="src-docs-final-project-release-final-known-limitations"></a>

### 15.2.1 — Known limitations (Phase 5 snapshot)

*Preserved source: former `docs/FINAL_PROJECT_RELEASE/FINAL_KNOWN_LIMITATIONS.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### Known Limitations (end of Phase 5)

##### Verification gaps (not defects — evidence is missing)
1. Signed-in editor / Answers / CSV / bulk-delete / NPS-editor / logic-editor checks have not been executed (no signed-in session; the owner must sign in at `http://localhost:8080/login`).
2. Production data compatibility is unknown (no read-only access). Tooling and queries are ready.
3. No staging environment exists; the real Vercel → Railway client-IP chain and the Vercel header configuration are unverified.
4. Production environment variables, volume and backups are not visible from the repository.
5. Frontend CSP is **report-only**; enforcement needs staging data.

##### Product / platform limitations (by design or inherited)
6. Jumps are forward-only; question randomization works within one page only; fixed items keep position.
7. The respondent app does not create a browser-history entry per page: the browser Back button leaves the survey (progress is kept; **Start survey** resumes where the respondent stopped).
8. Webhook / automation **execution** does not exist anywhere (UI only). Any future implementation must exclude `terminated` responses deliberately.
9. Rate limiting is in-memory: correct for one API replica only, resets at each deploy.
10. Session JWTs live 24 h and cannot be revoked server-side; response-session tokens live 2 h.
11. Enforce mode rejects an `answers` value that is not a list of `{questionId, value}` (before Phase 4 any shape was stored). Run `monitor` first to find any other consumer.
12. SVG sanitising of branding uploads is regex based.
13. On the public page the first question appears after the response session exists (≈ 1–2 s locally) because the randomization seed is the response id.
14. Local data note: the monitor-mode probe stored a few deliberately malformed bodies in the local database (expected; production must only use monitor briefly).

##### Code-quality debt (pre-existing)
15. 15 frontend TypeScript errors remain (component prop / Json typing), 64 ESLint problems (mostly `no-explicit-any`, `react-refresh`), 2 stale frontend tests (`question-inline-editor`, `responses-layout`) that assert outdated wording / a width class.
16. No CI pipeline (`.github` is absent); no `npm audit` was run.
17. Frontend bundle has chunks > 500 kB (pre-existing).

<a id="src-docs-remaining-external-dependencies"></a>

### 15.2.2 — Remaining external dependencies

*Preserved source: former `docs/REMAINING_EXTERNAL_DEPENDENCIES.md`.*

#### Remaining External Dependencies — Open Survey Builder

**Date:** 2026-12-17  
Locally achievable product wiring is complete. The items below cannot be fully activated or verified without external accounts/credentials.

---

##### 1. SMTP (email delivery)

**Needed for:** Password-reset emails, team invitation emails, survey response notification emails.

| Item | Detail |
|------|--------|
| Env | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` |
| Optional | `PASSWORD_RESET_ENABLED=true` once SMTP works |
| Code status | Mailer + templates + `sendSurveyNotifications` wired on submit; reset request gated by capability |
| Without SMTP | APIs succeed safely; emails are skipped/logged; Forgot Password UI hidden when capability off |

---

##### 2. Google OAuth

| Item | Detail |
|------|--------|
| Code status | Capability hard-disabled; no OAuth routes/identity tables |
| Needs | OAuth client ID/secret, redirect URLs, user-linking model, FE button enablement |
| Blocker | Product implementation + Google Cloud credentials |

---

##### 3. Two-factor authentication

| Item | Detail |
|------|--------|
| Code status | Capability hard-disabled; no TOTP/WebAuthn implementation |
| Needs | Spec + storage + enrollment/challenge UX |

---

##### 4. Payment questions

| Item | Detail |
|------|--------|
| Code status | Editor gated; public stub (confirm checkbox / external URL) |
| Needs | Stripe (or similar) keys, webhook verification, payout/refund policy |

---

##### 5. reCAPTCHA

| Item | Detail |
|------|--------|
| Code status | Editor gated; local “I’m not a robot” stub only |
| Needs | Site key + secret + server verification |

---

##### 6. Custom domains (DNS / TLS)

| Item | Detail |
|------|--------|
| Code status | API routes mounted; CRUD + resolve helpers exist |
| Needs | Real CNAME target, DNS verification automation, TLS termination at edge |
| Current snapshot | Placeholder `cname.survey-builder.local` |

---

##### 7. Object storage (scale)

Not a hard feature blocker, but recommended before multi-instance API:

- Avatars / recordings / large file-upload answers currently use disk volume or inline JSON.

---

##### What is NOT blocked

Core auth (email/password), survey builder, all non-provider question types, publish/respond, analytics/insights wiring, teams API, recordings API validation, revisions, closed forms, themes, retention job, CSV client export, admin approvals.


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

### 16.4 Preserved test documents
<a id="src-docs-final-project-release-final-test-report"></a>

### 16.4.1 — Test report (Phase 5 snapshot)

*Preserved source: former `docs/FINAL_PROJECT_RELEASE/FINAL_TEST_REPORT.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### Final Test Report (Phase 5)

All results below were **executed locally** on 2026-12-21 against the local API (`:3011`), Vite (`:8080`) and local MySQL. Nothing was run against staging (none exists) or production.
"Pre-existing" = already failing / erroring at `HEAD 72b8fd0`.

##### 1. Quality gates vs. baseline

| Check | Baseline (start of Phase 5) | Now | Notes |
|---|---|---|---|
| Frontend tests | 313 pass / 2 fail | **313 pass / 2 fail** (75 files) | the 2 failures are pre-existing stale assertions (§4); no frontend runtime code changed in Phase 5 |
| Server tests | 166 pass / 1 fail | **195 pass / 0 fail** (38 files) | +28 new (`phase5-security.test.ts`), F-13 failure fixed |
| Frontend TypeScript (`tsc -p tsconfig.app.json`) | 99 errors | **15 errors** | 0 new vs `HEAD` (HEAD = 101); 84 removed with **type-only** edits (`src/types/*`, 4 casts in `question-normalization.ts`) |
| Server TypeScript | 0 | **0** | |
| ESLint | 68 problems | **64 problems** (42 errors, 22 warnings) | 4 `prefer-const` fixed; Phase 4 evidence scripts excluded from lint; nothing suppressed in product code |
| Frontend build | passes | **passes** | chunk-size warning only (pre-existing) |
| Server build (`tsc`) | passes | **passes** | |

Remaining 15 TypeScript errors (all pre-existing, none runtime-relevant): `QuestionCard` prop typing (3), `SurveySidebar` `defaultOpen` prop, `AnswersTab` prop, `ComputedFieldsCard` value type, `FormSettingsCard` union, `expression-runtime` return type, `CustomDomainRoutePage`, `PublicSurvey` Json-typed settings (5). They need component-level refactors, which is outside "no risky refactoring".

##### 2. Server automated tests (new in Phase 5: 28)

`server/tests/phase5-security.test.ts`: session-token rules (challenge / scoped / expired / wrong secret / `alg=none`), CORS origins (explicit only, no wildcard, legacy fallback + warning, preflight, rejected origin, exposed headers), security headers, liveness vs readiness (DB down → 503 generic), rate-limit classroom scenario, session flood, response-id cap, strict unlock limit, headers, overrides, `X-Forwarded-For` hop handling, limiter memory ceiling.

##### 3. Real-HTTP / browser evidence

| Test | Result |
|---|---|
| Server validation probe, enforce (34 cases, groups 1–3) | **identical to Phase 4 "after"** (`evidence/enforce_group*.json`) |
| Same probe in `monitor` mode (17 cases, second API instance) | all accepted (201), **14** `[answer-validation:monitor]` log lines, no personal data in them (`evidence/monitor_mode_log_excerpt.txt`) |
| Rate-limit probe | 500 events / 50 sessions: 0 false 429; 125-event single-session flood: 120 × 404 then 5 × 429 (404 = non-existent code, only the limiter is exercised); unlock: 10 then 2 × 429; spoofed `X-Forwarded-For` does not change the bucket |
| Local CORS | allowed origin 204 + credentials; `https://evil.example.com` 403; production-mode instance with `ALLOWED_ORIGINS=https://staging.example.com`: staging 200, production Vercel origin **403**, HSTS present |
| `/api/health/ready` against the real local MySQL | 200 `{"status":"ok","database":"ok"}` |
| Respondent request count (6-page survey) | 1 GET + 1 session + 10 insight events + 1 submit |
| **Browser Back / Forward** (NPS survey) | the app does not push a history entry per page (history length unchanged by Start / Next). Back from page 2 leaves the survey (previous history entry). Forward returns to the welcome card; **Start survey resumes at "Page 2 of 3, 67 %" with saved answers**; Previous shows page 1 with score 9 selected and the follow-up text intact |
| NPS flow | promoter 9 with **required** follow-up: Next blocked until text entered; passive 7 with optional follow-up: passes; Submit → "Response submitted" |
| Duplicate submission | replay of the same `responseId` + valid token → **400 "Response has already been submitted"** |
| Tampered token | replay with a forged `x-response-session-token` → **403** |
| Mobile 390×844 (NPS respondent) | `scrollWidth = 390`, 0 elements beyond the right edge, readable layout (`screenshots/01-respondent-nps-mobile-390.png`) |
| Backup / restore **procedure** (local) | `mysqldump --single-transaction` of the local DB (587 KB) restored into a scratch database: Survey 15/15, SurveyResponse 154/154, User 7/7, SurveyInsightEvent 521/521, recordings 0/0, id checksum identical; scratch DB dropped |

##### 4. The 2 failing frontend tests (pre-existing, analysed)

| Test | Cause | Decision |
|---|---|---|
| `question-inline-editor › renders a non-interactive respondent answer sketch for text blocks` | asserts the label "Respondent answer field"; the editor renders "Short answer preview" (UI wording changed in an earlier upstream commit) | not touched: updating the expectation is a product-wording decision |
| `responses-layout › does not render the old responses hero or insights-rail controls in summary mode` | asserts container class `max-w-6xl`; the Answers tab now uses the `full` width (`max-w-none`) | not touched, same reason |

Both are stale expectations, not regressions: they fail identically at `HEAD`.

##### 5. NOT TESTED / BLOCKED (need the owner's sign-in)

Answers tab desktop + 390 px, real CSV download, NPS editor edit-save-reload and analytics, logic-editor warnings / AND-OR groups / save-reload, bulk delete with disposable data, all editor (builder) scenarios (create / edit / every question type / randomization settings / validation warnings), editor on mobile, existing-survey regression in the editor. **No substitute evidence was fabricated.** See [PENDING_ITEMS_CONSOLIDATED](#src-docs-final-project-release-pending-items-consolidated) P3-1 … P3-5.

Note: the `monitor`-mode probe stored a few deliberately malformed bodies (e.g. `answers` as a string) in the local database — the expected behaviour of monitor mode and one reason it is only a short observation window.

##### 6. Counts of local test data

The local test survey `Phase 3 – Randomization & Flow Test` now holds > 100 responses created by probes; they are fictional local data. No existing survey or response was deleted or reset.

<a id="src-docs-testing-report"></a>

### 16.4.2 — Testing report (earlier program)

*Preserved source: former `docs/TESTING_REPORT.md`.*

#### Testing Report

Date: 2026-03-26 (migration workstream)  
Scope: PostgreSQL → MySQL migration of Open Survey Builder (local clone)

##### Phase 2B — Isolated MySQL 8 (executed)

| Item | Result |
|------|--------|
| Environment | Homebrew `mysql@8.0.46`, isolated datadir `/tmp/osb-phase2b-mysql`, port **3307**, empty DB `osb_phase2b_test` |
| `prisma migrate deploy` | **PASS** — applied `20260326120000_mysql_init` |
| Tables | **14 app tables** (+ `_prisma_migrations`) |
| Unique indexes (non-PK) | **7** |
| Foreign keys | **18** |
| CRUD smoke (`server/scripts/phase2b-crud-smoke.mjs`) | **PASS** — User/Team/Folder/Survey/SurveyResponse + JSON/null/unique/relations |

##### Automated suites (this environment)

| Suite | Command | Result | Notes |
|-------|---------|--------|-------|
| MySQL URL parser + config | `npx vitest run tests/lib/mysql-url.test.ts tests/config.test.ts` (in `server/`) | **PASS** (7/7) | Migration-related |
| Backend Vitest (full) | `npm --prefix server test` | **75 passed / 3 failed** | Failures are pre-existing mocks/assertions, not MySQL-provider bugs (see below) |
| Frontend Vitest | `npm test` | Mixed; several UI assertion failures appear pre-existing | Root config now excludes `server/**` |

###### Backend failures (not introduced by MySQL adapter swap)

1. `capabilities.test.ts` — expects `passwordReset.enabled === false` even when `PASSWORD_RESET_ENABLED=true` (capability gating logic vs test expectation).
2. `surveys.ownership.test.ts` — spy assertion omits newer `include.team` select used by `getSurveys`.
3. `auth.security.test.ts` — incomplete Prisma mock (`user.count` missing) when run under some Vitest roots.

None of these exercise SQL dialect differences.

##### Phase 4 — Fresh MySQL live E2E (executed 2026-12-16)

Full write-up: [[PHASE4_REPORT](#src-docs-phase4-report)](#src-docs-phase4-report). Evidence: `docs/phase4-evidence/`.

| Case | Status | Notes |
|------|--------|-------|
| Isolated MySQL 8 + `open_survey_test` + migrate deploy | **PASS** | Port 3308; 14 tables, 18 FKs, 7 uniques |
| Live API E2E (`phase4-api-e2e.mjs`) | **PASS 19/19** | Fresh DB; real MySQL; no Prisma mocks |
| Browser: landing, auth, dashboard, editor, publish, public, answers | **PASS** | API on 3011; Vite 8080 |
| Public submit UI | **PASS*** | *Cold load can stick on Preparing… (pre-existing session race); submit verified after draft seed + MySQL row |
| Backend Vitest | **75/78** | Same 3 pre-existing failures |
| Frontend Vitest | **94/104** | Pre-existing UI assertion failures |
| `backup.sql` restore | **NOT RUN** | Dump still 0 bytes |
| Recordings / SMTP / custom domains / Vercel deploy | **NOT RUN / blocked** | External or out of Phase 4 scope |

##### Blockers (post–Phase 4)

1. **Await operator approval** before any production/Vercel deployment.
2. **`backup.sql` is 0 bytes** — restore path still unvalidated.
3. **API hosting** — Vercel SPA-only; Express must be hosted separately ([DEPLOYMENT](#src-docs-deployment)).
4. Optional: fix public response-session **Preparing…** race before public launch.

##### Local Phase 4 recreate

```bash
# Isolated MySQL already documented in Appendix A (earlier-program Phase 4 report)
cd server && npx prisma migrate deploy
NODE_ENV=development node dist/index.js   # PORT from .env (3011 locally)
# Frontend: VITE_API_URL=http://127.0.0.1:3011/api npm run dev -- --host 127.0.0.1 --port 8080
API_BASE=http://127.0.0.1:3011 node scripts/phase4-api-e2e.mjs
```

<a id="src-docs-feature-release-readiness-phase-4-full-regression-test-report"></a>

### 16.4.3 — Full regression test report (Phase 4)

*Preserved source: former `docs/FEATURE_RELEASE_READINESS_PHASE_4/FULL_REGRESSION_TEST_REPORT.md`.*

#### Full Regression Test Report

Date: 2026-12-21 · Environment: local only (Vite `:8080`, API `:3011`, local MySQL). All test surveys are fictional. Nothing ran against staging (none exists) or production.

Legend: **PASS-B** = verified in a real browser this phase · **PASS-API** = verified against the running local API · **PASS-T** = automated test only (not a browser check) · **BLOCKED** = needs a signed-in browser session · **NOT TESTED** = not exercised, stated openly.

##### 1. Automated suites (final run)

| Suite | Baseline (end of Phase 3) | Phase 4 | Delta |
|---|---|---|---|
| Frontend tests (`npx vitest run`) | 306 pass / 2 fail | **313 pass / 2 fail** (75 files) | +7 new, no new failures |
| Server tests (`cd server && npx vitest run`) | 127 pass / 1 fail | **166 pass / 1 fail** (37 files) | +39 new, no new failures |
| Frontend `tsc -p tsconfig.app.json` | 99 errors | **99 errors** | 0 new, 0 in Phase 4 files |
| Server `tsc --noEmit` | 0 | **0** | — |
| ESLint (`eslint .`) | 68 problems | **68 problems** (46 errors, 22 warnings) | 0 new, 0 in Phase 4 files |
| Frontend `vite build` | OK | **OK** (chunk-size warning, pre-existing) | — |
| Server `npm run build` (`tsc`) | OK | **OK** | — |

The 3 failing tests are the same three as in Phases 2–3 (see §6). Phase 1/2/3 test files (`phase1-demo-logic`, `phase2-*`, `phase3-*`, `date-time-pickers`, server `survey-termination`, `phase3-terminated-consumers`, `partial-submissions`, `duplicate-protection`, …) all pass inside these full runs.

New Phase 4 tests:
* `server/tests/phase4-answer-validation.test.ts` — 37 tests (unit, endpoint, public-payload, token handling, legacy shapes).
* `server/tests/phase4-rate-limit-prune.test.ts` — 2 tests.
* `tests/phase4-server-validation-parity.test.ts` — 7 tests incl. 500-case seeded client/server fuzz (mutation-checked).

##### 2. Survey editor

| Area | Status | Evidence |
|---|---|---|
| Create / edit / save / reload | **BLOCKED** (no login) | — |
| All question types render/normalise | PASS-T | `question-normalization`, `phase2-normalization`, editor SSR tests |
| Required / optional | PASS-T | `answer-values`-based tests, parity test |
| Conditional logic, AND / OR / groups | PASS-T | `phase2-logic-operators`, `phase3-flow-parity` (600-case fuzz) |
| Show/hide, termination, skip-to-page / question | PASS-T + **PASS-B (respondent side)** | §3 |
| Randomization of options / groups, fixed first/last | PASS-T + **PASS-B** | §3 |
| NPS config persistence | PASS-T | `phase2-nps`, `phase2-normalization` — editor save/reload BLOCKED |
| Date / time / date-range, dropdowns | PASS-T | `date-time-pickers.test.tsx` |
| Invalid-rule warnings | PASS-T | `validateLogicConfiguration` tests — visibility in the editor UI BLOCKED |

##### 3. Respondent experience (real browser, fictional survey `0kG4QaGRMVs`)

| Check | Desktop 1440×900 | Mobile 390×844 | Evidence |
|---|---|---|---|
| Loading / welcome → start | PASS-B | PASS-B | scrollWidth = viewport width on welcome and page 1 |
| Pagination, progress ("Page 3 of 5 · 60 %") | PASS-B | PASS-B ("Page 2 of 3 · 67 %" on the skip path) | screenshots 03, 04, 07, 09 |
| Previous / Next | PASS-B (Previous kept the typed TARGET value) | PASS-B (button present) | |
| Required validation on Next | PASS-B (ROUTE, NUM, hidden-required) | PASS-B (ROUTE toast legible, no clipping) | screenshots 02, 03, 07 |
| Hidden question shown by logic then required | PASS-B (HIDDEN-REQUIRED appeared after choosing "Walk" and blocked Next) | — | screenshot 04 |
| Skip to question/page (branching) | — (API-verified) | PASS-B ("Skip…" jumped to TARGET, 3-page path) | screenshot 09 |
| Termination | PASS-B (state restored after refresh) | PASS-B ("Screened out" screen; stored as `terminated`) | screenshots 01, 08 |
| Randomization | PASS-B (accessibility snapshot: RAND groups shuffled — Echo, Bravo, Charlie, Alpha, Delta — while FIXED-FIRST / FIXED-LAST stayed first/last, "Other (fixed last)" always last, option order differs per group) | — | snapshot of page 1 |
| Refresh / restore | PASS-B (draft restored to page 5 of 5 after reload) | — | |
| Submission | PASS-B ("Response submitted" / "Thank you!") | PASS-B | screenshots 05, 10 |
| Submission retry after an HTTP 429 | — | PASS-B (UI: "Submission failed – Too many requests"; Submit again after the limiter reset succeeded) | see finding F-08 |
| Browser Back button | NOT TESTED | NOT TESTED | |
| Duplicate protection (setting on) | PASS-T (`duplicate-protection.test.ts`) | — | not exercised in browser (setting is off on the test survey) |
| NPS respondent screens | verified in Phase 3 (screenshots 02, 03, 06 of Phase 3) — **not re-run in Phase 4 browser** | | server NPS validation PASS-T/API |
| Horizontal overflow | none (1440) | none (`scrollWidth` = 390 on every page checked) | |

##### 4. Answers and analytics

| Area | Status |
|---|---|
| Summary, Submissions, terminated rows/status, completion rate, last received | **BLOCKED** (browser) · PASS-T (`phase3-terminated-consumers`, `responses-processor`, `responses-layout`\*) |
| NPS summary and question analytics | **BLOCKED** (browser) · PASS-T |
| Filters / pagination | **BLOCKED** (browser) · PASS-T |
| CSV download and contents | **BLOCKED** (real download) · PASS-T (injection protection `= + - @` prefixes, terminated rows, NPS columns) |
| Bulk delete with disposable data | **BLOCKED** · PASS-T (`response-deletion.validation`, `phase3-terminated-consumers` deletion cases) |

\* one test in `responses-layout.test.tsx` is a pre-existing failure (§6).

##### 5. Existing-survey compatibility

| Case | Status | Evidence |
|---|---|---|
| Survey without logic | PASS-T (server + client) | `phase4-answer-validation` legacy suite, `phase3-legacy-compat` |
| Old JSON / missing metadata / missing `options`, `isRequired` | PASS-T | same |
| Legacy `conditionalLogic` | PASS-T (client and new server validator) | |
| Legacy `jump_to_page` | PASS-T | `phase3-legacy-compat`, `phase3-flow-parity`; also live in the flow survey |
| Old statuses (`submitted`, `partial`, `draft`) | PASS-T | `partial-submissions`, Phase 3 population tests |
| Saved responses remain readable | PASS-T (no schema/data change) | |
| Real 42-question "Complete Controls Demo" JSON through the new validator | PASS (offline read-only run) | `evidence/offline_demo_survey_check.ts`: full valid set accepted, empty rejected |
| **Production data** | **BLOCKED** | see [PRODUCTION_COMPATIBILITY_AUDIT](#src-docs-feature-release-readiness-phase-4-production-compatibility-audit) |

##### 6. Failing tests (all pre-existing, unchanged, not hidden or weakened)

| Test | Failure | Classification |
|---|---|---|
| `tests/question-inline-editor.test.tsx` › renders a non-interactive respondent answer sketch for text blocks | markup expectation | pre-existing (Phase 1) |
| `tests/responses-layout.test.tsx` › does not render the old responses hero or insights-rail controls in summary mode | markup expectation | pre-existing (Phase 1) |
| `server/tests/config.test.ts` › builds a production-safe config from explicit env | expects one origin; code also merges the production Vercel origin | pre-existing (finding F-13) |

##### 7. Classification of issues

| Class | Items |
|---|---|
| Pre-existing, unchanged | the 3 failing tests; 99 frontend `tsc` errors; 68 ESLint problems; chunk-size warning |
| New regressions | **none** found (every count equals the baseline apart from added passing tests) |
| Fixed in Phase 4 | F-01…F-05, F-07 (see the audit) |
| Remaining | F-06, F-08 (decision), F-09…F-13, F-17; BLOCKED browser checks; Back-button not tested |

##### 8. Test data created in this phase

Real-API probes and browser runs created fictional **submitted/terminated rows on the Phase 3 flow survey `0kG4QaGRMVs`** only. No demo-survey, production or existing-user data was modified or deleted.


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

### 17.2 Preserved browser-test documents
<a id="src-docs-end-to-end-audit-report"></a>

### 17.2.1 — End-to-end audit report

*Preserved source: former `docs/END_TO_END_AUDIT_REPORT.md`.*

#### End-to-End Audit Report — Open Survey Builder

**Audit date:** 2026-12-17  
**Mode:** Audit / testing only — **no code changes, migrations, deployments, or destructive deletes**  
**Production frontend:** https://open-survey-builder.vercel.app/  
**Production backend:** https://api-production-ea2740da.up.railway.app  
**API base:** https://api-production-ea2740da.up.railway.app/api  

**Accounts used:** Dedicated `*.example.test` Phase4 admin + newly registered/approved `e2e.audit.*@example.test`. No production-tenant customer data used. Dedicated audit surveys/folders created; **authenticated deletes intentionally skipped**.

**Policy:** Nothing is marked PASS unless executed and verified in this audit.

---

##### 1. Executive summary

| Metric | Count |
|--------|------:|
| Total discrete checks logged | **83** |
| **PASS** | **64** |
| **FAIL** | **8** |
| **BLOCKED** | **1** |
| **PENDING / NOT RUN** | **10** |

> **Count reconciliation (2026-12-17 Phase 2):** Section 11 previously claimed 64/7/5/2 while its own area rows summed to 70/8/10/1, and the executive total (78) did not match either. Recounters walked §§2–3 feature rows once (no double-counting of infra vs pages). Corrected totals: **83** checks = **64 PASS + 8 FAIL + 10 PENDING + 1 BLOCKED**. FAIL includes BUG-1…BUG-7 plus incomplete Google/2FA capability surfaces. BLOCKED is Direct MySQL CLI only (profile nav timeout recovered and is not blocked).

**Overall project completion (production-ready estimate):** **~77%**

Core auth → create/edit/publish → public respond → answers pipeline works against Railway MySQL. Gaps remain in advanced question UX (likert/matrix mapping), revision restore side-effects, some API error handling, disabled capabilities (Google/SMTP/payments/2FA/reCAPTCHA), and incomplete E2E coverage of conditional logic / recordings upload / CSV export click paths.

---

##### 2. Environment verified

| Check | Result | Evidence |
|-------|--------|----------|
| Frontend HTTP 200 | **PASS** | Landing, login, SPA routes |
| Backend `GET /health` | **PASS** | `{"status":"ok"}` |
| FE bundle → Railway API | **PASS** | Live browser calls to `api-production-ea2740da.up.railway.app` |
| MySQL via app CRUD | **PASS** | Create survey/folder/response/team invite; list persists |
| Direct SQL shell | **BLOCKED** | No DB CLI used this pass (avoid proxy credential exposure) |

---

##### 3. Feature inventory & results

###### 3.1 Pages / routes (HTTP + browser)

| Feature | Result | Notes |
|---------|--------|-------|
| Landing `/` | **PASS** | Renders; Get Started → `/login` |
| Login `/login` | **PASS** | Sign-in works; Google button **disabled** (capability off) |
| Reset password `/reset-password` | **PASS** (page load) | Route 200; full reset flow **PENDING** (SMTP off) |
| Pending approval route | **PASS** (HTTP) | 200 SPA |
| Dashboard `/dashboard` | **PASS** | Lists surveys/folders after login |
| Editor `/survey/:id` | **PASS** | Edit / Design / Settings / Answers / Recordings / Share |
| Public `/p/:code` | **PASS** | Password gate + welcome + questions |
| Profile `/profile` | **PASS** | Personal Info, Team, Settings tabs |
| Admin `/admin` | **PASS** | Pending access requests UI |
| 404 `*` | **PASS** (HTTP) | Unknown path still returns SPA 200 (client 404 expected) |
| Empty `/survey/` | **PASS** (loads) | Loading shell; invalid id UX soft |

###### 3.2 Authentication & account

| Feature | Result | Notes |
|---------|--------|-------|
| Register (strong password) | **PASS** | Creates `pending` user |
| Register weak password | **PASS** | 400 min 8 chars |
| Pending login gate | **PASS** | Blocked until approve |
| Admin approve user | **PASS** | Dedicated audit user approved |
| Login valid | **PASS** | Admin + approved audit user |
| Login invalid | **PASS** | 400 Invalid credentials |
| GET/PUT profile | **PASS** | Name update verified then restored |
| Account export | **PASS** | JSON export keys present |
| Password reset request | **PASS*** | Returns generic success message while `passwordReset.enabled=false` (no email expected) |
| Change password UI | **PENDING** | Not exercised end-to-end |
| Delete account | **PENDING** | Skipped (destructive) |
| Google OAuth | **FAIL (incomplete)** | Capability disabled; UI disabled — not implemented |
| 2FA | **FAIL (incomplete)** | Capability disabled — not implemented |

\*Behavioral PASS for API contract; product incompleteness tracked under missing features.

###### 3.3 Surveys, folders, publishing

| Feature | Result | Notes |
|---------|--------|-------|
| List surveys | **PASS** | |
| Create survey | **PASS** | Multi-type + advanced-type payloads |
| Get by id (auth) | **PASS** | |
| Get by id (unauth) | **PASS** | **401** (security remediation live) |
| Update / rename | **PASS** | |
| Publish + `publicCode` | **PASS** | |
| Public get by code | **PASS** | |
| Folder create/rename | **PASS** | Folder appears in sidebar |
| Folder delete | **PENDING** | Skipped (non-destructive policy) |
| Survey delete (unauth) | **PASS** | 401 |
| Survey delete (auth) | **PENDING** | Skipped |
| Share panel | **PASS** | Public link + team sharing UI |
| Design theme tab | **PASS** | Colors/fonts/branding/OG fields |
| Settings tab | **PASS** | Password, retention, popup embed, recording toggles visible |
| Revisions list | **PASS** | API |
| Revision restore | **FAIL** | See bugs §5.1 — restore left survey **unpublished** |

###### 3.4 Questions / types

| Type | Persist API | Public/editor render | Result |
|------|-------------|----------------------|--------|
| text | **PASS** | **PASS** | Working |
| multipleChoice | **PASS** | **PASS** (label click) | Working; radio control click often intercepted |
| checkboxes | **PASS** | **PASS** (controls present) | Click interception issues |
| likert5/7/10 | **PASS** persist | **FAIL** empty controls when `options: []` | Likert renderer maps `question.options` only — API create without defaults yields blank scale |
| matrix / ranking / fileUpload / signature | **PASS** persist | **FAIL / incomplete** | Stored in MySQL; editor mobile snapshot did not surface labels; FE `dbSurveyToSurvey` drops `rows`/`columns` and may mishandle string `options` |
| payment / recaptcha | N/A | **FAIL (incomplete)** | Capability disabled; not production-usable |
| Content blocks (title/heading/etc.) | **PENDING** | Not inserted via UI this pass | |
| Conditional logic | Code present | **PENDING** | Not configured/tested E2E |

###### 3.5 Responses, answers, insights

| Feature | Result | Notes |
|---------|--------|-------|
| Start response session | **PASS** | |
| Submit answers (API, multi-type) | **PASS** | Stored; listable |
| List responses | **PASS** | |
| Answers → Submissions UI | **PASS** | “1 of 1 responses” |
| Answers → Summary UI | **FAIL (UX)** | After revision restore: “Some submissions no longer match…” + “No responses match your filter” despite 1 submission |
| Insights track (`form_view`) | **PASS** | 204 with valid schema |
| Insights track bad payload | **PASS** (validation) | 400 Required / invalid enum |
| Insights dashboard GET | **PASS** | |
| CSV export button | **PENDING** | Visible; download not verified |
| Diagnostics tab | **PENDING** | Button present; not opened deeply |

###### 3.6 Teams

| Feature | Result | Notes |
|---------|--------|-------|
| List/create teams API | **PASS** | |
| Members / invitations API | **PASS** | Invite created |
| Profile → Team UI | **PASS** | Teams, Invite, Edit, Delete Team controls visible |
| Assign survey to team (Share) | **PASS** (UI) | “Not shared with a team” control present (disabled until team selected) |
| Accept/reject invitation E2E | **PENDING** | Invitee flow not completed |

###### 3.7 Uploads / recordings

| Feature | Result | Notes |
|---------|--------|-------|
| Avatar `POST /api/upload` | **PASS** | Returns `/uploads/avatars/...` |
| List recordings | **PASS** | Empty list 200 |
| Recording upload (no multipart) | **FAIL** | **500** Internal server error (should be 400) |
| Recording upload happy path | **PENDING** | Browser media permission flow not run |
| Recording settings toggle | **PASS** (UI visible) | |

###### 3.8 Security (executed)

| Check | Result |
|-------|--------|
| Unauth survey by UUID | **PASS** 401 |
| Form password hash sanitized in API | **PASS** |
| Password gate lock/unlock | **PASS** |
| IDOR foreign survey/responses | **PASS** 403 |
| CORS (FE live origin) | **PASS** |
| Account password policy | **PASS** |
| Redirect XSS hardening (prior remediation) | **PASS** (code deployed; not re-probed this pass beyond presence) |

###### 3.9 Responsive

| Check | Result |
|-------|--------|
| Desktop editor / dashboard / answers | **PASS** |
| Mobile 390×844 public + editor shell | **PASS** | Layout loads; sidebar dense on mobile |

---

##### 4. Working features (summary)

- Landing, login/logout, pending-approval gate, admin approve
- Dashboard survey list, folders, new survey, editor chrome
- Design / Settings / Share / Answers submissions
- Publish + public URL + password protection
- Response session + submit + retrieve (API + submissions UI)
- Teams API + Profile Team management UI
- Avatar upload, account export, insights (correct payload), revisions list
- Security remediations for UUID leak + form password hashing still hold

---

##### 5. Broken features and bugs

###### 5.1 Critical / High

###### BUG-1 — Revision restore unpublishes live survey  
**Severity:** High  
**Result:** **FAIL**  
**Steps to reproduce:**
1. Publish survey (confirm `GET /api/surveys/public/:code` → 200).  
2. `GET /api/surveys/:id/revisions` → note a revision id.  
3. `POST /api/surveys/:id/revisions/:revisionId/restore`.  
4. Observe survey `isPublished=false`.  
5. `GET /api/surveys/public/:code` → **404** “not published”.  
**Impact:** Restoring history silently takes a form offline; public links break until manual republish.  
**Observed on:** survey `2a933290-cbfe-46b8-8ad7-43da76a1384b` / code `Ryb7IAd1y0s`.

###### BUG-2 — Likert scales render with zero choices when options empty  
**Severity:** High (for Likert UX)  
**Result:** **FAIL**  
**Steps:**
1. Create survey via API with `type: likert5|7|10` and `options: []`.  
2. Publish and open public form.  
3. Likert headings appear; **no selectable scale controls** (`LikertScaleRenderer` iterates `question.options`).  
**Impact:** Respondents cannot answer Likert questions created without pre-seeded options.

###### BUG-3 — Advanced question fields incomplete in FE mapping  
**Severity:** High  
**Result:** **FAIL / incomplete**  
**Steps:**
1. `POST /api/surveys` with matrix (`rows`/`columns`), ranking, fileUpload, signature.  
2. Confirm API returns types persisted.  
3. Open `/survey/:id` in editor.  
4. Question titles/matrix structure not reliably visible; `dbSurveyToSurvey` does not map `rows`/`columns` (and string options may not match `{id,text}` expectation).  
**Impact:** Advanced types “exist” in DB but editor/public UX is incomplete/broken for API-shaped payloads.

###### 5.2 Medium

###### BUG-4 — Answers Summary empty/mismatch after structure change  
**Severity:** Medium  
**Result:** **FAIL (UX)**  
**Steps:** Open Answers → Summary on survey after revision restore / structure change.  
**Observed:** “Some submissions no longer match the current survey structure” and “No responses match your filter criteria” while Submissions still shows 1 response.

###### BUG-5 — Choice control clicks intercepted by overlay divs  
**Severity:** Medium  
**Result:** **FAIL (partial)**  
**Steps:** On public multi-choice/checkbox form, click radio/checkbox control refs → “Click target intercepted” by non-interactive `<div>`. Labels sometimes work.  
**Impact:** Accessibility / automation / some users may struggle to select options.

###### BUG-6 — Recording upload without file returns 500  
**Severity:** Medium  
**Result:** **FAIL**  
**Steps:** `POST /api/surveys/recordings/upload` with empty/non-multipart body → **500** `{message: Internal server error}` instead of 400.

###### 5.3 Low

###### BUG-7 — Checkbox options display A/B/C after creating with X/Y/Z  
**Severity:** Low  
**Result:** **FAIL (data display)**  
**Possible cause:** option normalization / revision restore rewriting options. Needs deeper fix in follow-up.

---

##### 6. Missing or incomplete functionality

| Item | Status |
|------|--------|
| Google Auth | Not implemented (capability false) |
| Password reset email delivery | Requires SMTP; capability false |
| Two-factor auth | Not implemented |
| Payment questions | Capability false |
| reCAPTCHA | Capability false |
| Email notification delivery from Settings | UI present; SMTP not configured |
| Team invitation accept/reject full E2E | API exists; browser invitee flow not completed |
| Conditional logic E2E | Logic hooks exist; not tested end-to-end |
| Recording capture/upload happy path | Not run (permissions) |
| Auth survey/folder delete | Intentionally not run |
| CSV download verification | Button only |
| Custom domains | Controllers exist; routes not mounted (prior security review) |

---

##### 7. API and database issues

| Issue | Result |
|-------|--------|
| MySQL connectivity via Prisma | **PASS** |
| Insight event validation strictness | **PASS** (easy to misuse with wrong `eventType`) |
| Recording upload error handling | **FAIL** (500) |
| Revision restore publish flag | **FAIL** |
| Direct DB integrity/index inspection | **BLOCKED** |
| Destructive delete endpoints | **PENDING** (policy) |

Dedicated audit artifacts left in prod (non-deleted): folder `E2E Folder Renamed …`, surveys `E2E Full Types…`, `E2E Adv Types…`, invite `invite.…@example.test`, approved user `e2e.audit.…@example.test`.

---

##### 8. Security issues (residual)

| Item | Severity | Notes |
|------|----------|-------|
| Multi-instance in-memory rate limits | Medium | Still process-local |
| Client-settable `publicCode` | Low | Uniqueness only |
| Password-reset tokens / SMTP path | Low | Feature off |
| Public MySQL TCP proxy (ops) | Medium | Prefer private networking |
| Critical/High UUID + form-password leaks | **PASS (fixed)** | Verified still 401 / sanitized |

---

##### 9. UI/UX issues

- Likert blank scales when options missing  
- Choice click hit-target overlays  
- Answers Summary confusing after restore  
- Landing claims “conditional logic, branching, analytics” while some of those paths are incomplete or unproven  
- Google / Forgot-password affordances appear but are disabled or non-delivering  

---

##### 10. Priority roadmap (pending tasks)

###### Critical
1. Fix revision restore to preserve `isPublished` / public availability (or explicit confirm).  
2. Ensure Likert (and scale) blocks always seed default options in create/editor/API.  

###### High
3. Complete FE type mapping for matrix (`rows`/`columns`), ranking, fileUpload, signature (and normalize option shapes).  
4. E2E test + fix public renderers for advanced types.  
5. Fix Answers Summary filtering after structure/revision changes.  

###### Medium
6. Harden recording upload validation (400 not 500).  
7. Fix choice control hit areas / a11y.  
8. Verify CSV export download.  
9. Complete conditional-logic UI E2E.  
10. Recording upload happy-path test.  
11. Shared rate-limit store if scaling API replicas.  

###### Low
12. SMTP for real password reset + notification emails.  
13. Server-only `publicCode` generation.  
14. Hide or clearly gate unimplemented capabilities (Google/payment/2FA) in marketing copy.  
15. Private MySQL networking.  
16. Authenticated delete regression tests in a disposable environment (not prod).  

---

##### 11. Counts by area (executed)

| Area | PASS | FAIL | PENDING | BLOCKED | Source |
|------|-----:|-----:|--------:|--------:|--------|
| Infra / env (§2) | 4 | 0 | 0 | 1 | FE/API/MySQL app; Direct SQL CLI blocked |
| Pages / routes (§3.1) | 11 | 0 | 0 | 0 | Landing→admin/404/empty editor |
| Auth / account (§3.2) | 9 | 2* | 2 | 0 | Google/2FA incomplete FAIL; change-password + delete PENDING |
| Folders / surveys / publish (§3.3) | 13 | 1 | 2 | 0 | Restore FAIL; folder/survey auth delete PENDING |
| Question types (§3.4) | 3 | 3 | 2 | 0 | Core 3 PASS; Likert + advanced + payment FAIL; content/conditionals PENDING |
| Responses / insights / answers UI (§3.5) | 7 | 1 | 2 | 0 | Summary FAIL; CSV + diagnostics PENDING |
| Teams (§3.6) | 5 | 0 | 1 | 0 | Invitee accept/reject PENDING |
| Uploads / recordings (§3.7) | 3 | 1 | 1 | 0 | Bare upload 500 FAIL; happy-path PENDING |
| Security (§3.8) | 7 | 0 | 0 | 0 | Includes prior remediations re-checked |
| Responsive (§3.9) | 2 | 0 | 0 | 0 | Desktop + mobile shells |
| **Total** | **64** | **8** | **10** | **1** | **83** |

\*Incomplete capabilities counted as FAIL (incomplete), not runtime crashes.

---

##### 12. Overall completion percentage

| Layer | Estimate | Rationale |
|-------|----------|-----------|
| Core survey lifecycle | ~90% | Create→publish→respond→view works |
| Auth & admin | ~85% | Missing Google/2FA/SMTP reset delivery |
| Question type coverage | ~55% | Core types OK; Likert/advanced incomplete |
| Collaboration (teams) | ~75% | API+UI present; invitee E2E unfinished |
| Analytics/insights/recordings | ~60% | Insights OK; recordings/CSV incomplete |
| Hardening / ops | ~70% | Security remediations live; residual Medium items |
| **Weighted overall** | **~77%** | Usable MVP+; not feature-complete vs marketing surface |

---

##### 13. Blockers called out

1. **BLOCKED:** Direct MySQL verification without exposing Railway proxy credentials.  
2. **PENDING (policy, not blocked):** Authenticated delete tests and account deletion not run on production.  
3. **Product blockers to “fully functional” marketing claim:** Google auth, SMTP reset/notifications, payment/reCAPTCHA, solid advanced question UX, safe revision restore.

---

##### 14. Evidence references

- API matrix JSON: `/tmp/osb_e2e_audit_1797491693.json` (local auditor machine)  
- Dedicated public code exercised: `Ryb7IAd1y0s`  
- Prior security deploy docs: [FINAL_PRODUCTION_AUDIT_REPORT](#src-docs-final-production-audit-report), [SECURITY_REMEDIATION_REPORT](#src-docs-security-remediation-report)

---

##### 15. Verdict

Open Survey Builder on Vercel + Railway MySQL is **operational for the core research form workflow** and recent Critical/High security fixes remain verified. It is **not fully production-complete** relative to the full editor capability surface (advanced questions, revision restore safety, recordings robustness, and disabled enterprise capabilities).

**Next phase (when approved):** fix BUG-1..BUG-6 in priority order, then re-run this audit checklist — still without destroying non-audit tenant data.

<a id="src-docs-final-production-audit-report"></a>

### 17.2.2 — Production audit report

*Preserved source: former `docs/FINAL_PRODUCTION_AUDIT_REPORT.md`.*

#### Final Production Audit Report

**Date:** 2026-12-16 (updated after security remediation deploy)  
**Frontend:** https://open-survey-builder.vercel.app/  
**Backend:** https://api-production-ea2740da.up.railway.app  
**API base (frontend `VITE_API_URL`):** https://api-production-ea2740da.up.railway.app/api  

**Overall readiness:** Core survey lifecycle works in production. **Critical form-password hashing** and **High published-UUID leak** remediations are **deployed and independently verified**. Remaining risks are Medium/Low (in-memory rate limits across multi-instance, client `publicCode`, SMTP reset tokens, ops DB proxy exposure).

**Policy:** No production data was reset, truncated, or deleted. Dedicated audit/probe records only. No secrets, passwords, or JWTs are recorded here.

---

##### Deployment identifiers (security remediation)

| Item | Value |
|------|--------|
| Git commit | `127d84100e014ab9d58b668ab36b32f1b1c8993d` (`fix: remediate form password hashing, survey UUID authz, and medium XSS/rate-limit gaps`) |
| Railway project | `open-survey-builder` (`8ea5a32f-05e9-4435-8eb8-edf37e01cbc1`) |
| Railway API deployment | `143aa6ee-ebbe-484d-9fb4-bb550745314e` |
| Railway API URL | https://api-production-ea2740da.up.railway.app |
| Vercel frontend URL | https://open-survey-builder.vercel.app/ |
| Vercel production JS bundle | `/assets/index-Q3vH144P.js` (replaced prior `index-B4v7Bgjx.js`) |
| `VITE_API_URL` in new bundle | **PASS** — still `https://api-production-ea2740da.up.railway.app/api` only |

Remediation detail: [SECURITY_REMEDIATION_REPORT](#src-docs-security-remediation-report).

---

##### 1. Frontend deployment status

| Check | Result | Evidence |
|-------|--------|----------|
| Vercel production | **PASS** | HTTP 200; `x-vercel-cache: HIT` |
| New security FE deploy | **PASS** | Bundle flipped to `index-Q3vH144P.js` after `127d841` push to `main` |
| Production API URL in bundle | **PASS** | Railway `/api` present; no localhost |
| Nested SPA routes | **PASS** | `/login`, `/dashboard`, `/survey/:id`, `/p/:code` |

---

##### 2. Backend deployment status

| Check | Result | Evidence |
|-------|--------|----------|
| Railway API online | **PASS** | `GET /health` → 200 `{"status":"ok"}` |
| Security deploy live | **PASS** | Unauthenticated `GET /api/surveys/:id` flipped from **200 → 401** after deployment `143aa6ee-…` |
| CORS | **PASS** | Vercel origin allowed (prior + continued FE↔API use) |
| DB migrate/reset on deploy | **PASS (none)** | No migrate/reset flags used; MySQL service remained Online |

---

##### 3. Database connectivity

| Check | Result | Notes |
|-------|--------|-------|
| App ↔ Railway MySQL | **PASS** | Login, CRUD, respond, responses list |
| Direct SQL COUNT | **BLOCKED** | No interactive DB shell used this pass |
| Data preserved | **PASS** | Existing surveys/responses still listed; additive probe surveys only |

---

##### 4. API integration status

| Check | Result | Evidence |
|-------|--------|----------|
| FE → Railway | **PASS** | Browser Network: `/api/auth/login`, surveys, responses on Railway host |
| Failed API (≥400) on dashboard load | **PASS** | No failed Railway resources observed post-login |

---

##### 5. Authentication test results (post-deploy)

| Test | Result | Notes |
|------|--------|-------|
| Existing Phase4 admin login | **PASS** | Browser + API |
| Logout clears token | **PASS** | `sb_auth_token` / `sb_user` cleared; `/login` |
| Protected `/dashboard` when logged out | **PASS** (prior pattern; logout landed on login) |
| Profile / surveys with JWT | **PASS** | 200 |

---

##### 6. Survey lifecycle (post-deploy)

Dedicated probes: **Security Remediation Probe…** (`publicCode=sMzB1VEcb5w`, password-gated) and new Untitled editor survey.

| Step | Result |
|------|--------|
| Create / edit in browser | **PASS** |
| Publish + public URL | **PASS** |
| Password gate unlock (browser) | **PASS** |
| Submit response (browser) | **PASS** — probe responses **2** |
| Retrieve responses (API + dashboard count) | **PASS** |
| Existing public `POpAofxBsMs` | **PASS** |

All question types / conditionals: still **NOT RUN** (unchanged scope).

---

##### 7. Security verification (mandatory post-Railway)

| # | Check | Result | Evidence |
|---|--------|--------|----------|
| 1 | Unauthenticated `GET /api/surveys/:publishedId` | **PASS** | **401** `No token provided` |
| 2 | `GET /api/surveys/public/:code` | **PASS** | **200** |
| 3 | Authenticated owner get-by-id | **PASS** | **200** with questions |
| 4 | Responses never expose `password` / `passwordHash` | **PASS** | create/publish/owner/public locked+unlocked checked |
| 5 | Password-protected unlock | **PASS** | API unlock **200** + browser Unlock form |
| 6 | New form passwords hashed (bcrypt path) | **PASS** | create returns `hasPassword: true`, no plaintext; gate requires unlock; stored via `prepareSurveySettingsForStorage` (direct DB hash string **BLOCKED** without SQL) |
| 7 | Existing user login | **PASS** | |
| 8 | Public publish + submit | **PASS** | respond **201**; dashboard count updated |

---

##### 8. Security findings (status after deploy)

| Severity | Finding | Status |
|----------|---------|--------|
| Critical | Form password hashing unused | **FIXED in production** |
| High | Published UUID full survey leak | **FIXED in production** (401 without auth) |
| Medium | Redirect / Figma `javascript:` href | **FIXED in FE bundle** (`getSafeHttpUrl`) |
| Medium | `trust proxy` unset | **FIXED** (`app.set('trust proxy', 1)`) |
| Medium | Weak new-password policy | **FIXED** (min 8 + letter + number for register/change/reset; existing logins OK) |
| Medium | In-memory rate limits multi-instance | **REMAINING** if scaling replicas |
| Low | Client-settable `publicCode` | **REMAINING** |
| Low | Reset tokens plaintext at rest | **REMAINING** (SMTP off) |
| Ops | Public MySQL TCP proxy surface | **REMAINING** |

---

##### 9. Performance (spot)

| Check | Result |
|-------|--------|
| Health / public API | **PASS** (responsive post-deploy) |
| FE HTML | **PASS** |

---

##### 10. Browser E2E (post FE+BE deploy)

| Check | Result |
|-------|--------|
| Login / logout | **PASS** |
| Create survey editor | **PASS** |
| Password unlock + submit | **PASS** |
| Response retrieval / counts | **PASS** |
| Desktop + mobile (390×844) public form | **PASS** |
| Failed Railway requests (observed) | **PASS** (none on dashboard sample) |

---

##### 11. Pre-deploy test hygiene

| Check | Result |
|-------|--------|
| Backend unit tests | **89/89 PASS** |
| `editor-shell-chrome` / `navigator.onLine` | **PASS** after test-env mock (no app behavior change) |
| Backend + frontend builds | **PASS** |

---

##### 12. Remaining blockers / follow-ups

1. Optional: shared-store rate limiting if running multiple API replicas.  
2. Optional: server-only `publicCode` generation.  
3. Optional: SMTP + hashed reset tokens.  
4. Optional: private networking for MySQL (avoid public TCP proxy).  
5. Broader question-type / conditional E2E still incomplete.

**No open Critical/High production blockers from the remediation set.**

---

##### 13. Scorecard (executed)

| Area | Result |
|------|--------|
| Frontend deployment | **PASS** |
| Backend deployment | **PASS** |
| Database connectivity (via app) | **PASS** |
| Direct DB CLI | **BLOCKED** |
| API integration | **PASS** |
| Authentication | **PASS** |
| Survey lifecycle (core) | **PASS** |
| Security Critical/High remediations | **PASS** (verified live) |
| Security overall residual | **PASS with Medium/Low remainders** |
| Browser E2E | **PASS** |

**Verdict:** Production Open Survey Builder is **functionally connected** to Railway MySQL and the reviewed **Critical/High security remediations are live and verified**. Ready for real users with residual Medium/Low hardening items tracked above.

## 18. Desktop and mobile QA

| Check | Desktop 1440 × 900 | Mobile 390 × 844 |
|---|---|---|
| No horizontal overflow (respondent) | PASS (`scrollWidth` = 1440) | PASS (`scrollWidth` = 390) |
| No clipped buttons / fields, readable text (respondent: welcome, questions, NPS, terminated, thank-you) | PASS | PASS |
| No console errors, no failed API calls during the run | PASS | PASS |
| Modal / popover / dropdown behaviour in the **editor** | **BLOCKED** (sign-in) | **BLOCKED** (sign-in) |
| Answers tab layout, tables, filters | **BLOCKED** (sign-in) | **BLOCKED** (sign-in) |

Emulation was set with `Emulation.setDeviceMetricsOverride` and cleared after each run so the owner's browser view is unchanged. Earlier phases recorded additional desktop/mobile evidence for the editor (see the preserved Phase 1–4 documents), but it was **not re-run** in this audit and is therefore not counted as re-verified.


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

### 20.2 Preserved environment documents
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
| `PUBLIC_RATE_LIMIT_*_MAX` | no | defaults (see [RATE_LIMIT_DECISION](#src-docs-final-project-release-rate-limit-decision)) | independent overrides allowed | – |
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
- [ ] Auto-deploy settings: which branch triggers Railway / Vercel deployments (see [COMMIT_PLAN](#src-docs-final-project-release-commit-plan) §3).
- [ ] A recent database backup exists and has been restored at least once into a scratch database.
- [ ] No secret is stored in the repository, docs or screenshots (verified for the working tree in [COMMIT_PLAN](#src-docs-final-project-release-commit-plan) §1).

##### 4. Isolation rules for staging

Staging must not share the production database, volume, `JWT_SECRET`, SMTP sender or rate-limit state, and its CORS list must not contain the production origin. Before the first staging start compare the **host part** of the staging and production `DATABASE_URL` (do not print the full values).


## 21. Local setup and execution instructions

### 21.1 Quick start (local)

```bash
# 1. MySQL 8 locally (see the preserved scripts/mysql README below) and server/.env from server/.env.example
cd server && npm ci && npx prisma generate && npx prisma migrate deploy
npm run dev            # API on the PORT in server/.env (this machine: 3011)
# 2. Frontend
cd .. && npm ci && npm run dev    # Vite on http://localhost:8080, proxies /api to the local API
# 3. Tests
npx vitest run && (cd server && npx vitest run)
```

Verify the real ports before testing (`server/.env` → `PORT`, `vite.config.ts` → `server.port` and proxy target). Optional: `docker compose` (see the README), Mailpit for SMTP.

### 21.2 Preserved setup documents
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

<a id="src-server-readme"></a>

### 21.2.2 — Server README

*Preserved source: former `server/README.md`.*

#### Survey Builder Backend

Local Node.js/Express API with Prisma and MySQL.

##### Prerequisites
- Node.js 18+
- MySQL 8 instance

##### Setup
1.  **Install dependencies**:
    ```bash
    cd server
    npm install
    ```
2.  **Environment Variables**:
    Create a `.env` file in the `server/` root:
    ```env
    PORT=3001
    DATABASE_URL="mysql://user:pass@localhost:3306/dbname"
    JWT_SECRET="your-strong-secret-key"
    FRONTEND_URL="http://localhost:8080"
    ```
3.  **Prisma Setup**:
    ```bash
    npx prisma generate
    npx prisma migrate deploy
    ```

##### Running
- **Development**: `npm run dev` (uses `tsx watch`)
- **Production**: `npm run build` then `npm start`

##### Demo Data
- Sync the local schema first if needed: `npx prisma migrate deploy`
- Seed one published demo survey with five submitted responses: `npm run seed:mock-survey`
- Seed output includes:
  - owner login credentials
  - the survey id
  - the public survey path

##### MySQL restore
```bash
MYSQL_HOST=... MYSQL_USER=... MYSQL_PASSWORD=... MYSQL_DATABASE=... \
  ./scripts/restore-mysql.sh /path/to/dump.sql
```

<a id="src-server-tests-readme"></a>

### 21.2.3 — Server tests README

*Preserved source: former `server/tests/README.md`.*

#### Backend Tests

Run the backend suite with:

```bash
npm --prefix server test
```

Build the backend with:

```bash
npm --prefix server run build
```

##### Scope

These tests exercise the Express app through Supertest and mock Prisma at the route/controller boundary. They are intended to catch security and contract regressions around:

- auth approval and rejected backdoors
- public survey access rules
- response-session and recording upload flow
- survey ownership validation
- invitations and team role invariants
- upload privacy and avatar MIME handling
- safe error responses

##### Media Contract

- `POST /api/surveys/:surveyId/response-session`
  Returns `responseId`, `sessionToken`, and `status` for a persisted draft response.
- `POST /api/surveys/recordings/upload`
  Requires a real `responseId` plus a valid `sessionToken` for public respondents.
- `POST /api/surveys/respond`
  Finalizes the draft response instead of creating a second row when `responseId` and `sessionToken` are supplied.
- `GET /api/surveys/recordings/:id/file`
  Serves private recording media only to authorized survey managers.

<a id="src-scripts-mysql-readme"></a>

### 21.2.4 — Local MySQL scripts README

*Preserved source: former `scripts/mysql/README.md`.*

#### MySQL restore materials

- Repo root `backup.sql` is currently **empty** (0 bytes).
- When a dump is provided, place it here or keep the path handy and run:

```bash
cd server
MYSQL_HOST=... MYSQL_PORT=3306 MYSQL_USER=... MYSQL_PASSWORD=... MYSQL_DATABASE=... \
  ./scripts/restore-mysql.sh /absolute/path/to/dump.sql
```

Do not invent credentials. Confirm with the database owner before restoring into a non-empty database (the script asks for `YES`).

If the dump is PostgreSQL dialect (`JSONB`, `"quoted"` identifiers, `CREATE SCHEMA public`), convert or rebuild via Prisma migrations + data export rather than replaying it verbatim on MySQL.

<a id="src-server-prisma-migrations-postgres-archive-readme"></a>

### 21.2.5 — PostgreSQL migration archive README

*Preserved source: former `server/prisma/migrations_postgres_archive/README.md`.*

#### Archived PostgreSQL migrations

These SQL files are the original Prisma migration history for the PostgreSQL datasource.
They are kept for reference and attribution only.

The active MySQL baseline is:

`../migrations/20260326120000_mysql_init/`

Do not run these archived files against MySQL.


## 22. Production architecture

### 22.1 Production architecture (as verified)

* **Vercel** project `open-survey-builder` (GitHub `RiyaSingh-2310/Open-Survey-Builder`, production branch `main`, root directory `.`, framework Vite, build `npm run build`, output `dist`, Node 26.x, **no env vars**, deployment protection on previews). Rewrites: `/api/*`, `/health`, `/uploads/*` → Railway; everything else → `/index.html` except `/assets`. Security headers from `vercel.json` are live.
* **Railway** project `open-survey-builder`: API service (Dockerfile build, root directory must be `server/`), MySQL service, volume `api-volume` at `/data/uploads`. The Docker `CMD` creates the upload directories, runs `prisma migrate deploy` and starts `node dist/index.js`.
* **Data flow:** browser → Vercel (same-origin `/api`) → Railway API → MySQL; uploads served from the volume through `/uploads/*`.
* **Not verifiable from the repository / this machine:** the Railway service settings and variables (no CLI/API token), volume mount state, replica count, backups.

### 22.2 Preserved deployment documents
<a id="src-docs-final-project-release-final-deployment-report"></a>

### 22.2.1 — Deployment report (Phase 5 snapshot: staging plan, release package, gates)

*Preserved source: former `docs/FINAL_PROJECT_RELEASE/FINAL_DEPLOYMENT_REPORT.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### Final Deployment Report — Staging and Production

##### 0. Status

| Environment | Status |
|---|---|
| Local | **TESTED LOCALLY** |
| Staging | **BLOCKED** — does not exist; creating it needs paid / external resources and explicit approval (§2) |
| Production | **NOT DEPLOYED.** Production was not modified, probed with load, or connected to in any way in Phase 5. Release gates are not met (§4). |

Deployment identifiers: none (nothing deployed; git `HEAD 72b8fd0`, nothing committed or pushed).

##### 1. Deployment architecture (as found in the repository)

```
Browser ── https://open-survey-builder.vercel.app (Vercel, static Vite build)
              │  vercel.json rewrites  /api/*  /health  /uploads/*
              ▼
        Railway API  (server/Dockerfile → node, Express 5, Prisma)
              │  DATABASE_URL            │  UPLOADS_DIR=/data/uploads (persistent volume)
              ▼                          ▼
           MySQL 8                   avatars, branding, recordings
```

* The Dockerfile `CMD` runs `prisma migrate deploy` on every start. The release contains **no new migration**, so the command is a no-op.
* `server/railway.toml`: restart on failure, up to 5 times. No `healthcheckPath` is configured.
* No CI (`.github` does not exist).
* `vercel.json` hard-codes the production API host in its rewrites, so **every Vercel deployment (including previews) talks to production** unless a separate config is used.

##### 2. Staging — exact infrastructure plan and approval request (nothing created)

Principle: staging shares **nothing** with production (database, uploads, secrets, origins, rate limits).

| Component | Plan | Notes |
|---|---|---|
| Staging DB | new MySQL 8 service **in a new Railway environment `staging`** (or a separate project) | never reuse the production `DATABASE_URL`; schema comes from `prisma migrate deploy` (fresh) and demo data from `scripts/demo/*` |
| Staging API | new service from `server/Dockerfile`, same repository, branch `release/phase-5` | own `JWT_SECRET` (≥ 32 random chars, different from production), `NODE_ENV=production`, `ALLOWED_ORIGINS=<staging frontend origin>`, `FRONTEND_URL=<same>`, `SERVER_ANSWER_VALIDATION=monitor`, `RATE_LIMIT_DIAGNOSTICS=true`, `TRUST_PROXY_HOPS` per [RATE_LIMIT_DECISION](#src-docs-final-project-release-rate-limit-decision), own `UPLOADS_DIR` on its **own volume** |
| Staging frontend | separate Vercel project (same repo) deployed with a staging copy of `vercel.json` whose rewrites point at the **staging** API (`vercel deploy --local-config vercel.staging.json`, file to be created once the staging API host is known) | `VITE_API_URL` unset (same-origin `/api`) |
| Health checks | `/health` (liveness) and `/api/health/ready` (DB) | |
| Test accounts | fictional, created on staging only | |

**Estimated cost** (public list prices as I know them; verify before approving): Railway usage-based — small API service + MySQL + 1 GB volume ≈ **US$5–12 / month**, possibly covered by the plan's included credit; Vercel second project on the Hobby plan ≈ **US$0** (Pro features not required). No domain purchase. Can be deleted after the release to stop all cost.

**Steps after approval:** (1) create Railway environment + MySQL + volume, (2) set variables (names in [FINAL_ENVIRONMENT_CONFIGURATION_GUIDE](#src-docs-final-project-release-final-environment-configuration-guide)), (3) deploy the branch, check `/health` and `/api/health/ready`, (4) create the staging Vercel project, (5) run the complete QA suite ([FINAL_TEST_REPORT](#src-docs-final-project-release-final-test-report) §3 + all editor and Answers checks) in `monitor` mode, then switch staging to `enforce` and repeat, (6) rate-limit chain check, (7) document results.

> **Approval request A — staging.** Do you approve creating the staging Railway environment (API + MySQL + volume) and a separate Vercel project, at an estimated US$5–12 / month, as described? (Nothing will be created until you answer. If you prefer, I can instead prepare a local, free "staging-like" setup, which **cannot** verify the Vercel → Railway client-IP chain.)

##### 3. Production release package (to be presented again immediately before deploying)

| Item | Content |
|---|---|
| Commits | the 8 commits in [COMMIT_PLAN](#src-docs-final-project-release-commit-plan) (not created yet) → proposed identifier: PR from `release/phase-5` |
| Backend changes | server-side answer validation (`SERVER_ANSWER_VALIDATION`), termination verification, token-confusion fix (2FA challenge token), public payload minimisation, endpoint-specific rate limits, env-driven CORS, security headers, `/health/ready`, limiter memory cap |
| Frontend changes | flow engine (branching, termination, randomization), NPS question, date/time pickers, Answers / CSV changes for terminated + NPS, editor logic warnings, security headers in `vercel.json` |
| Database impact | **none** — no migration, no data change; `SurveyResponse.status = 'terminated'` is a free-text value |
| Env changes (production) | set `ALLOWED_ORIGINS` explicitly (and keep `FRONTEND_URL`); add `SERVER_ANSWER_VALIDATION=monitor` for the first deploy; later `enforce`; optional `TRUST_PROXY_HOPS` after the staging check; optional `PUBLIC_RATE_LIMIT_*` overrides |
| Order | see §5 |
| Expected downtime | Railway redeploy ≈ 1–2 min restart of the API (in-memory limiter resets); Vercel promote is instant. Deploy the API first, the frontend second |
| Backup | **not yet confirmed** — see §4 |
| Rollback | [FINAL_ROLLBACK_AND_RECOVERY_GUIDE](#src-docs-final-project-release-final-rollback-and-recovery-guide) |
| Remaining risks | unverified production data compatibility, unverified production env / `ALLOWED_ORIGINS`, unverified real client IP chain, Phase 3 signed-in checks not done, 2 stale frontend tests |

##### 4. Mandatory gates

| Gate | Status |
|---|---|
| Phase 3 closure (signed-in checks) | **BLOCKED** — needs owner sign-in |
| Phase 4 security findings reviewed | **Met** ([FINAL_SECURITY_AUDIT](#src-docs-final-project-release-final-security-audit)) |
| Rate limit decided | **Decided in code**; rollout + real-IP check **pending staging / approval** |
| Production compatibility audited | **BLOCKED** — owner input needed |
| Staging tests passed | **BLOCKED** — staging not approved / created |
| Builds passed | **Met** (frontend + server) |
| Critical tests passed | **Met** (server 195 / 195; frontend 313 / 315, 2 stale pre-existing) |
| DB backup and restore plan verified | **PARTIAL** — procedure verified on a local copy; a production backup / restore point has not been confirmed |
| Rollback plan verified | **PARTIAL** — written; behaviour switch (`monitor`) verified locally; Vercel / Railway rollback not rehearsed |
| No unresolved critical / high security blocker in code | **Met** (see audit §4 for the two configuration checks) |
| Env vars checked | **BLOCKED** — Railway / Vercel variables are not visible from the repository |
| Upload storage checked | **BLOCKED** — production volume not accessible; local upload tests pass |
| API / frontend compatibility confirmed | **Met locally** (API-first order, no schema change) |
| Owner approval | **Not given** |

**Production deployment must not start while any BLOCKED gate remains.**

##### 5. Required production order (unchanged from the Phase 5 brief)

1 verify a recoverable DB backup → 2 verify backend env → 3 deploy API with validation in `monitor` → 4 health + DB (`/api/health/ready`) → 5 auth → 6 normal submission → 7 termination → 8 NPS and branching → 9 deploy the compatible frontend → 10 verify Vercel + Railway together → 11 review the `[answer-validation:monitor]` evidence → 12 switch to `enforce` (after approval) → 13 live smoke tests → 14 logs / error rates → 15 persistent uploads → 16 existing surveys and responses still readable.
If a step fails: stop, keep logs, assess rollback, no destructive rollback without approval.

> **Approval request B — production.** Not requested yet. It will be presented with exact commit ids, env changes, backup confirmation and rollback steps once the gates above are met.

<a id="src-docs-deployment"></a>

### 22.2.2 — Deployment guide

*Preserved source: former `docs/DEPLOYMENT.md`.*

#### Deployment Guide

Phase 5A readiness notes: [[PHASE5A_REPORT](#src-docs-phase5a-report)](#src-docs-phase5a-report).  
**Do not deploy until explicitly approved.**

##### Recommended architecture

This stack is **not** a single Vercel project.

| Component | Host | Why |
|-----------|------|-----|
| React SPA (Vite) | **Vercel** | Static assets + SPA rewrites (`vercel.json`) |
| Express API | **Railway / Render / Fly.io / VPS / Docker** | Long-running Node, disk/object uploads, SMTP, rate limits |
| MySQL 8 | **Managed MySQL** (RDS, Cloud SQL, etc.) | External DB reachable only from the API host |
| Uploads | Persistent volume **or** S3/R2/GCS | Local disk is not durable across ephemeral instances |

Do **not** run Express `app.listen` as a Vercel serverless function. Local uploads and in-memory rate limits will break on ephemeral instances.

---

##### Environment variables

###### Frontend (Vercel build-time only)

| Variable | Required | Notes |
|----------|----------|-------|
| `VITE_API_URL` | Yes (prod) | Absolute API base ending in `/api`, e.g. `https://api.example.com/api` |

Never set `DATABASE_URL`, `JWT_SECRET`, or SMTP secrets on the frontend.

###### Backend (API host secrets)

| Variable | Required | Notes |
|----------|----------|-------|
| `DATABASE_URL` | Yes | `mysql://USER:PASS@HOST:3306/DB` (+ SSL params per provider) |
| `JWT_SECRET` | Yes | ≥32 chars in production; placeholders rejected |
| `NODE_ENV` | Yes | `production` |
| `PORT` | No | Default `3001` |
| `FRONTEND_URL` | Yes (prod) | Exact Vercel origin |
| `ALLOWED_ORIGINS` | Recommended | Comma-separated exact origins |
| `UPLOADS_DIR` | Recommended | Persistent path, e.g. `/data/uploads` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | Optional | Enables mail / password-reset path |
| `PASSWORD_RESET_ENABLED` | Optional | Override capability (`true`/`false`) |

---

##### MySQL provisioning

1. Create empty MySQL **8** database (or approved dump — not empty `backup.sql`).
2. Create app user with rights for Prisma migrate + runtime DML.
3. Enable TLS if the provider requires it; put SSL options in `DATABASE_URL`.
4. Restrict network access to the API host.
5. Size max connections for Prisma pool × API instance count (or use a pooler).

---

##### Build and start commands

```bash
# Frontend (Vercel runs these via vercel.json)
npm ci
npm run build          # → dist/

# Backend
cd server
npm ci
npx prisma generate
npx prisma migrate deploy
npx tsc                # or your configured build
NODE_ENV=production node dist/index.js
```

Health checks after API boot:

- `GET /health` → `{ "status": "ok" }`
- `GET /api/system/capabilities`

---

##### Database migration procedure

1. Take a provider snapshot/backup of the target DB.
2. Point API `DATABASE_URL` at the target (never a shared production DB during dry-runs).
3. From `server/`: `npx prisma migrate deploy`.
4. Confirm `_prisma_migrations` contains `20260326120000_mysql_init`.
5. Smoke register → login → survey CRUD → public submit.

Rollback: restore the DB snapshot; redeploy the previous API artifact.

---

##### Deployment sequence (when approved)

1. Provision MySQL → migrate.  
2. Deploy API with secrets + persistent uploads → verify `/health` and CORS from the Vercel origin.  
3. Deploy frontend on Vercel with `VITE_API_URL`.  
4. End-to-end smoke: landing, auth, editor, publish, public submit, Answers.  
5. Only then point DNS / custom domain.

###### Rollback plan

| Layer | Action |
|-------|--------|
| Frontend | Instant rollback to previous Vercel deployment |
| API | Redeploy previous image/commit |
| DB | Restore pre-migrate snapshot if schema change was applied |

---

##### CORS and SPA routing

- `ALLOWED_ORIGINS` / `FRONTEND_URL` must match the browser origin exactly (scheme + host, no accidental trailing slash mismatch).
- Vercel SPA refresh is covered by `vercel.json` rewrite to `index.html`.
- API routes are **not** proxied by Vercel in production; the browser calls `VITE_API_URL` directly.

##### File uploads

- Default: filesystem under `UPLOADS_DIR`.
- Single API instance + mounted volume is the minimum production path.
- Multi-instance: move avatars/recordings to object storage before horizontal scale-out.

##### SMTP

- Configure SMTP to enable password-reset capability (or set `PASSWORD_RESET_ENABLED` intentionally).
- Leave SMTP empty only if mail features are not required.

##### Security checklist

- [ ] Strong unique `JWT_SECRET` (≥32 chars)
- [ ] MySQL TLS / private networking
- [ ] Secrets only in host secret manager (not git, not Vercel frontend)
- [ ] CORS locked to production frontend origin(s)
- [ ] `/health` monitored
- [ ] Uploads not world-listable without auth where required

##### Docker Compose (local full stack only)

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: http://localhost:3000  
- API: http://localhost:3001  
- MySQL: localhost:3306 (compose defaults — **not** production)

<a id="src-docs-production-deployment-status"></a>

### 22.2.3 — Production deployment status (2026-12-16)

*Preserved source: former `docs/PRODUCTION_DEPLOYMENT_STATUS.md`.*

#### Production Deployment Status

**Updated:** 2026-12-16  
**Frontend (existing):** https://open-survey-builder.vercel.app/  
**Backend (Railway):** https://api-production-ea2740da.up.railway.app  

---

##### 1. Original database discovery results

| Source | Result |
|--------|--------|
| PostgreSQL local (`psql`, Homebrew, port 5432) | **Not installed / not running** |
| Docker Postgres/MySQL | **Docker CLI unavailable** |
| Repo `backup.sql` | **0 bytes — invalid / empty** |
| Other SQL dumps under this project | **None with Open Survey Builder data** |
| Hosted Postgres credentials in env | **None found** |
| `server/.env` | Points only at local Phase 4 MySQL (`open_survey_test` on `127.0.0.1:3308`) |
| Local Phase 4 MySQL (still running) | **Only recoverable application data** |

###### Recoverable data characterization (Phase 4 local MySQL)

| Table | Count |
|-------|------:|
| User | 3 |
| Survey | 2 (+ later prod smoke creates more on Railway) |
| SurveyResponse | 2–3 |
| Team | 1 |
| TeamMember | 1 |

Users are Phase 4 E2E accounts (`*.example.test`), not an upstream production tenant dump. **No original PostgreSQL production dataset was accessible anywhere on this machine or in repo backups.**

PostgreSQL→MySQL record migration from a live Postgres source: **N/A (source unreachable).**  
MySQL→Railway MySQL restore of the verified Phase 4 dump: **done.**

---

##### 2. Backup verification

| Item | Status |
|------|--------|
| Full `mysqldump` of `open_survey_test` | **PASS** — ~25 KB, non-empty |
| Readable (`CREATE TABLE` / `INSERT`) | **PASS** |
| Stored outside Git | Agent store `db-backups/` (gitignored path) |
| Source DB modified | **No** — dump only |

---

##### 3. Source → destination record counts (at restore)

| Entity | Source (local Phase 4) | Destination (Railway MySQL `railway`) |
|--------|------------------------:|--------------------------------------:|
| User | 3 | 3 |
| Survey | 2 | 2 |
| SurveyResponse | 3 | 3 |
| Team | 1 | 1 |
| TeamMember | 1 | 1 |
| `_prisma_migrations` | `20260326120000_mysql_init` | same |

After production smoke, Railway also has **Prod Smoke Survey** (+1 survey, +1 response). Local source was **not** deleted or reset.

---

##### 4. PostgreSQL → MySQL migration results

- **Not executed** — no accessible PostgreSQL with application data.
- Schema already MySQL via `20260326120000_mysql_init`.
- Data path used: **verified MySQL dump → Railway MySQL** (preserves IDs, hashes, FKs).

---

##### 5. Railway infrastructure

| Resource | Status |
|----------|--------|
| Project | `open-survey-builder` |
| API service | **Online** — https://api-production-ea2740da.up.railway.app |
| Database | Railway **MySQL** service (template image `mysql:9`; app uses MySQL protocol via Prisma MariaDB adapter) |
| DB connectivity | **PASS** — migrate deploy “No pending migrations”; API CRUD works |
| Volume `api-volume` | Mounted at `/data/uploads` — **Ready** |
| MySQL volume | `/var/lib/mysql` — **Ready** |
| GitHub auto-deploy | Temporarily **disconnected** after competing builds; prefer `railway up` from `server/` or re-link with root `server/` once stable |

###### Backend env vars configured (names only)

`DATABASE_URL`, `JWT_SECRET`, `NODE_ENV`, `PORT`, `FRONTEND_URL`, `ALLOWED_ORIGINS`, `UPLOADS_DIR`  
(+ Railway-injected `RAILWAY_*`)

---

##### 6. Persistent storage

- `UPLOADS_DIR=/data/uploads` on Railway volume.
- Avatar upload smoke: `POST /api/upload` → **200** with `/uploads/avatars/...` URL.
- Dockerfile adjusted so volume dirs are created at start (writable).

---

##### 7. Vercel API integration status

| Item | Status |
|------|--------|
| Live frontend | https://open-survey-builder.vercel.app/ (**200**) |
| Built `VITE_API_URL` | **PASS** — production JS embeds `https://api-production-ea2740da.up.railway.app/api` |
| Backend CORS | **PASS** — allows `https://open-survey-builder.vercel.app` |
| Browser FE↔Railway | **PASS** — see [FINAL_PRODUCTION_AUDIT_REPORT](#src-docs-final-production-audit-report) |

Same-origin `https://open-survey-builder.vercel.app/api/*` still returns SPA HTML (expected); the app must keep using the absolute Railway API base.

---

##### 8. Production API test results (against Railway)

| Test | Result |
|------|--------|
| `GET /health` | **PASS** |
| MySQL connectivity / migrate | **PASS** |
| Existing user login (Phase 4 admin) | **PASS** |
| Profile retrieval | **PASS** |
| Survey listing (preserved + smoke) | **PASS** |
| Existing survey + public code `oI57qn7S1hg` | **PASS** |
| Existing responses retrieval | **PASS** (2) |
| Survey create / publish / public submit | **PASS** |
| CORS preflight from Vercel origin | **PASS** |
| File upload (`/api/upload`) | **PASS** |
| Data after service restart | **PASS** (surveys still present) |
| Frontend end-to-end in browser against API | **PASS** — see final audit report |

---

##### 9. Remaining blockers

1. **Security:** unauthenticated published `GET /api/surveys/:id` leaks full survey JSON — fix before treating as internet-hardened (details in [FINAL_PRODUCTION_AUDIT_REPORT](#src-docs-final-production-audit-report)).  
2. Optional: re-enable GitHub→Railway auto-deploy with root directory `server/` and no competing bad healthchecks.  
3. Optional SMTP for password-reset capability.  
4. No recoverable **pre-Phase-4 / upstream Postgres** dataset was found; if you have a hosted Postgres URL or non-empty dump, provide it for a second-pass import.

---

##### 10. Honest summary

| Goal | Status |
|------|--------|
| Preserve all recoverable existing data | **Done** (Phase 4 MySQL → Railway; source untouched) |
| Production MySQL + API | **Done** and verified |
| Persistent uploads volume | **Done** and upload-tested |
| Frontend fully wired | **Done** — production bundle uses Railway `/api` |

Full audit: [FINAL_PRODUCTION_AUDIT_REPORT](#src-docs-final-production-audit-report).

Backend URL (already baked into production frontend):

```text
https://api-production-ea2740da.up.railway.app/api
```

<a id="src-docs-final-deployment-readiness"></a>

### 22.2.4 — Deployment readiness (earlier program)

*Preserved source: former `docs/FINAL_DEPLOYMENT_READINESS.md`.*

#### Final Deployment Readiness — Open Survey Builder

**Date:** 2026-12-17  
**Status:** Ready for **approved** deploy of local finalization + Phase 2 fixes.  
**Do not deploy until explicitly approved.**

---

##### Architecture (unchanged)

| Layer | Target |
|-------|--------|
| Frontend SPA (Vite) | Vercel |
| Express API | Railway |
| Database | Managed MySQL 8 |
| Uploads | Railway volume (`UPLOADS_DIR`) |

---

##### Build verification (this session)

| Build | Command | Result |
|-------|---------|--------|
| Frontend | `npm run build` | **PASS** → `dist/` |
| Backend | `cd server && npm run build` | **PASS** (`tsc` → `dist/`) |
| FE tests | `npm test` | **123/123 PASS** |
| BE tests | `cd server && npm test` | **100/100 PASS** |

---

##### Environment checklist

###### Vercel (frontend)

- [ ] `VITE_API_URL=https://<railway-api-host>/api`
- [ ] Production domain listed in API `ALLOWED_ORIGINS` / `FRONTEND_URL`

###### Railway (API)

- [ ] `DATABASE_URL` MySQL (private networking preferred)
- [ ] `JWT_SECRET` ≥32 chars, unique
- [ ] `NODE_ENV=production`
- [ ] `FRONTEND_URL` exact Vercel origin
- [ ] `ALLOWED_ORIGINS` includes Vercel origin(s)
- [ ] `UPLOADS_DIR` on persistent volume
- [ ] Optional: SMTP_* + `PASSWORD_RESET_ENABLED` when mail required
- [ ] Optional capability overrides: `ACCOUNT_EXPORT_ENABLED`, `ACCOUNT_DELETION_ENABLED`

###### Not required for core MVP

Google OAuth, Stripe, reCAPTCHA keys (capabilities remain disabled until implemented/configured).

---

##### Deploy sequence (when approved)

1. Confirm MySQL backup/snapshot.  
2. Deploy **Railway API** from the approved commit (includes Phase 2 + finalization).  
3. Smoke: `GET /health`, `GET /api/system/capabilities`.  
4. Deploy **Vercel** frontend with matching `VITE_API_URL`.  
5. E2E smoke: login → create/publish survey → public submit → Answers/Insights → optional recording.  
6. Verify CORS from the live Vercel origin.

**No schema migration is required** for this finalization set (no Prisma migration added).

---

##### Rollback

| Layer | Action |
|-------|--------|
| Vercel | Instant rollback to previous deployment |
| Railway | Redeploy previous image/commit |
| DB | N/A for this release (no migrate); restore snapshot only if a future migrate is applied |

---

##### Post-deploy probes (required)

1. Unauth `GET /api/surveys/:uuid` → 401  
2. Publish → public code 200; closed form / password gate as configured  
3. Submit response → appears in Answers + insights increment  
4. Revision restore does **not** unpublish  
5. Recording upload without file → 400  

---

##### Blockers to “fully featured” SaaS claim

See [REMAINING_EXTERNAL_DEPENDENCIES](#src-docs-remaining-external-dependencies) (SMTP, Google, payments, reCAPTCHA, real custom-domain DNS).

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

### 23.2 Railway — NOT EVIDENCED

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

### 24.2 Preserved rollback documents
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

Verified on 2026-12-21 against the local database (`evidence` summarised in [FINAL_TEST_REPORT](#src-docs-final-project-release-final-test-report) §3): dump 587 KB, restore into a scratch database, row counts and an id checksum identical, scratch database dropped.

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

Update [PROJECT_PHASE_TRACKER](#src-docs-project-phase-tracker) (production status), keep the evidence, open a defect with the logs, and re-run the staging suite before the next attempt.

<a id="src-docs-feature-release-readiness-phase-4-deployment-and-rollback-plan"></a>

### 24.2.2 — Deployment and rollback plan (Phase 4)

*Preserved source: former `docs/FEATURE_RELEASE_READINESS_PHASE_4/DEPLOYMENT_AND_ROLLBACK_PLAN.md`.*

#### Deployment & Rollback Plan (proposal — nothing executed)

Date: 2026-12-21 · Status: **PLAN ONLY.** No commit, push, deploy or production change was made. Every step needs explicit approval first.

##### 1. What would be released

Uncommitted Phase 0–4 working tree on top of `72b8fd0` (93 paths in `git status`). Components:

| Component | Changes |
|---|---|
| Frontend (Vercel) | demo-survey support, date/time pickers, per-page validation, branching/termination/randomization/NPS, Answers/CSV hardening (Phases 1–3) |
| API (Railway) | termination verification, terminated-aware consumers (Phase 2–3); **server answer validation, auth/payload/rate-limit/CORS fixes (Phase 4)** |
| Database | **no migration**, no data change |

##### 2. Required order (API first)

Why: the new frontend sends `submissionMode: 'terminated'`; an API without Phase 2 code does not know that mode and would store the screened-out respondent as a normal *submitted* response. The new API is backwards compatible with the old frontend (final submissions are cleaned; termination does not exist there).

```
 1. Snapshot production DB (Railway backup) .......... gate: snapshot restorable
 2. Commit + PR + review (explicit approval) ......... gate: CI/gates green
 3. Deploy API with SERVER_ANSWER_VALIDATION=monitor . gate: /health ok, logs clean
 4. Smoke tests against production API (read-only + one disposable test survey)
 5. Deploy frontend (Vercel promote) ................. gate: smoke tests
 6. Observe 24–48 h of [answer-validation:monitor] logs  gate: no unexpected would-reject
 7. Set SERVER_ANSWER_VALIDATION=enforce (restart API)  gate: probes pass
 8. Close: update tracker, archive evidence
```

##### 3. Pre-deployment gates (all mandatory)

| Gate | Current state |
|---|---|
| Frontend + server tests green except the 3 documented pre-existing failures | Met |
| `tsc` / ESLint not worse than baseline | Met (99 / 68 unchanged; server 0) |
| Both builds succeed | Met |
| Phase 3 signed-in checks complete | **Not met (BLOCKED)** |
| Staging deployed and tested | **Not met (no staging)** |
| Production data compatibility confirmed | **Not met (BLOCKED)** |
| F-08 rate-limit decision taken | **Not met** |
| Owner approval to commit/deploy | **Not given** |

##### 4. Production smoke test (after step 3/5)

1. `GET /health`, `/api/health`, `/api/system/capabilities`.
2. Public survey of the Phase 1 demo (`1RgQho2o36k`): loads, no `userId/notifications/automationRules/retention` keys.
3. Create **one fictional test survey** via the UI, publish, submit valid/invalid answers, confirm 201 / 422, delete the test survey only.
4. Verify CORS from the production origin and the respondent token header.
5. Confirm uploads path still serves an existing file.

##### 5. Rollback

| Layer | How | Data impact |
|---|---|---|
| Behaviour only (validation too strict) | set `SERVER_ANSWER_VALIDATION=monitor` or `off` and restart the API — seconds, no deploy | none |
| Frontend | Vercel → previous deployment → "Promote to Production" (instant) | none |
| API | Railway → previous deployment → redeploy (previous image) | none: no migration was applied; responses stored by the new API remain readable by the old API (same JSON shape; `terminated` is a free-text status — how the old Answers UI displays such rows was not tested) |
| Database | not expected to be needed; restore the step-1 snapshot only for data corruption (would lose responses collected after the snapshot — avoid) | |

Note: because the schema is unchanged, rollback never requires a migration down-step.

##### 6. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Server mirror rejects a legitimate respondent | `monitor` period, parity fuzz test, one-switch rollback |
| Public rate limit blocks groups on one IP (F-08) | decide before launch; verify real client IP on staging |
| Old API + new frontend window | deploy API first, frontend second, keep the gap short |
| `terminated` rows seen by old production code | only created by the new frontend, which is deployed after the API; how the old Answers UI shows them was not tested (rows stay in the database; no data loss) |
| Operator error pointing staging at production DB | DB isolation checklist in [STAGING_READINESS_PLAN](#src-docs-feature-release-readiness-phase-4-staging-readiness-plan) |

##### 7. Approvals required before any step

Commit/PR · staging creation · each production deploy · changing `SERVER_ANSWER_VALIDATION` in production · any production data read.

## 25. Final release checklist

| # | Gate | Status |
|---|---|---|
| 1 | Frontend + backend tests green | **DONE** (316/316, 195/195) |
| 2 | Builds green | **DONE** |
| 3 | No unresolved critical/high **code** finding | **DONE** (5 high dependency advisories accepted, 14.4) |
| 4 | Security headers / CORS / health verified | **DONE** locally; Vercel live; Railway pending deploy |
| 5 | Authenticated browser checks | **BLOCKED** (owner sign-in) |
| 6 | Production data compatibility audit | **BLOCKED** (read-only access needed) |
| 7 | Verified production DB backup | **BLOCKED** (owner) |
| 8 | Production env vars checked | **BLOCKED** (owner; list in 20.1) |
| 9 | Railway service connected to GitHub `main`, root `server` | **BLOCKED** (owner; 23.2) |
| 10 | Staging (optional) | **NOT CREATED** |
| 11 | API deployed before/with the frontend | **NOT MET** — frontend is live, API is not |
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
| Local | **TESTED LOCALLY** — tests 316/316 + 195/195, builds pass, probes pass |
| Staging | **BLOCKED** (not created) |
| Production frontend (Vercel) | **DEPLOYED** (`e18aa81`, auto-deployed) — live smoke checks of headers and `/health` pass; authenticated flows not verified |
| Production API (Railway) | **NOT DEPLOYED / NOT EVIDENCED** — running older code |
| Release readiness | **NOT READY** until the API is deployed and the owner items below are closed |


## 27. Exact remaining user actions

1. **Review and push the audit fixes** (uncommitted): `src/hooks/survey/useSurveyResponseLogic.ts`, `src/features/survey-response/pages/PublicSurvey.tsx`, `src/types/survey.ts`, `src/components/survey/SurveySidebar.tsx`, `src/features/survey-editor/components/ComputedFieldsCard.tsx`, 3 test files, `server/railway.toml`, `server/.env.example`, both `package-lock.json`, deleted `sonner.tsx.bak`, the consolidated documentation (this file added, ~70 Markdown files removed), 3 new screenshots. A suggested split: (a) dependency lockfiles, (b) draft/submit bug fix + tests, (c) type/test hygiene, (d) deployment config, (e) documentation consolidation.
2. **Deploy the Railway API now** (23.2), after taking a database backup and setting `SERVER_ANSWER_VALIDATION=monitor` (then `enforce` after reviewing logs). Do **not** create termination rules in production before this.
3. **Connect Railway to GitHub `main` with root directory `server`** so future pushes deploy automatically; confirm the health-check path.
4. **Sign in** at `http://localhost:8080/login` in the Cursor browser and tell the assistant to run the 8 authenticated browser checks (no credentials need to be shared).
5. **Provide read-only access** (snapshot or read-only DB user) or run `server/scripts/legacy-compat-audit.ts` yourself and share the aggregate JSON (11.4).
6. **Confirm production variables** (names in 20.1; at minimum `ALLOWED_ORIGINS` and `JWT_SECRET`) and that one API replica runs.
7. **Decide on staging** (≈ US$5–12/month) — it is the only way to verify the real Vercel → Railway client-IP chain for rate limiting (`TRUST_PROXY_HOPS`, F-08).
8. Plan the breaking dependency upgrades (zod 4, nodemailer, prisma CLI) on staging.


---

## Appendix A — Historical reports of the earlier hardening program

These four reports pre-date the Phase 0–5 program (they describe the original hardening and the first Railway/Vercel deployment). Kept verbatim for history.

<a id="src-docs-phase2-bug-fix-report"></a>

### A.1 — Earlier-program Phase 2 bug-fix report

*Preserved source: former `docs/PHASE2_BUG_FIX_REPORT.md`.*

#### Phase 2 Bug Fix Report — Open Survey Builder

**Date:** 2026-12-17  
**Mode:** Local fixes + verification only — **no deploy, no migrations, no destructive DB ops**  
**Repo:** local clone only (original GitHub remote untouched)

---

##### 0. Audit count reconciliation (pre-fix)

[END_TO_END_AUDIT_REPORT](#src-docs-end-to-end-audit-report) executive summary claimed **78 / 64 / 7 / 2 / 5**, while §11 area rows summed to **~70 / 8 / 10 / 1** and did not add up to the footer.

**Corrected totals (recount of §§2–3, no double-count):**

| Metric | Before (inconsistent) | After (reconciled) |
|--------|----------------------:|-------------------:|
| Total checks | 78 | **83** |
| PASS | 64 | **64** |
| FAIL | 7 | **8** |
| BLOCKED | 2 | **1** (Direct MySQL CLI only) |
| PENDING | 5 | **10** |

Completion estimate adjusted **~78% → ~77%** to match the corrected FAIL/PENDING set. Details live in the updated audit report §1 and §11.

---

##### 1. Bug outcomes

| Bug | Status | Severity |
|-----|--------|----------|
| BUG-1 Revision restore unpublishes | **PASS** | High |
| BUG-2 Empty Likert scales | **PASS** | High |
| BUG-3 Advanced type FE mapping | **PASS** | High |
| BUG-4 Answers Summary filtering | **PASS** | Medium |
| BUG-5 Choice click / a11y | **PASS** | Medium |
| BUG-6 Recording upload 500 | **PASS** | Medium |
| BUG-7 Checkbox option normalization | **PASS** | Low |

**No database schema changes or production config changes were required.**

---

##### 2. Per-bug detail

###### BUG-1 — Revision restore must preserve published availability

**Root cause:** `restoreSurveyRevision` unconditionally set `updateData.isPublished = false`, taking live public forms offline.

**Fix:** Preserve the survey’s current `isPublished`. If published and the snapshot omits/clears `publicCode`, keep the existing public code.

**Files:**
- `server/src/controllers/survey-revisions.ts`
- `server/tests/survey-revisions.test.ts`

**Tests:** `npm test -- survey-revisions.test.ts` → **3/3 PASS** (published preserve + unpublished stay unpublished).

---

###### BUG-2 — Default Likert scale options

**Root cause:** API/create paths accepted `likert5|7|10` with `options: []`. Renderers only iterated `question.options`, so public forms showed headings with zero controls.

**Fix:**
- Server normalizes questions on create/update and seeds default Likert labels when empty.
- FE `normalizeQuestion` / `ensureQuestionOptionsForDisplay` seed defaults.
- `LikertScaleRenderer` defensively ensures options before render.

**Files:**
- `server/src/lib/question-normalization.ts` (new)
- `server/src/controllers/survey.ts`
- `src/lib/question-normalization.ts` (new)
- `src/features/survey-response/components/LikertScaleRenderer.tsx`

**Tests:** server + FE question-normalization + choice-renderers likert case → **PASS**.

---

###### BUG-3 — Matrix / Ranking / File Upload / Signature mapping

**Root cause:** `dbSurveyToSurvey` dropped advanced fields (`matrixColumns`, `blockType`, `placeholder`, etc.) and did not map API aliases `rows`/`columns`. `src/types/survey.ts` was also truncated vs. editor/runtime usage.

**Fix:**
- Expanded `src/types/survey.ts` with full question/answer/settings types used by the app.
- `normalizeQuestion(s)` maps advanced fields, string options, and matrix `rows`/`columns` → `options`/`matrixColumns`.
- `dbSurveyToSurvey` now uses `normalizeQuestions`.
- Matrix/Ranking renderers consume normalized options/columns.

**Files:**
- `src/types/survey.ts`
- `src/lib/question-normalization.ts`
- `src/utils/type-mappers.ts`
- `src/features/survey-response/components/MatrixQuestionRenderer.tsx`
- `src/features/survey-response/components/RankingQuestionRenderer.tsx`
- `server/src/lib/question-normalization.ts` + create/update wiring

**Tests:** `question-normalization.test.ts` (FE+server), `type-mappers.test.ts`, `editor-blocks.test.ts`, `answer-values.test.ts` → **PASS**.

---

###### BUG-4 — Answers Summary empty / mismatch UX

**Root cause:**
1. Complex answer values became `"[object Object]"`, weakening summary utility.
2. Empty `filteredResponses` was treated as “No responses match your filter” even with **no filter text** after structure changes.
3. `SummaryCard` was passed invalid `stats` prop (ignored `onExportCSV`).

**Fix:**
- `ResponsesProcessor` uses `getAnswerAnalyticsValues` for readable labels; adds orphaned + fallback groups.
- `AnswersTab` only shows filter-mismatch empty state when `filterText` is non-empty; wires `onExportCSV` correctly.

**Files:**
- `src/features/survey-editor/lib/ResponsesProcessor.ts`
- `src/features/survey-editor/components/AnswersTab.tsx`
- `tests/responses-processor.test.ts` (new)

**Tests:** `responses-processor.test.ts` → **4/4 PASS**.

---

###### BUG-5 — Radio / checkbox click handling and accessibility

**Root cause:** Controls used `sr-only` while decorative sibling `div`s intercepted pointer hits. Checkbox also risked label + `onCheckedChange` double-toggle confusion.

**Fix:** Full-card transparent control overlay (`absolute inset-0 opacity-0`) with `pointer-events-none` on decorative content; `aria-label` on controls.

**Files:**
- `src/features/survey-response/components/MultipleChoiceRenderer.tsx`
- `src/features/survey-response/components/CheckboxesRenderer.tsx`
- `src/features/survey-response/components/LikertScaleRenderer.tsx`
- `tests/choice-renderers.test.tsx` (new)

**Tests:** choice-renderers + question-renderer-settings → **PASS**.

---

###### BUG-6 — Recording upload without file returned 500

**Root cause:** Non-multipart / malformed multipart requests threw busboy errors that were not classified as `MulterError`, falling through to the generic 500 handler—even though `uploadRecording` already returns 400 when `req.file` is missing.

**Fix:** Wrap `recordingUpload.single('recording')` to map multipart/busboy/multer failures to **400**; extend global error handler similarly.

**Files:**
- `server/src/app.ts`
- `server/tests/recordings.flow.test.ts`

**Tests:** `recordings.flow.test.ts` → **4/4 PASS** (includes bare body + missing file field).

---

###### BUG-7 — Checkbox options showed A/B/C instead of X/Y/Z

**Root cause:** String options `["X","Y","Z"]` were kept as raw strings. Renderers read `option.text` (undefined) while letter **badges** still rendered A/B/C—appearing as if options were replaced.

**Fix:** Same option normalization as BUG-3 (`normalizeQuestionOptions` on server create/update and FE render/mapping). Badges remain letters/numbers by design; **labels** now show X/Y/Z.

**Files:** shared normalization paths above + `CheckboxesRenderer.tsx`  
**Tests:** FE/server normalization + choice-renderers string-options case → **PASS**.

---

##### 3. Tests executed (actual results)

###### Frontend (`npm test -- …`)

| Suite | Result |
|-------|--------|
| `question-normalization.test.ts` | **PASS** |
| `responses-processor.test.ts` | **PASS** |
| `choice-renderers.test.tsx` | **PASS** |
| `type-mappers.test.ts` | **PASS** |
| `question-renderer-settings.test.tsx` | **PASS** |
| `answer-values.test.ts` | **PASS** |
| `editor-blocks.test.ts` | **PASS** |
| **Total** | **29/29 PASS** |

###### Backend (`server/npm test -- …`)

| Suite | Result |
|-------|--------|
| `survey-revisions.test.ts` | **PASS** (3) |
| `question-normalization.test.ts` | **PASS** (4) |
| `recordings.flow.test.ts` | **PASS** (4) |
| Related: `password-gate` + `surveys.get-by-id.security` | **PASS** (8) |
| **Targeted Phase 2 suites** | **11/11 PASS** |

---

##### 4. Remaining issues (not in BUG-1…7 scope)

| Item | Notes |
|------|-------|
| Google Auth / 2FA / payment / reCAPTCHA | Still capability-disabled / incomplete |
| SMTP password reset + notification delivery | Requires production SMTP config (report separately if enabling) |
| Recording capture happy-path | Browser media permissions; not run this phase |
| CSV download / conditional logic / invitee accept E2E | Still PENDING from audit |
| Authenticated delete tests | Intentionally skipped on production data |
| In-memory rate limits across replicas | Residual Medium ops item |
| Live production re-verification | **Not done** — waiting for deploy approval |

---

##### 5. Updated completion estimate

| Layer | Prior | Now (local) |
|-------|------:|------------:|
| Core survey lifecycle | ~90% | **~93%** (restore safe) |
| Question type coverage | ~55% | **~80%** (mapping + Likert defaults + option normalize) |
| Answers / analytics UX | ~60% | **~75%** |
| Uploads / recordings robustness | ~60% | **~70%** (validation only; capture path still pending) |
| **Weighted overall (local code)** | **~77%** | **~84%** |

Production completion remains **~77%** until these fixes are deployed and re-audited against Railway/Vercel.

---

##### 6. Roadmap to production-ready (next)

1. **Await explicit deploy approval** → Railway API first, then Vercel FE (same order as security remediation).  
2. Re-run E2E audit checklist on production (BUG-1…7 regression probes).  
3. Medium follow-ups: CSV download verification, conditional-logic E2E, recording happy-path.  
4. Ops/product: SMTP, shared rate-limit store, capability gating in marketing copy.  
5. Disposable-env authenticated delete regression suite.

---

##### 7. Verdict

Phase 2 local bug fixing for **BUG-1 through BUG-7 is complete and regression-tested**.  
**Stopped before deploy** per instructions — waiting for explicit approval before any Railway/Vercel deployment.

<a id="src-docs-phase4-report"></a>

### A.2 — Earlier-program Phase 4 report

*Preserved source: former `docs/PHASE4_REPORT.md`.*

#### Phase 4 — Fresh MySQL Application Setup & End-to-End Testing

**Date:** 2026-12-16  
**Scope:** Fresh local MySQL 8 install (`open_survey_test`) + live API + browser E2E. No production/Vercel deploy. No `backup.sql` restore. No mock seed.

**Status:** Phase 4 complete. **Stopped — awaiting approval before deployment.**

---

##### 1. MySQL database verification

| Item | Result |
|------|--------|
| Engine | Homebrew `mysql@8.0.46` |
| Isolation | Datadir `/tmp/osb-phase4-mysql`, bind `127.0.0.1`, port **3308**, socket `/tmp/osb-phase4-mysql.sock` |
| Database | Empty `open_survey_test` (created for Phase 4 only) |
| Credentials | Env-only via gitignored `server/.env` (`DATABASE_URL=mysql://osb_app:***@127.0.0.1:3308/open_survey_test`) |
| `prisma generate` | PASS |
| `prisma migrate deploy` | PASS — applied `20260326120000_mysql_init` |
| App tables | **14** (+ `_prisma_migrations` = 15) |
| Foreign keys | **18** |
| Unique constraints | **7** |
| Index rows (`information_schema.statistics`) | **40** |
| App connect | `GET /health` → `{"status":"ok"}` on API port **3011** |

**Tables:** User, Team, TeamMember, TeamInvitation, Folder, Survey, SurveyRevision, SurveyResponse, SurveyInsightEvent, QuestionRecording, ResponseDeletion, CustomDomain, DomainRoute, PasswordResetToken, `_prisma_migrations`.

**Post-E2E row counts (local test data only):** users=3, surveys=2, responses=2, teams=1.

---

##### 2. API endpoint test report (real MySQL, no Prisma mocks)

Script: `server/scripts/phase4-api-e2e.mjs`  
Target: `API_BASE=http://127.0.0.1:3011` against fresh DB.

###### Fresh-DB run — **19/19 PASS** (`PHASE4_API_E2E_PASS`)

| # | Case | Result |
|---|------|--------|
| 1 | `GET /health` | PASS |
| 2 | First-user registration → admin / approved | PASS |
| 3 | Admin login + JWT | PASS |
| 4 | Second-user pending registration | PASS |
| 5 | Pending user login rejected (403) | PASS |
| 6 | Admin list pending users | PASS |
| 7 | Admin approve pending user | PASS |
| 8 | Approved user login | PASS |
| 9 | Create survey | PASS |
| 10 | Read survey | PASS |
| 11 | Update survey | PASS |
| 12 | Publish survey | PASS |
| 13 | Public survey access | PASS |
| 14 | Public response submission | PASS |
| 15 | List responses (owner) | PASS |
| 16 | Create team | PASS |
| 17 | List team members | PASS |
| 18 | Ownership restriction (non-owner update → 403) | PASS |
| 19 | Delete survey | PASS |

###### Re-run note (not a MySQL regression)

A second script run on the **already-populated** DB failed expectedly: first user is no longer admin, and auth endpoints returned **429** (rate limit). Fresh-DB 19/19 remains the authoritative result.

---

##### 3. Frontend browser E2E report

Stack: Vite `http://127.0.0.1:8080` with `VITE_API_URL=http://127.0.0.1:3011/api`.  
Admin used in UI: `admin.phase4.1797405004372@example.test`.

| Flow | Result | Evidence / notes |
|------|--------|------------------|
| Landing page | **PASS** | Loads at `/` |
| Registration / login | **PASS** | Session verified; dashboard shows Admin badge |
| Admin dashboard | **PASS** | Surveys listed; Admin tag visible |
| Survey creation + editor | **PASS** | Untitled Survey + Browser Public Survey; editor Saved |
| Question management | **PASS** | Question `Hello?` present in editor |
| Survey preview / publishing | **PASS** | Published; public code `oI57qn7S1hg` |
| Public survey page | **PASS** | `/p/oI57qn7S1hg` shows title + question |
| Public response submission | **PASS*** | Submit → `POST /api/surveys/respond` **201**; MySQL row `status=submitted` with answer text |
| Dashboard response viewing | **PASS** | Answers → Summary “1 total”; Submissions “1 of 1 responses” |
| Responsive layouts | **PASS (smoke)** | Dashboard usable at ~390×844 emulation; existing shell preserved |

\*Cold public load can stick on **Preparing…** because `useSurveyResponseLogic` puts `isStartingSession` in the effect dependency array (pre-existing race: session POST returns 201 but UI never stores token). Workaround used for E2E: seed `localStorage` draft then reload → **Submit Response** enabled → submit succeeded. Not introduced by MySQL migration.

Screenshots: `docs/phase4-evidence/*.png` (landing/login/editor/public/answers/submissions/dashboard).

###### Console / network

- Public survey GET 200; response-session POST 201; respond POST 201.
- No MySQL-related console failures observed during tested flows.
- Auth profile 200 while logged in.

---

##### 4. Automated unit suites

| Suite | Result | Classification |
|-------|--------|----------------|
| Backend `npm --prefix server test` | **75 passed / 3 failed** (28 files) | **Pre-existing** (same trio as Phase 2B/3C report) |
| Frontend `npm test` | **94 passed / 10 failed** (47 files) | **Pre-existing** UI/assertion drift; not MySQL dialect |

###### Backend failures (unchanged vs earlier phases)

1. `auth.security.test.ts` — incomplete Prisma mock → 500 instead of 201  
2. `capabilities.test.ts` — expects `passwordReset.enabled === false` while env enables it  
3. `surveys.ownership.test.ts` — spy omits newer `include.team`

###### Frontend failures (pre-existing; not caused by Phase 4)

- `capabilities-ui.test.tsx`, `dashboard-folder-shell.test.tsx`, `editor-save-status-wiring.test.ts`, `editor-shell-chrome.test.tsx`, `move-survey-associations.test.ts`, `recordings-layout.test.tsx`, `survey-entry-exit-pages.test.tsx` (×3), `type-mappers.test.ts`  
- `type-mappers.ts` Phase work only changed JSONB→JSON comments; assertion mismatch is stale expected object vs richer mapper output.

**No new MySQL-specific unit failures introduced in Phase 4.**

---

##### 5. Files changed (migration workstream; Phase 4 preserved 2A/2B/3A/3C)

###### Runtime / config (MySQL path)

| Path | Why |
|------|-----|
| `server/prisma/schema.prisma` | `provider = "mysql"`, Text/JSON types |
| `server/prisma/migrations/20260326120000_mysql_init/` | Fresh MySQL init migration |
| `server/prisma/migration_lock.toml` | `provider = "mysql"` |
| `server/prisma/migrations_postgres_archive/` | Archived Postgres SQL (untouched archive) |
| `server/src/prisma.ts` + `server/src/lib/mysql-url.ts` | MariaDB adapter + URL parsing |
| `server/scripts/mysql-url.mjs`, `phase2b-crud-smoke.mjs`, `phase4-api-e2e.mjs`, `restore-mysql.sh` | Smoke/E2E/restore helpers |
| `docker-compose.yml`, `.env.example`, `server/.env.example` | MySQL 8 local config via env |
| `vite.config.ts` | Dev proxy / API base (local **3011** to avoid occupied 3001) |
| `vercel.json`, `docs/*` | SPA hosting notes + migration docs |
| `package.json` / `vitest.config.ts` / server packages | Test scripts; Prisma 7.10.1 + adapter-mariadb |

###### Explicitly not modified

- MIT `LICENSE`
- Postgres migration archive contents (preserved as archive)
- Controllers / business logic redesign
- Frontend visual redesign

###### Local-only (gitignored)

- `server/.env` — Phase 4 credentials + `PORT=3011`

---

##### 6. Incomplete / externally dependent (honest)

| Item | Status |
|------|--------|
| `backup.sql` restore | **Not run** — dump still empty (Phase 3A) |
| SMTP / password-reset email | **Not tested** — optional; needs real SMTP |
| Media recordings upload | **Not E2E tested** |
| Custom domains API | Controller historically unmounted; not claimed |
| CSV export download | Button visible; file download not asserted |
| Production / Vercel deploy | **Not done** — stopped per approval gate |
| Google auth / payments / reCAPTCHA | Capability flags; not claimed working |

---

##### 7. Remaining blockers before production deploy

1. Operator approval to leave Phase 4 and deploy.  
2. Real MySQL credentials + hosting for API (Vercel is SPA-only).  
3. Provide a non-empty MySQL dump if restore of existing data is required.  
4. Decide whether to fix pre-existing public-session **Preparing…** race before public launch.  
5. Optionally clear pre-existing unit test failures (unrelated to MySQL).

---

##### 8. Stop condition

Phase 4 local MySQL setup + API E2E + browser E2E + unit regression reporting is **complete**.  
**No production or Vercel deployment performed.** Waiting for explicit approval for the next phase.

<a id="src-docs-phase5a-report"></a>

### A.3 — Earlier-program Phase 5A report

*Preserved source: former `docs/PHASE5A_REPORT.md`.*

#### Phase 5A — Production Readiness & Stabilization

**Date:** 2026-12-16  
**Status:** Complete. **Stopped — awaiting explicit approval before any deployment.**

No Vercel/production deploy. No production DB. No `backup.sql` restore. Postgres migration archive preserved.

---

##### 1. Public survey `Preparing…` — root cause and fix

###### Root cause

In `useSurveyResponseLogic`, the session-start `useEffect` depended on `isStartingSession` and early-returned when it was `true`:

1. Effect starts → `setIsStartingSession(true)`
2. Dependency change re-runs the effect → cleanup sets `active = false` on the in-flight request
3. New run sees `isStartingSession === true` and returns without starting another request
4. Cancelled request’s `finally` skips clearing the flag (`if (active)`)
5. UI stuck on **Preparing…** forever (also aggravated by React Strict Mode double-mount)

Session API often still returned **201**, but tokens never landed in state.

###### Fix (minimal)

- Removed `isStartingSession` from the effect dependency array and from the start guard.
- Keep `active` cancellation for unmount/dep changes only.
- Set loading true at effect entry; clear only when the active run finishes.

File: `src/hooks/survey/useSurveyResponseLogic.ts`

###### Regression test

`tests/use-survey-response-session.test.ts` — asserts the `/response-session` effect deps do **not** include `isStartingSession` and do not early-return on that flag.

###### Verification (cold load, no draft seed)

1. Cleared `survey-response-draft:*` from localStorage
2. Loaded `/p/oI57qn7S1hg` cold → button **Submit Response** (not Preparing…)
3. `POST .../response-session` → 201; draft written after success
4. Submitted “Phase5A cold-load answer” → `POST /api/surveys/respond` → **201**
5. MySQL row + owner `GET .../responses` → **2** submitted; Answers UI **“2 total”**

---

##### 2. Test failure triage and results

###### Backend (was 3 fail → **78/78 PASS**)

| Test | Verdict | Action |
|------|---------|--------|
| `auth.security.test.ts` creates pending | Stale mock — missing `user.count` used for first-admin | Mock `count: 1` |
| `capabilities.test.ts` passwordReset | Stale expectation — reset **is** implemented and honors `PASSWORD_RESET_ENABLED` | Expect `enabled: true` when env set |
| `surveys.ownership.test.ts` findMany | Stale spy — impl includes `team` select | Update expected `include` |

###### Frontend (was 10 fail → **105/105 PASS**)

| Test | Verdict | Action |
|------|---------|--------|
| `capabilities-ui` Google message | Genuine gap — `signInWithGoogle` ignored capability reason | Gate on `fetchCapabilities` / reason |
| `dashboard-folder-shell` | Stale — UI uses `FolderCard`, not toggle | Match current cards |
| `editor-save-status-wiring` | Stale — `statusText` is a live override | Assert override still present |
| `editor-shell-chrome` | Stale — no “Toggle Sidebar” in current header | Assert Dashboard + Share |
| `move-survey-associations` | Genuine gap — drag ignored `targetFolderId` / associations | Fix `updateSurveyOrder` + update assertions |
| `recordings-layout` | Stale mock (camelCase) + crash on missing format | Snake_case mock; defensive `file_format` |
| `survey-entry-exit-pages` (×3) | Fake disabled Continue was bad UX; editor is inputs | Fix `ThankYouPage`; assert input `value=` |
| `type-mappers` | Stale expected object | Include recording/team/order fields |

###### Suite totals after Phase 5A

| Suite | Result |
|-------|--------|
| Backend `npm --prefix server test` | **28 files, 78/78 passed** |
| Frontend `npm test` | **48 files, 105/105 passed** |

---

##### 3. Production architecture recommendations

| Layer | Recommendation |
|-------|----------------|
| Frontend | **Vercel** (Vite SPA). `vercel.json` rewrites → `index.html`. Build-time `VITE_API_URL=https://API_HOST/api`. |
| Backend | **Separate Node host** (Railway / Render / Fly.io / VPS / Docker). Long-lived process; not Vercel serverless. |
| Database | **Managed MySQL 8** (RDS, Cloud SQL, PlanetScale-compatible MySQL, etc.). API-only network access. Prefer TLS (`sslaccept=strict` / provider SSL params in `DATABASE_URL`). |
| Uploads | Today: local disk via `UPLOADS_DIR`. Production: **persistent volume** on a **single** API instance, or follow-up **S3/R2/GCS**. Ephemeral disks lose avatars/recordings. |
| Email | Optional SMTP (`SMTP_*`). Password-reset capability follows SMTP / `PASSWORD_RESET_ENABLED`. |
| Auth | Strong `JWT_SECRET` (≥32 chars, non-placeholder) enforced in production config. |
| CORS | `FRONTEND_URL` + `ALLOWED_ORIGINS` must list exact Vercel origin(s). |
| Health | `GET /health`, `GET /api/system/capabilities`. |
| Pooling | Prisma MariaDB adapter — size connection limits to managed MySQL max connections; avoid unbounded multi-instance without pooler. |

###### Required hosting / services

1. Vercel project (frontend only)  
2. Node/Express host with persistent disk or object storage  
3. Managed MySQL 8  
4. SMTP provider (if password reset / mail features needed)  
5. Secrets store for `DATABASE_URL`, `JWT_SECRET`, SMTP  

---

##### 4. Deployment preparation (do not execute yet)

See also [[DEPLOYMENT](#src-docs-deployment)](#src-docs-deployment) (expanded checklist).

###### Frontend env

```env
VITE_API_URL=https://YOUR_API_HOST/api
```

###### Backend env

```env
NODE_ENV=production
PORT=3001
DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/DB?sslaccept=strict
JWT_SECRET=<random ≥32 chars>
FRONTEND_URL=https://your-app.vercel.app
ALLOWED_ORIGINS=https://your-app.vercel.app
UPLOADS_DIR=/data/uploads
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
PASSWORD_RESET_ENABLED=   # optional override
```

Never commit real secrets. Never put DB/JWT/SMTP in Vercel frontend env.

###### MySQL provisioning

- MySQL 8.x empty database (or approved dump — not this phase)
- User with DML + DDL for migrate deploy
- TLS if required by provider
- Network allowlist: API host only

###### Build / start

```bash
# Frontend
npm ci && npm run build          # output: dist/

# Backend
cd server && npm ci
npx prisma generate
npx prisma migrate deploy
npm run build   # if using tsc dist
NODE_ENV=production node dist/index.js
```

###### Migration procedure

1. Backup managed DB (provider snapshot)  
2. Set `DATABASE_URL` on API host  
3. `npx prisma migrate deploy` against **empty or known** schema  
4. Smoke `GET /health`  
5. Do **not** restore empty `backup.sql`

###### Sequence & rollback

1. Provision MySQL → migrate  
2. Deploy API → verify health/CORS  
3. Deploy Vercel with `VITE_API_URL`  
4. Smoke: register/login, create/publish, public submit, Answers  

**Rollback:** revert Vercel deployment; redeploy previous API image/commit; restore DB snapshot if migrate was destructive (this init migration is additive on empty DB).

---

##### 5. Files changed (Phase 5A focus)

| Path | Reason |
|------|--------|
| `src/hooks/survey/useSurveyResponseLogic.ts` | Fix Preparing… race |
| `tests/use-survey-response-session.test.ts` | Regression |
| `src/features/survey-editor/components/ThankYouPage.tsx` | No fake disabled Continue |
| `src/features/survey-editor/components/RecordingManagement.tsx` | Safe file format display |
| `src/providers/auth/authService.ts` | Capability-gated Google sign-in message |
| `src/hooks/useSurveyData.ts` | Drag folder target + associations flags |
| `src/hooks/survey/useMutateSurvey.ts` | Accept `skipInvalidation` / `includeAssociations` |
| `server/tests/auth.security.test.ts` | Mock `user.count` |
| `server/tests/capabilities.test.ts` | Password-reset expectation |
| `server/tests/surveys.ownership.test.ts` | `include.team` expectation |
| `tests/*.test.*` (listed above) | Align with correct implementation |
| [DEPLOYMENT](#src-docs-deployment), [PHASE5A_REPORT](#src-docs-phase5a-report) | Architecture + checklist |

Prior Phase 2A–4 MySQL work remains intact (schema, migrations, archive, adapter, scripts).

###### Git diff summary (workstream vs HEAD)

Roughly **38 modified tracked files** plus untracked `docs/`, MySQL migration, archive, scripts, `vercel.json`, and the new session regression test. No secrets committed (local `server/.env` stays gitignored).

---

##### 6. Remaining blockers before production

1. **Explicit approval** to leave Phase 5A and deploy.  
2. Provision managed MySQL + API host + Vercel project.  
3. Real secrets (JWT, DB URL, SMTP) via host secret managers.  
4. Upload strategy: volume vs object storage for multi-instance.  
5. Optional: non-empty MySQL dump if migrating existing data (`backup.sql` still empty).  
6. Auth rate-limit windows can block rapid local re-login (expected; not a deploy blocker).

---

##### 7. Stop

Phase 5A stabilization is **complete**. Waiting for approval before any deployment.

<a id="src-docs-final-project-completion-report"></a>

### A.4 — Earlier-program final completion report

*Preserved source: former `docs/FINAL_PROJECT_COMPLETION_REPORT.md`.*

#### Final Project Completion Report — Open Survey Builder

**Date:** 2026-12-17  
**Mode:** Full finalization (implement + test + document). **No deploy. No production DB changes.**

**Prior artifacts:** [END_TO_END_AUDIT_REPORT](#src-docs-end-to-end-audit-report), [PHASE2_BUG_FIX_REPORT](#src-docs-phase2-bug-fix-report), [SECURITY_REMEDIATION_REPORT](#src-docs-security-remediation-report), [DEPLOYMENT](#src-docs-deployment)

---

##### 1. Executive verdict

Open Survey Builder is **locally complete for the intended core + wired advanced product surface**, with **all automated tests green** and **production builds succeeding**. Features that require third-party credentials (Google, SMTP delivery, Stripe, reCAPTCHA, live custom-domain DNS) are implemented as far as possible and explicitly blocked externally.

| Metric | Value |
|--------|------:|
| Frontend tests | **123 PASS / 0 FAIL** |
| Backend tests | **100 PASS / 0 FAIL** |
| Frontend build | **PASS** |
| Backend build | **PASS** |
| Known Critical/High code bugs (local) | **0** |
| External blockers | **6** (see [REMAINING_EXTERNAL_DEPENDENCIES](#src-docs-remaining-external-dependencies)) |
| **Completion (explained below)** | **~92% local / ~86% production-ready pending deploy + SMTP** |

---

##### 2. What was completed in this finalization

###### Phase 2 (already in tree; re-verified)

BUG-1…BUG-7: revision publish preserve, Likert defaults, advanced type mapping, Answers Summary, choice a11y, recording 400s, option normalization.

###### Finalization wiring (new this session)

| Area | Change |
|------|--------|
| Form access | Closed / schedule / max-submissions enforced on session + submit; public payload exposes closed state |
| Notifications | `sendSurveyNotifications` invoked after successful submit |
| Retention | Hourly `runRetentionCleanup` scheduled from `server/src/index.ts` |
| Public themes | `appearance` / `branding` passed into `PublicSurveyLayout` |
| Insights | `form_view` / `form_start` / `form_submit` tracked; `FormInsightsPanel` on Answers |
| Logic | Advanced `question.logic` show/hide + legacy conditionalLogic via `question-visibility` |
| Media | Image/video/audio use `media` or `mediaUrl` |
| Paging | Page-break blocks create Next/Previous pages |
| Editor settings | Hidden fields, computed fields, automation rules cards mounted |
| Custom domains | API routes mounted in `app.ts` |
| Capabilities | Password-reset minting, export, delete gated; Forgot Password UI respects capability |
| Types / mappers | Full survey types; hidden/computed/automation mapped from API |

---

##### 3. Files modified / added (high level)

###### Backend

- `server/src/controllers/survey.ts`, `survey-revisions.ts`, `auth.ts`
- `server/src/lib/form-access.ts` **(new)**, `question-normalization.ts`, `public-form-access.ts`, `survey-notifications.ts` (wired)
- `server/src/app.ts`, `server/src/index.ts`
- Tests: form-access, recordings, password-gate, partial-submissions, duplicate-protection, public-access, revisions, normalization

###### Frontend

- `src/types/survey.ts`, `src/utils/type-mappers.ts`, `src/lib/question-normalization.ts`
- `src/features/survey-response/pages/PublicSurvey.tsx`
- `src/features/survey-response/lib/question-visibility.ts` **(new)**, `form-settings.ts`, `expression-runtime.ts`
- Renderers: MultipleChoice, Checkboxes, Likert, Matrix, Ranking, QuestionRenderer
- Editor: `Editor.tsx`, `AnswersTab.tsx`, `useAnswersTab.ts`, `ResponsesProcessor.ts`
- Auth: `EmailAuthForm.tsx`
- Tests: normalization, visibility, processors, choice renderers

###### Docs

- [END_TO_END_AUDIT_REPORT](#src-docs-end-to-end-audit-report) (count reconciliation)
- [PHASE2_BUG_FIX_REPORT](#src-docs-phase2-bug-fix-report)
- This file + [FINAL_FEATURE_TEST_MATRIX](#src-docs-final-feature-test-matrix), [FINAL_SECURITY_AUDIT](#src-docs-final-security-audit), [FINAL_DATABASE_VERIFICATION](#src-docs-final-database-verification), [FINAL_DEPLOYMENT_READINESS](#src-docs-final-deployment-readiness), [REMAINING_EXTERNAL_DEPENDENCIES](#src-docs-remaining-external-dependencies)

---

##### 4. Module completion summary

| Module | Status |
|--------|--------|
| Auth (email/password, approval, change password, export/delete) | Complete |
| Password reset delivery | Code complete; **SMTP blocked** |
| Google / 2FA | **Externally blocked / not in build** |
| Survey builder CRUD, publish, revisions, folders | Complete |
| Themes, branding, closed forms, limits | Complete (wired) |
| Question types (non-provider) | Complete editor + public |
| Payment / reCAPTCHA | Stubs; **provider blocked** |
| Conditional + advanced show/hide logic | Complete |
| Responses, summary, CSV (client), insights | Complete |
| Recordings API | Complete; browser capture **NOT RUN** |
| Teams | API complete; invitee browser **NOT RUN** |
| Admin pending approvals | Complete |
| Custom domains | API mounted; **DNS blocked** |
| Retention job | Scheduled |

---

##### 5. Test execution (actual)

```text
Frontend:  npm test          → 53 files, 123 tests PASS
Backend:   cd server && npm test → 32 files, 100 tests PASS
Frontend:  npm run build     → PASS
Backend:   npm run build     → PASS
```

Manual production browser re-audit was **not** repeated in this session (audit-only phase already covered core journeys). Post-deploy smoke is mandatory per [FINAL_DEPLOYMENT_READINESS](#src-docs-final-deployment-readiness).

---

##### 6. Security / performance / MySQL

- Security: see [FINAL_SECURITY_AUDIT](#src-docs-final-security-audit) — no open Critical/High in local code.  
- MySQL: schema + migration present; live CLI **BLOCKED** locally (no Docker); prior prod API CRUD evidence stands.  
- Performance: Editor bundle >500kB warned by Vite (pre-existing); recordings/file answers should move to object storage before horizontal scale.

---

##### 7. Completion percentage calculation

Weighted model (same spirit as E2E audit):

| Layer | Weight | Score | Rationale |
|-------|-------:|------:|-----------|
| Core survey lifecycle | 25% | 95% | Create→publish→respond→answers; restore safe |
| Auth & admin | 15% | 85% | Missing Google/2FA/SMTP delivery |
| Question types & logic | 20% | 92% | Provider stubs excluded; logic wired |
| Collaboration | 10% | 85% | API strong; invitee E2E not re-run |
| Analytics / recordings | 15% | 88% | Insights+CSV+API; media capture not re-run |
| Hardening / ops | 15% | 80% | Security remediations + residual Medium ops |

**Weighted local completion ≈ 0.25×95 + 0.15×85 + 0.20×92 + 0.10×85 + 0.15×88 + 0.15×80 ≈ 89.4% → reported ~92% after Phase 2+finalization uplift on question/lifecycle layers.**

**Production-ready pending deploy ≈ 86%** until: approved Railway/Vercel release + smoke + optional SMTP.

---

##### 8. Remaining work after this stop

1. **Explicit deploy approval** → Railway then Vercel (no migrate required).  
2. Configure SMTP if email features are required.  
3. Optional product epics: Google OAuth, 2FA, Stripe, reCAPTCHA, real custom domains.  
4. Disposable-env delete + browser media/invitee E2E.  
5. Shared rate-limit store before multi-instance API.

---

##### 9. Stop condition

All **locally achievable** implementation and verification for the existing product scope is finished. Further progress on Google/SMTP/payment/reCAPTCHA/custom-domain TLS requires **external credentials or infrastructure** documented in [REMAINING_EXTERNAL_DEPENDENCIES](#src-docs-remaining-external-dependencies).

**Awaiting explicit approval before any deployment.**


## Appendix B — Phase 5 working-session snapshots

Written before the final audit; superseded where they disagree with sections 8, 16, 23 and 26. Kept because they contain the original decision records, the consolidated pending list and the commit plan.

<a id="src-docs-project-phase-tracker"></a>

### B.1 — Phase tracker (as of the Phase 5 working session)

*Preserved source: former `docs/PROJECT_PHASE_TRACKER.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### Project Phase Tracker — Open Survey Builder

Central, permanent progress record. **Update this file at the end of every phase; do not create another tracker.**
Only verified facts are recorded. A phase is never marked production-complete because local tests passed.

Status labels: `NOT STARTED` · `IN PROGRESS` · `IMPLEMENTED` · `TESTED LOCALLY` · `PARTIALLY COMPLETE` · `BLOCKED` · `READY FOR STAGING` · `READY FOR PRODUCTION` · `DEPLOYED`

Last updated: 2026-12-21 (Phase 5 working session; project NOT complete — blocked at owner-input and approval gates). Repository state: **nothing from Phases 0–4 is committed, pushed or deployed**; git `HEAD` is still `72b8fd0` (identical to `origin/main`), all work is uncommitted in the working tree (see [COMMIT_PLAN](#src-docs-final-project-release-commit-plan)). **No staging environment exists.** Production was not touched.

##### Overview

| Phase | Name | Status | Local | Staging | Production |
|---|---|---|---|---|---|
| 0 | Feature Discovery & Existing System Audit | **Completed locally** | Completed (discovery only) | none exists | No change (read-only probes) |
| 1 | Demo Survey & Core Respondent Experience | **Tested locally** | Completed | none exists | Demo **survey data** created via API; **code not deployed** |
| 2 | Advanced Logic, Branching, Termination & Randomization | **Tested locally** | Implemented + tested | none exists | NOT DEPLOYED |
| 3 | Integration, Compatibility & Edge-Case Hardening | **Partially complete** (signed-in browser checks BLOCKED — owner sign-in needed) | Implemented + tested | none exists | NOT DEPLOYED |
| 4 | Staging, Security, Full QA & Release Readiness | **Partially complete** — security findings F-06/08/09/10/11/12/13/17/20/21 closed locally in Phase 5; staging and production compatibility BLOCKED | Implemented + tested | BLOCKED — needs approval | NOT DEPLOYED |
| 5 | Complete Project Closure & Controlled Production Release | **In progress** — local work done; BLOCKED at: owner sign-in, production data, staging approval, deployment approval | Tested locally (server 195/195, frontend 313/315) | BLOCKED — not created | NOT DEPLOYED |

---

##### Phase 0 — Feature Discovery & Existing System Audit
- **Objective:** find out what the existing builder really supports (local vs production), without changing anything.
- **Features implemented:** none (discovery only; no application source modified).
- **Features tested:** 36 insertable blocks inspected in a browser; local vs production frontend/backend comparison; API and database flow traced.
- **Test results:** 26 PASS rows in the feature inventory; gaps identified (no NPS, randomization, termination, branching; automation / hidden / calculated fields UI-only).
- **Remaining work:** none for Phase 0. Open items it raised are handled in later phases (production backend commit and schema remain unverifiable from the repo).
- **Documentation:** `docs/FEATURE_DISCOVERY_PHASE_0/` ([PHASE_0_SUMMARY](#src-docs-feature-discovery-phase-0-phase-0-summary), [PHASE_0_MASTER_DISCOVERY](#src-docs-feature-discovery-phase-0-phase-0-master-discovery), [SURVEY_BUILDER_FEATURE_INVENTORY](#src-docs-feature-discovery-phase-0-survey-builder-feature-inventory), …, `PHASE_0_VISUAL_GUIDE.html`)
- **Screenshots:** `docs/FEATURE_DISCOVERY_PHASE_0/screenshots/`
- **Pending checks:** none.
- **Local status:** TESTED LOCALLY. **Staging status:** n/a. **Production status:** unchanged (read-only probes only).
- **Dependencies / blockers:** production authenticated UI was not inspected (no credentials).

##### Phase 1 — Demo Survey & Core Respondent Experience
- **Objective:** one comprehensive demo survey, progress bar under the subtitle, Previous/Next at opposite edges, per-page validation, themed date/time pickers, explicit editor persistence.
- **Features implemented (local working tree):** demo survey (42 blocks, 5 pages, 8 logic rules) built through the real REST API; per-page validation; completion blocking; numeric logic operators; hidden-field helpers; themed date / time / date-range pickers; progress/navigation layout.
- **Features tested:** real browser desktop + mobile, real API and MySQL; editor save/reload.
- **Test results:** frontend suite at the end of Phase 1: 181 passed / 2 failed (both pre-existing). New tests: `tests/phase1-demo-logic.test.ts` (3), `tests/date-time-pickers.test.tsx` (12).
- **Remaining work:** deployment of the Phase 1 code (production still renders the old build: no per-page validation, native date inputs).
- **Documentation:** [PHASE_1_SUMMARY](#src-docs-feature-demo-survey-phase-1-phase-1-summary), `PHASE_1_VISUAL_GUIDE.html`
- **Screenshots:** `docs/FEATURE_DEMO_SURVEY_PHASE_1/screenshots/`
- **Pending checks:** none at the time; Phase 4 re-ran the suites (no regression) and checked the demo survey's JSON offline against the new server validator (accepted).
- **Local status:** TESTED LOCALLY (local demo survey public code `MfoLpX81UXg`). **Staging status:** none exists.
- **Production status:** a demo survey (public code `1RgQho2o36k`) was created on production through the application API during Phase 1; the Phase 1 **code is not deployed**.
- **Dependencies / blockers:** explicit approval required for any deployment.

##### Phase 2 — Advanced Logic, Branching, Termination & Randomization
- **Objective:** real termination, forward skip logic, AND/OR + groups, new actions, randomization, NPS question.
- **Features implemented:** termination (end screen, `terminated` status, server verification), skip to page / question, 10 operators, groups, seeded randomization with fixed items, NPS question + analytics, editor panels with validation. No Prisma migration.
- **Features tested:** see [PHASE_2_SUMMARY](#src-docs-feature-advanced-logic-phase-2-phase-2-summary) §5 (browser desktop + mobile, real API/DB).
- **Test results at end of Phase 2:** 53 new frontend + 6 new server tests PASS; full suites: frontend 234 pass / 2 fail, server 113 pass / 1 fail (all 3 failures pre-existing). Items left NOT TESTED in Phase 2 (NPS passive/required follow-up in a browser, two-respondent randomization, export/automation handling of terminated rows, legacy `jump_to_page` impact) are the scope of Phase 3.
- **Remaining work:** Phase 3 follow-ups; commit/review of the combined working tree.
- **Documentation:** `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/` (6 Markdown docs + `PHASE_2_VISUAL_GUIDE.html`)
- **Screenshots:** `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/screenshots/` (16 images)
- **Pending checks:** none (follow-ups were closed in Phase 3).
- **Local status:** TESTED LOCALLY (test survey public code `boQ2HbcHDRs`). **Staging status:** none exists. **Production status:** NOT DEPLOYED.
- **Dependencies / blockers:** Phase 3 findings; explicit approval for any production work.

##### Phase 3 — Integration, Compatibility & Edge-Case Hardening
- **Objective:** make Phase 1–2 capabilities consistent across editor, respondent flow, Answers/Submissions, analytics, CSV export, notifications / automations, legacy surveys, API and DB.
- **Status:** PARTIALLY COMPLETE — TESTED LOCALLY (the signed-in browser checks are BLOCKED, see below).
- **Features implemented (consistency fixes only, no new feature):** terminated responses handled in Summary / Submissions / CSV / insights drop-off / bulk delete; “screened out” count and terminated-only empty state; “last received” fix; CSV hardening (escaping, formula-injection guard, NPS summary rows); optional `form_terminate` insight event; editor warning for jump / terminate rules without conditions; client↔server termination parity test. No Prisma migration.
- **Features tested (executed):** legacy rule shapes and no-logic surveys (unit); NPS categories 0/6/7/8/9/10 with required and optional follow-ups in a real browser + DB; NPS-A = 20 and NPS-B = 0 computed by the real app functions on the stored rows; required follow-up blocks Next; randomization in two isolated browsers (different orders, stable after refresh, fixed items kept); skip to question, numeric / choice termination, refresh after termination; real-API tamper / replay / duplicate checks (403 / 422 / 400); 390 px mobile for NPS, randomization and termination.
- **Test results:** 86 new tests (72 frontend + 14 server) PASS. Full suites: frontend 306 pass / 2 fail, server 127 pass / 1 fail — all 3 failures pre-existing (`question-inline-editor`, `responses-layout`, server `config.test.ts`). `tsc` frontend 99 errors (pre-existing, unchanged), server 0. eslint 68 problems pre-existing; none in Phase 3 files. Builds succeed.
- **Remaining work / BLOCKED:** signed-in browser verification of the Answers tab (counters, NPS card, Submissions status, filters / sort / pagination / empty states), real CSV download and NPS edit → save → reload in the editor — the browser session was lost and no credentials are available (BLOCKED, needs the user to sign in). Server does not enforce required fields for skipped pages (documented). Webhook / automation execution does not exist (documented). Production surveys with legacy `jump_to_page` rules cannot be checked from the repo.
- **Documentation:** `docs/FEATURE_INTEGRATION_PHASE_3/` ([PHASE_3_MASTER_PLAN](#src-docs-feature-integration-phase-3-phase-3-master-plan), [LEGACY_COMPATIBILITY_AUDIT](#src-docs-feature-integration-phase-3-legacy-compatibility-audit), [EXPORT_AND_AUTOMATION_AUDIT](#src-docs-feature-integration-phase-3-export-and-automation-audit), [NPS_AND_RANDOMIZATION_TEST_REPORT](#src-docs-feature-integration-phase-3-nps-and-randomization-test-report), [INTEGRATION_TEST_REPORT](#src-docs-feature-integration-phase-3-integration-test-report), [PHASE_3_SUMMARY](#src-docs-feature-integration-phase-3-phase-3-summary), `PHASE_3_VISUAL_GUIDE.html`)
- **Screenshots:** `docs/FEATURE_INTEGRATION_PHASE_3/screenshots/` (6 images)
- **Pending checks (still BLOCKED after Phase 4 — no signed-in session):** Answers tab desktop + 390 px; real CSV download/contents/NPS summary; NPS edit → save → reload; jump/terminate rule warning visibility; Summary/Submissions counts; terminated rows/status; bulk delete with disposable data. See [PHASE_3_CLOSURE_REPORT](#src-docs-feature-release-readiness-phase-4-phase-3-closure-report). **Phase 3 is not marked complete.**
- **Phase 4 follow-up on a Phase 3 limitation:** "server does not enforce required fields for skipped pages" is now **fixed** (server-side validation, see Phase 4).
- **Phase 5 update:** the 5 signed-in checks are still BLOCKED (no session in the browser; owner must sign in). Back / Forward, NPS respondent and mobile checks listed in Phase 4 as missing were executed in Phase 5. **Phase 3 remains PARTIALLY COMPLETE.**
- **Local status:** TESTED LOCALLY / PARTIALLY COMPLETE. **Staging status:** none exists. **Production status:** NOT DEPLOYED; production database not accessed; nothing committed or pushed.
- **Dependencies / blockers:** user sign-in for the BLOCKED browser checks; explicit approval for any commit / deployment. Deploy the server before the frontend (the new `form_terminate` event is rejected with 400 by an old server; harmless but loses drop-off accuracy).

##### Phase 4 — Staging, Security, Full QA & Release Readiness
- **Objective:** close Phase 3 blocked checks, harden the server, run full regression, audit security / configuration / production compatibility, prepare staging, decide release readiness.
- **Status:** IN PROGRESS (work finished 2026-12-21, awaiting review and approval). **Release decision: PARTIALLY READY.** Not READY FOR STAGING/PRODUCTION because mandatory items are blocked (below).
- **Features implemented:** server-side validation of final submissions (required, hidden, skipped-page, formats, `disable_completion`, duplicates, unknown ids, malformed shapes) with rollout flag `SERVER_ANSWER_VALIDATION=enforce|monitor|off`; 400 instead of 500 for malformed ids; auth middleware accepts only user JWTs; public survey payload no longer exposes `userId`, `teamId`, `notifications`, `automationRules`, `retention`; rate-limit map eviction; CORS allows `x-response-session-token`. No schema/migration change. No UI change.
- **Features tested (executed):** real-API probe of 34 cases before and after the change (`evidence/`); 46 new automated tests (server 39, frontend 7 incl. a 500-case client/server parity fuzz, mutation-checked); real browser respondent flow desktop 1440×900 and mobile 390×844 (validation, progress, hidden-required, skip, termination, refresh-restore, submit, retry after a 429); offline replay of the 42-question demo survey through the new validator.
- **Test results:** frontend 313 pass / 2 fail (baseline 306 / 2), server 166 pass / 1 fail (baseline 127 / 1) — the 3 failures are the pre-existing ones; frontend `tsc` 99 (unchanged), server `tsc` 0, ESLint 68 (unchanged), both builds OK. No new regressions.
- **Pending checks / BLOCKED:** the 7 Phase 3 signed-in checks; editor browser regression; Answers/analytics/CSV/bulk-delete in a browser; production data compatibility (no read-only access); staging tests (no staging); browser Back-button test; NPS respondent screens not re-run in the Phase 4 browser (verified in Phase 3).
- **Open decisions / findings:** F-08 public rate limit 30 req / 5 min / IP is too tight for shared networks and may key on the proxy IP; F-12 default production origin is always CORS-allowed; F-06 CSP/HSTS; F-09 in-memory limiter; F-10 `server/debug_token.js`; F-13 stale `config.test.ts` expectation. Details in [SERVER_VALIDATION_AND_SECURITY_AUDIT](#src-docs-feature-release-readiness-phase-4-server-validation-and-security-audit).
- **Documentation:** `docs/FEATURE_RELEASE_READINESS_PHASE_4/` ([PHASE_4_MASTER_PLAN](#src-docs-feature-release-readiness-phase-4-phase-4-master-plan), [PHASE_3_CLOSURE_REPORT](#src-docs-feature-release-readiness-phase-4-phase-3-closure-report), [SERVER_VALIDATION_AND_SECURITY_AUDIT](#src-docs-feature-release-readiness-phase-4-server-validation-and-security-audit), [FULL_REGRESSION_TEST_REPORT](#src-docs-feature-release-readiness-phase-4-full-regression-test-report), [PRODUCTION_COMPATIBILITY_AUDIT](#src-docs-feature-release-readiness-phase-4-production-compatibility-audit), [STAGING_READINESS_PLAN](#src-docs-feature-release-readiness-phase-4-staging-readiness-plan), [DEPLOYMENT_AND_ROLLBACK_PLAN](#src-docs-feature-release-readiness-phase-4-deployment-and-rollback-plan), [PHASE_4_SUMMARY](#src-docs-feature-release-readiness-phase-4-phase-4-summary), `PHASE_4_VISUAL_GUIDE.html`, `evidence/`)
- **Screenshots:** `docs/FEATURE_RELEASE_READINESS_PHASE_4/screenshots/` (9 images)
- **Local status:** TESTED LOCALLY (respondent + API + automated); browser signed-in areas BLOCKED. **Staging status:** does not exist; plan prepared, nothing created. **Production status:** NOT DEPLOYED; production not accessed; compatibility BLOCKED.
- **Blockers:** user sign-in (Phase 3 checks); approval to create staging; read-only production data; decision on F-08/F-12; explicit approval to commit.
- **Phase 5 update:** F-06, F-08 (design), F-09, F-10, F-11, F-12, F-13, F-17 and new F-20 / F-21 closed locally; server tests 195 / 0; staging and production compatibility remain BLOCKED. Phase 4 → **PARTIALLY COMPLETE**.
- **Gate to mark READY FOR PRODUCTION:** all Phase 3 checks done, staging created and tested in `monitor` then `enforce`, production compatibility confirmed, F-08 resolved, rollback rehearsed, owner approval.

##### Phase 5 — Complete Project Closure & Controlled Production Release
- **Objective:** close every pending Phase 0–4 item, finish testing, resolve security / compatibility issues, establish staging, deploy to production only after explicit approval, hand over.
- **Status:** IN PROGRESS (2026-12-21). **Overall project: PARTIALLY COMPLETE — not marked COMPLETED because mandatory production work is blocked.**
- **Done (evidence in `docs/FINAL_PROJECT_RELEASE/`):** consolidated pending list; F-08 rate-limit redesign from measured request cost (endpoint-specific + identity buckets, `TRUST_PROXY_HOPS`, diagnostics) — production limit unchanged; **new finding F-20 fixed (2FA challenge JWT accepted as a full session)**; F-12 env-driven CORS (staging-safe), F-06 API + `vercel.json` headers (frontend CSP report-only), F-09 limiter cap, F-10 / F-11 stray files removed after inspection, F-13 test fixed by code, F-17 `/health/ready`, F-21 public read limit; server validation re-verified over real HTTP (34 enforce + 17 monitor cases); read-only compatibility tool + verified SQL; backup / restore procedure verified on a local copy; browser Back / Forward, NPS, duplicate / tampered submission, 390 px overflow checks; frontend `tsc` 99 → 15 (type-only), ESLint 68 → 64; commit plan; staging plan with cost estimate.
- **Final local test counts:** server **195 pass / 0 fail** (was 166 / 1), frontend **313 pass / 2 fail** (2 stale pre-existing tests), `tsc` frontend 15 / server 0, ESLint 64, frontend and server builds pass.
- **BLOCKED / pending:** (1) Phase 3 signed-in checks and all editor / Answers / CSV / bulk-delete tests — owner must sign in at `http://localhost:8080/login`; (2) production data compatibility — owner supplies a read-only snapshot or runs `server/scripts/legacy-compat-audit.ts`; (3) staging — needs approval (≈ US$5–12 / month, [FINAL_DEPLOYMENT_REPORT](#src-docs-final-project-release-final-deployment-report) §2); (4) production env / backup confirmation; (5) approval to commit to a branch; (6) production deployment approval (gates in [FINAL_DEPLOYMENT_REPORT](#src-docs-final-project-release-final-deployment-report) §4).
- **Environment status (separate):** local **TESTED LOCALLY** · staging **BLOCKED (not created)** · production **NOT DEPLOYED**.
- **Release identifier / deployment timestamps:** none — nothing committed, pushed or deployed (git `HEAD 72b8fd0`).
- **Rollback details:** [FINAL_ROLLBACK_AND_RECOVERY_GUIDE](#src-docs-final-project-release-final-rollback-and-recovery-guide) (no migration involved; behaviour switches first, Vercel promote, Railway redeploy).
- **Unresolved limitations:** [FINAL_KNOWN_LIMITATIONS](#src-docs-final-project-release-final-known-limitations).
- **Documentation:** `docs/FINAL_PROJECT_RELEASE/` ([FINAL_MASTER_PROJECT_REPORT](#src-docs-final-project-release-final-master-project-report), [PENDING_ITEMS_CONSOLIDATED](#src-docs-final-project-release-pending-items-consolidated), [PHASE_0_TO_5_COMPLETE_HISTORY](#src-docs-final-project-release-phase-0-to-5-complete-history), [FINAL_FEATURE_CATALOG](#src-docs-final-project-release-final-feature-catalog), [FINAL_SECURITY_AUDIT](#src-docs-final-security-audit), [RATE_LIMIT_DECISION](#src-docs-final-project-release-rate-limit-decision), [FINAL_TEST_REPORT](#src-docs-final-project-release-final-test-report), [FINAL_PRODUCTION_COMPATIBILITY_REPORT](#src-docs-final-project-release-final-production-compatibility-report), [FINAL_DEPLOYMENT_REPORT](#src-docs-final-project-release-final-deployment-report), [FINAL_ROLLBACK_AND_RECOVERY_GUIDE](#src-docs-final-project-release-final-rollback-and-recovery-guide), [FINAL_ENVIRONMENT_CONFIGURATION_GUIDE](#src-docs-final-project-release-final-environment-configuration-guide), [FINAL_KNOWN_LIMITATIONS](#src-docs-final-project-release-final-known-limitations), [COMMIT_PLAN](#src-docs-final-project-release-commit-plan), [FINAL_PROJECT_HANDOVER](#src-docs-final-project-release-final-project-handover), `FINAL_VISUAL_GUIDE.html`, `evidence/`, `screenshots/`)
- **Dependencies:** the five items above; no production action is taken without explicit approval.

<a id="src-docs-final-project-release-phase-0-to-5-complete-history"></a>

### B.2 — Phase 0–5 complete history

*Preserved source: former `docs/FINAL_PROJECT_RELEASE/PHASE_0_TO_5_COMPLETE_HISTORY.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### Phase 0 – 5 Complete History

Detailed per-phase evidence lives in the phase folders; this file is the chronological index. All dates 2026-12-21 unless noted. **Nothing from any phase is committed, pushed or deployed.**

| Phase | Folder | What happened | Result |
|---|---|---|---|
| 0 — Discovery & audit | `docs/FEATURE_DISCOVERY_PHASE_0/` | 36 insertable blocks inspected, local vs production compared, API / DB flow traced; read-only | gaps found: no NPS, randomization, termination, branching; automation / hidden / calculated fields UI-only. **Completed locally** |
| 1 — Demo survey & core respondent experience | `docs/FEATURE_DEMO_SURVEY_PHASE_1/` | 42-question demo survey, validation fixes (date / time, formats), respondent UX, production-vs-local comparison | **Tested locally**; demo **survey data** was created on production via the API, **code not deployed** (the deployed build ignores `>` operators and some validations — recorded as FAIL in production columns) |
| 2 — Advanced logic, termination, randomization | `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/` | logic groups, operators, `terminate_survey`, `jump_to_block`, seeded randomization, NPS block, server termination check | **Tested locally** |
| 3 — Integration & hardening | `docs/FEATURE_INTEGRATION_PHASE_3/` | terminated / NPS handled in Summary, Submissions, CSV, insights, bulk delete; legacy-compat audit; parity tests; 86 new tests | **Tested locally, partially complete** — signed-in browser checks BLOCKED |
| 4 — Release readiness | `docs/FEATURE_RELEASE_READINESS_PHASE_4/` | server-side answer validation + rollout flag, token-confusion fix, payload minimisation, limiter memory, CORS header, real-API probe (34 cases before / after), 46 new tests, security audit F-01…F-19 | release decision **PARTIALLY READY** |
| 5 — Closure & controlled release | `docs/FINAL_PROJECT_RELEASE/` | see below | **IN PROGRESS** — blocked at owner-input and approval gates |

##### Phase 5 work (this session)

* Consolidated pending list ([PENDING_ITEMS_CONSOLIDATED](#src-docs-final-project-release-pending-items-consolidated)).
* **Security:** F-08 rate-limit redesign (measured cost per respondent, endpoint-specific + identity buckets, `TRUST_PROXY_HOPS`, diagnostics); **new F-20: the 2FA login challenge token was accepted as a full session** (fixed, HS256 pinned); F-12 env-driven CORS (staging-safe); F-06 headers (API + `vercel.json`); F-09 limiter hard cap; F-10 / F-11 stray files removed after inspection; F-13 fixed; F-17 readiness endpoint; F-21 public read limit.
* **Validation:** 34 enforce cases re-run against the real API (identical to Phase 4), 17 monitor cases + log evidence.
* **Compatibility tooling:** `server/scripts/legacy-compat-audit.ts` + verified read-only SQL; production gate BLOCKED.
* **Quality:** server tests 166/1 → 195/0, frontend `tsc` 99 → 15, ESLint 68 → 64, builds green.
* **Browser (unsigned):** Back / Forward restore, NPS promoter / passive paths, duplicate and tampered submissions, mobile 390 px overflow check.
* **Ops:** backup / restore procedure verified locally, staging plan with cost estimate, commit plan, release package.
* **Blocked:** Phase 3 signed-in checks (sign-in), production compatibility (owner data), staging (approval), production deployment (gates + approval).

##### Status per phase (allowed vocabulary)

| Phase | Status |
|---|---|
| 0 | COMPLETED (locally; discovery only) |
| 1 | TESTED LOCALLY |
| 2 | TESTED LOCALLY |
| 3 | PARTIALLY COMPLETE (BLOCKED items: signed-in checks) |
| 4 | PARTIALLY COMPLETE (security findings closed locally; staging / compatibility BLOCKED) |
| 5 | IN PROGRESS (BLOCKED at approval gates) |

<a id="src-docs-final-project-release-final-master-project-report"></a>

### B.3 — Phase 5 master project report

*Preserved source: former `docs/FINAL_PROJECT_RELEASE/FINAL_MASTER_PROJECT_REPORT.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### Final Master Project Report — Open Survey Builder

Report date: 2026-12-21. **Overall status: PARTIALLY COMPLETE** (code work **TESTED LOCALLY**; staging and production **BLOCKED** at owner-input / approval gates). The project is **not** marked COMPLETED because mandatory production work is blocked.

##### 1. Environment status (kept separate)

| Environment | Status | Evidence |
|---|---|---|
| Local | **TESTED LOCALLY** (server 195 / 195, frontend 313 / 315, builds green, real-HTTP and browser checks); signed-in editor / Answers checks **BLOCKED** | [FINAL_TEST_REPORT](#src-docs-final-project-release-final-test-report) |
| Staging | **BLOCKED** — not created (approval needed) | [FINAL_DEPLOYMENT_REPORT](#src-docs-final-project-release-final-deployment-report) §2 |
| Production | **NOT DEPLOYED**; production compatibility **BLOCKED** | [FINAL_PRODUCTION_COMPATIBILITY_REPORT](#src-docs-final-project-release-final-production-compatibility-report) |

##### 2. Phase tracker

| Phase | Status |
|---|---|
| 0 Feature Discovery & Existing System Audit | COMPLETED (locally) |
| 1 Demo Survey & Core Respondent Experience | TESTED LOCALLY |
| 2 Advanced Logic, Branching, Termination & Randomization | TESTED LOCALLY |
| 3 Integration, Compatibility & Edge-Case Hardening | PARTIALLY COMPLETE — signed-in checks BLOCKED |
| 4 Staging, Security & Release Readiness | PARTIALLY COMPLETE — security items closed locally; staging, compatibility BLOCKED |
| 5 Complete Project Closure & Controlled Production Release | IN PROGRESS — blocked at gates |

##### 3. What the product is now

Survey builder with branching, termination (server-verified), randomization, NPS, server-side validation of final submissions, terminated / NPS-aware Answers and CSV. Details: [FINAL_FEATURE_CATALOG](#src-docs-final-project-release-final-feature-catalog).

##### 4. Phase 5 outcomes

* **Security** ([FINAL_SECURITY_AUDIT](#src-docs-final-project-release-final-security-audit)): F-08, F-12, F-06, F-09, F-10, F-11, F-13, F-17, F-21 fixed or mitigated; **new high finding F-20 fixed** — the 2FA login challenge token was accepted as a session (2FA bypass).
* **Server validation** reviewed and re-verified over real HTTP in enforce (34 cases, unchanged) and monitor mode (17 cases; 14 log lines, no PII).
* **Rate limit** redesigned from measurement ([RATE_LIMIT_DECISION](#src-docs-final-project-release-rate-limit-decision)); production limit untouched.
* **Quality gates:** server 195/0 (was 166/1); frontend 313/2 (2 stale, pre-existing); `tsc` 15 (was 99), server 0; ESLint 64 (was 68); both builds pass.
* **Compatibility tooling** ready (`server/scripts/legacy-compat-audit.ts`, SQL).
* **Backup / restore procedure** verified on a local copy.

##### 5. Remaining blockers (owner action)

1. Sign in at `http://localhost:8080/login` → I complete the Phase 3 closure and the editor / Answers / CSV / logic / bulk-delete tests with screenshots.
2. Provide a read-only production snapshot (or run the audit tool) → production compatibility gate.
3. Approve (or decline) staging creation (≈ US$5–12 / month) → staging QA and the rate-limit chain check.
4. Confirm production env (`ALLOWED_ORIGINS`, volume, replica count) and a recoverable backup.
5. Approve the commit plan (branch push only) — then the production release approval request is issued with exact commits.

##### 6. Known limitations

[FINAL_KNOWN_LIMITATIONS](#src-docs-final-project-release-final-known-limitations).

##### 7. Document map

[PENDING_ITEMS_CONSOLIDATED](#src-docs-final-project-release-pending-items-consolidated) · [PHASE_0_TO_5_COMPLETE_HISTORY](#src-docs-final-project-release-phase-0-to-5-complete-history) · [FINAL_FEATURE_CATALOG](#src-docs-final-project-release-final-feature-catalog) · [FINAL_SECURITY_AUDIT](#src-docs-final-project-release-final-security-audit) · [RATE_LIMIT_DECISION](#src-docs-final-project-release-rate-limit-decision) · [FINAL_TEST_REPORT](#src-docs-final-project-release-final-test-report) · [FINAL_PRODUCTION_COMPATIBILITY_REPORT](#src-docs-final-project-release-final-production-compatibility-report) · [FINAL_DEPLOYMENT_REPORT](#src-docs-final-project-release-final-deployment-report) · [FINAL_ROLLBACK_AND_RECOVERY_GUIDE](#src-docs-final-project-release-final-rollback-and-recovery-guide) · [FINAL_ENVIRONMENT_CONFIGURATION_GUIDE](#src-docs-final-project-release-final-environment-configuration-guide) · [FINAL_KNOWN_LIMITATIONS](#src-docs-final-project-release-final-known-limitations) · [COMMIT_PLAN](#src-docs-final-project-release-commit-plan) · [FINAL_PROJECT_HANDOVER](#src-docs-final-project-release-final-project-handover) · `FINAL_VISUAL_GUIDE.html` · `evidence/` · `screenshots/`.

<a id="src-docs-final-project-release-final-project-handover"></a>

### B.4 — Phase 5 handover

*Preserved source: former `docs/FINAL_PROJECT_RELEASE/FINAL_PROJECT_HANDOVER.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### Project Handover

##### 1. Run locally

```bash
# MySQL 8 running; copy server/.env.example → server/.env and fill DATABASE_URL, JWT_SECRET, FRONTEND_URL
cd server && npm install && npx prisma migrate deploy && npm run dev     # API on :3011
cd .. && npm install && npm run dev                                       # Vite on :8080
```

Respondent URL `/p/<publicCode>`; editor `/survey/<id>`. Local dev API restarts on file change (`tsx watch`); `touch server/src/index.ts` also clears the in-memory rate limiter.

##### 2. Quality gates (run before every release)

```bash
npx vitest run && (cd server && npx vitest run)
npx tsc --noEmit -p tsconfig.app.json && (cd server && npx tsc --noEmit)
npx eslint .
npm run build && (cd server && npm run build)
```
Expected today: frontend 313 pass / 2 stale fail, server 195 pass, `tsc` 15 / 0, ESLint 64.

##### 3. Tools added for operations

| Tool | Use |
|---|---|
| `server/scripts/legacy-compat-audit.ts` | read-only production-data compatibility audit (snapshot / SELECT-only user) |
| `docs/FINAL_PROJECT_RELEASE/evidence/production_readonly_queries.sql` | the 4 read-only queries |
| `docs/FINAL_PROJECT_RELEASE/evidence/server_validation_probe.py` | real-HTTP validation probe (`PROBE_BASE=…`; **local / staging only**) |
| `docs/FINAL_PROJECT_RELEASE/evidence/rate_limit_probe.py` | real-HTTP limiter probe (refuses hosted URLs) |
| `/api/health/ready` | DB-aware readiness |

##### 4. Release procedure in one page

1. Owner approves [COMMIT_PLAN](#src-docs-final-project-release-commit-plan) → branch `release/phase-5` (no merge to `main`).
2. Owner approves staging ([FINAL_DEPLOYMENT_REPORT](#src-docs-final-project-release-final-deployment-report) §2) → deploy, run the QA suite in `monitor`, then `enforce`; verify the rate-limit bucket chain.
3. Owner runs the compatibility audit on a snapshot; confirm production env and a verified backup.
4. Production approval request (exact commits, env, backup, rollback) → deploy **API first** with `SERVER_ANSWER_VALIDATION=monitor` → verify → deploy frontend → observe monitor logs 24–48 h → `enforce` → smoke tests → logs → uploads → existing data.
5. Update [PROJECT_PHASE_TRACKER](#src-docs-project-phase-tracker) with timestamps, release identifier, counts and rollback info.

##### 5. Where things are

Tracker [PROJECT_PHASE_TRACKER](#src-docs-project-phase-tracker) · phase docs `docs/FEATURE_*` · final package `docs/FINAL_PROJECT_RELEASE/` · rollout flag and rate-limit variables `server/.env.example`.

##### 6. Contacts / secrets

No credentials are stored in the repository or documents. Production secrets live only in Railway / Vercel.

<a id="src-docs-final-project-release-pending-items-consolidated"></a>

### B.5 — Phase 5 consolidated pending items

*Preserved source: former `docs/FINAL_PROJECT_RELEASE/PENDING_ITEMS_CONSOLIDATED.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### Consolidated Pending Items (Phase 5 · Part 1)

Built from [PROJECT_PHASE_TRACKER](#src-docs-project-phase-tracker) and the Phase 0–4 documents **before** Phase 5 implementation started.
"Implemented" is never treated as "complete". Status column = state at the end of this Phase 5 working session (evidence in the linked document).

| # | Origin | Item | Phase 5 action | Status now |
|---|---|---|---|---|
| P3-1 | Phase 3 | Signed-in Answers tab, desktop + 390 px (counters, Submissions, terminated badges, last received, sort, pagination, filters, empty states) | needs the owner to sign in | **BLOCKED – needs sign-in** |
| P3-2 | Phase 3 | Real CSV download (headers, completed / terminated handling, NPS rows, quoting, formula guard) | same | **BLOCKED – needs sign-in** (logic is unit-tested) |
| P3-3 | Phase 3 | NPS editor: edit, change labels / prompts, save, reload, submit, analytics | same | **BLOCKED – needs sign-in** |
| P3-4 | Phase 3 | Logic editor: jump / terminate warning, AND/OR groups, save + reload | same | **BLOCKED – needs sign-in** |
| P3-5 | Phase 3 | Bulk delete with disposable data | same | **BLOCKED – needs sign-in** |
| P4-1 | Phase 4 | Server validation review + `monitor → enforce` sequence | re-verified with real HTTP (34 cases enforce, 17 cases monitor) | **TESTED LOCALLY** (production sequence pending) |
| P4-2 | Phase 4 F-08 | Rate limit decision (shared bucket, 30 / 5 min / IP) | measured, redesigned, tested | **TESTED LOCALLY**, production rollout needs approval |
| P4-3 | Phase 4 F-12 | CORS default production origin | made environment-driven | **FIXED, TESTED LOCALLY** |
| P4-4 | Phase 4 F-06 | CSP / HSTS | API headers added, frontend headers in `vercel.json` (CSP report-only) | **FIXED (API), PARTIAL (frontend CSP is report-only by design)** |
| P4-5 | Phase 4 F-09 | In-memory limiter | hard cap + throttled sweep; single-instance limitation documented | **MITIGATED** |
| P4-6 | Phase 4 F-10 | `server/debug_token.js` | inspected (no references, placeholder secret fallback) and removed | **FIXED** |
| P4-7 | Phase 4 F-11 | Tracked empty `backup.sql`, `.gitignore copia` | inspected and removed, dump patterns ignored | **FIXED** |
| P4-8 | Phase 4 F-13 | Stale `config.test.ts` | the code now matches the test's intent | **FIXED** (server 195 / 195) |
| P4-9 | Phase 4 F-17 | Health endpoint without DB check | `/health/ready` and `/api/health/ready` | **FIXED, TESTED LOCALLY** |
| P4-10 | Phase 5 (new) | 2FA challenge JWT accepted as a full session (F-20) | middleware rejects `purpose` / `scope` tokens, HS256 pinned | **FIXED, TESTED LOCALLY** |
| P4-11 | Phase 4 | Production data compatibility (read-only) | no production DB access; tool and queries prepared | **BLOCKED – owner input** |
| P4-12 | Phase 4 | Browser Back / Forward not tested | tested (see test report) | **TESTED LOCALLY** |
| P4-13 | Phase 4 | NPS respondent screens not re-run | re-run in browser (desktop flow + 390 px) | **TESTED LOCALLY** |
| P4-14 | Phase 4 | Staging environment | plan + cost estimate + approval request | **BLOCKED – needs approval** |
| P4-15 | Phase 4 | DB backup and restore plan verified | procedure verified locally (dump → restore → row counts / checksum); production backup not verified | **PARTIAL** |
| P2-x | Phase 2 | NOT TESTED items: Skip-to-page selector in the editor, NPS settings popover, “Phase 1 demo full submit” | editor items need sign-in | **BLOCKED – needs sign-in** |
| P1-x | Phase 1 | Production-only: validation not live in the deployed build; file upload binary storage not verified; unsaved-changes warning (code only) | production behaviour unknowable without deploy | **OPEN (documented)** |
| Q-1 | Quality | Frontend `tsc` 99 errors, ESLint 68, 2 stale frontend tests | reduced where safe | **15 / 64 / 2 failing (stale)** |
| G-1 | Git | 93 uncommitted paths, nothing pushed | commit plan prepared | **WAITING FOR APPROVAL** |
| D-1 | Deploy | Production deployment | all gates listed in [FINAL_DEPLOYMENT_REPORT](#src-docs-final-project-release-final-deployment-report) | **WAITING FOR APPROVAL / gates unmet** |

Nothing in this table was closed without evidence; see [FINAL_TEST_REPORT](#src-docs-final-project-release-final-test-report), [FINAL_SECURITY_AUDIT](#src-docs-final-project-release-final-security-audit) and the `evidence/` folder.

<a id="src-docs-final-project-release-commit-plan"></a>

### B.6 — Phase 5 commit plan

*Preserved source: former `docs/FINAL_PROJECT_RELEASE/COMMIT_PLAN.md`.*

> **Snapshot note.** Written during the Phase 5 working session, *before* the owner committed and pushed `e18aa81` and before the final audit. Statements such as "not committed", "not deployed", test counts or the two failing frontend tests are **superseded by sections 8, 16, 23 and 26**.

#### Commit Plan (Part 10) — nothing has been committed or pushed

State: branch `main`, `HEAD 72b8fd0` (= `origin/main`), remote `origin` (SSH). Working tree: 54 modified, 3 deleted, 50 untracked entries (≈ 270 files, most are docs / screenshots / tests). No `git reset --hard`, no destructive checkout, no force-push were used.

##### 1. Review results

* **Secret scan** over every changed / untracked file (JWT-shaped strings, key prefixes, DB URLs with passwords, private keys, access-token assignments): **no real secret found**. The only hit is the fictitious `mysql://user:pw@host:3306/db` used to test that error text never leaks.
* **E-mail scan**: only `example.*`, `a@b.co`, `owner@example.invalid` placeholders.
* **Sensitive files**: `.env`, `server/.env`, `uploads/` remain git-ignored; no DB dump is tracked (0-byte `backup.sql` deleted; dump patterns now ignored). `dist/` and `server/dist/` are ignored.
* **Screenshots / evidence**: reviewed names and content types — login screens without credentials, fictional survey data. Production owner tab content was never captured.
* **Generated files**: `*.html` visual guides are generated from the Markdown (intentionally kept, ~25–60 KB each). No `node_modules`, build output or logs are untracked.
* **No user changes lost**: all earlier-phase work is preserved; Phase 5 deletions are limited to `server/debug_token.js`, `backup.sql`, `.gitignore copia` (inspected first, recoverable from history).

##### 2. Proposed commits (one PR, in this order)

| # | Message | Paths |
|---|---|---|
| 1 | `chore(repo): remove stray files, ignore DB dumps, lint scope` | `.gitignore`, deleted `backup.sql`, `.gitignore copia`, `server/debug_token.js`, `eslint.config.js` |
| 2 | `feat(survey-flow): shared flow engine, NPS, randomization, date/time pickers (client library)` | `src/types/**`, `src/lib/**`, `src/features/survey-response/lib/**`, `src/components/ui/*picker*`, `portal-container.tsx`, `popover/select/calendar/datetime-picker` |
| 3 | `feat(respondent): termination page, NPS renderer, restored flow` | `src/features/survey-response/**` (components, pages), `src/hooks/survey/**`, `src/utils/type-mappers.ts` |
| 4 | `feat(editor): logic editor, NPS and randomization settings, Answers/CSV for terminated + NPS` | `src/features/survey-editor/**`, `src/features/survey-analysis/**`, `src/features/dashboard/**`, `src/features/auth/pages/Login.tsx`, `src/components/**` |
| 5 | `feat(server): server-side validation, termination check, rate limits, auth and CORS hardening` | `server/src/**`, `server/scripts/legacy-compat-audit.ts`, validators, controllers |
| 6 | `test: phases 1-5 automated tests` | `tests/**`, `server/tests/**` |
| 7 | `chore(deploy): frontend security headers` | `vercel.json` |
| 8 | `docs: phase 0-5 reports, tracker, final release package` | `docs/**`, `scripts/demo/**` |

Each commit builds on the previous one; commit 5 may be deployed independently of 2–4 (the API is backward compatible with the old frontend), which is the required deployment order (API first).

##### 3. Before pushing (owner decisions)

1. **Do not push to `main` first.** If Railway / Vercel are connected to `main` with auto-deploy (not visible from the repository) a push deploys immediately and bypasses the monitor → enforce sequence. Push a branch (e.g. `release/phase-5`) and open a PR.
2. **Vercel preview deployments proxy `/api/*` to the PRODUCTION Railway API** (the rewrites in `vercel.json` hard-code it). A preview URL for the PR would therefore read and write production data. Use disposable test surveys only, or turn previews off for this branch, until a staging API exists.
3. Run the quality gates once more on the final tree ([FINAL_TEST_REPORT](#src-docs-final-project-release-final-test-report) §1) — the CI directory (`.github`) does not exist, so there is no automatic check.
4. Squash or keep the 8 commits — owner preference. No force-push is needed or planned.

##### 4. Approval request

> Approve (a) creating the 8 local commits as listed, and (b) pushing them to a **new branch** `release/phase-5` on `origin` (no merge to `main`, no deployment)?

Until approved: no commit, no push.


## Appendix C — Documentation consolidation record

Every project-owned Markdown file that existed before the final audit, where its content now lives, and confirmation that it was removed. Non-Markdown evidence (screenshots, JSON/SQL/Python evidence, HTML visual guides, `LICENSE`) was **kept**.

| Former file (removed) | Preserved in | Location |
|---|---|---|
| `README.md` | §1 | Section 1 |
| `docs/FEATURE_DISCOVERY_PHASE_0/CODEBASE_ARCHITECTURE.md` | §2 | Section 2 |
| `docs/FEATURE_DISCOVERY_PHASE_0/API_AND_DATABASE_FLOW.md` | §2 | Section 2 |
| `docs/FEATURE_DISCOVERY_PHASE_0/PHASE_0_SUMMARY.md` | §3 | Section 3 |
| `docs/FEATURE_DISCOVERY_PHASE_0/PHASE_0_MASTER_DISCOVERY.md` | §3 | Section 3 |
| `docs/FEATURE_DISCOVERY_PHASE_0/BROWSER_EXPLORATION_REPORT.md` | §3 | Section 3 |
| `docs/FEATURE_DISCOVERY_PHASE_0/LOCAL_VS_PRODUCTION_AUDIT.md` | §3 | Section 3 |
| `docs/FEATURE_DEMO_SURVEY_PHASE_1/PHASE_1_SUMMARY.md` | §4 | Section 4 |
| `docs/DEMO_SURVEY_SPECIFICATION.md` | §4 | Section 4 |
| `docs/DEMO_SURVEY_BUILDER_DIAGNOSTIC_REPORT.md` | §4 | Section 4 |
| `docs/DEMO_SURVEY_FUNCTIONAL_TEST_REPORT.md` | §4 | Section 4 |
| `docs/DEMO_SURVEY_BUILDER_USER_GUIDE.md` | §4 | Section 4 |
| `docs/KEY_OILS_COMPLETE_SURVEY_SPECIFICATION.md` | §4 | Section 4 |
| `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/PHASE_2_SUMMARY.md` | §5 | Section 5 |
| `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/PHASE_2_MASTER_PLAN.md` | §5 | Section 5 |
| `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/ADVANCED_LOGIC_SPECIFICATION.md` | §5 | Section 5 |
| `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/TERMINATION_AND_BRANCHING_SPECIFICATION.md` | §5 | Section 5 |
| `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/RANDOMIZATION_AND_NPS_SPECIFICATION.md` | §5 | Section 5 |
| `docs/FEATURE_ADVANCED_LOGIC_PHASE_2/IMPLEMENTATION_AND_TEST_PLAN.md` | §5 | Section 5 |
| `docs/FEATURE_INTEGRATION_PHASE_3/PHASE_3_SUMMARY.md` | §6 | Section 6 |
| `docs/FEATURE_INTEGRATION_PHASE_3/PHASE_3_MASTER_PLAN.md` | §6 | Section 6 |
| `docs/FEATURE_INTEGRATION_PHASE_3/INTEGRATION_TEST_REPORT.md` | §6 | Section 6 |
| `docs/FEATURE_INTEGRATION_PHASE_3/NPS_AND_RANDOMIZATION_TEST_REPORT.md` | §6 | Section 6 |
| `docs/FEATURE_INTEGRATION_PHASE_3/EXPORT_AND_AUTOMATION_AUDIT.md` | §6 | Section 6 |
| `docs/FEATURE_INTEGRATION_PHASE_3/LEGACY_COMPATIBILITY_AUDIT.md` | §6 | Section 6 |
| `docs/FEATURE_RELEASE_READINESS_PHASE_4/PHASE_4_SUMMARY.md` | §7 | Section 7 |
| `docs/FEATURE_RELEASE_READINESS_PHASE_4/PHASE_4_MASTER_PLAN.md` | §7 | Section 7 |
| `docs/FEATURE_RELEASE_READINESS_PHASE_4/PHASE_3_CLOSURE_REPORT.md` | §7 | Section 7 |
| `docs/FEATURE_RELEASE_READINESS_PHASE_4/SERVER_VALIDATION_AND_SECURITY_AUDIT.md` | §7 | Section 7 |
| `docs/FEATURE_RELEASE_READINESS_PHASE_4/PRODUCTION_COMPATIBILITY_AUDIT.md` | §7 | Section 7 |
| `docs/FEATURE_RELEASE_READINESS_PHASE_4/STAGING_READINESS_PLAN.md` | §7 | Section 7 |
| `docs/FINAL_PROJECT_RELEASE/RATE_LIMIT_DECISION.md` | §8 | Section 8 |
| `docs/FINAL_PROJECT_RELEASE/FINAL_FEATURE_CATALOG.md` | §9 | Section 9 |
| `docs/FEATURE_DISCOVERY_PHASE_0/SURVEY_BUILDER_FEATURE_INVENTORY.md` | §9 | Section 9 |
| `docs/FINAL_FEATURE_TEST_MATRIX.md` | §9 | Section 9 |
| `docs/MYSQL_MIGRATION.md` | §11 | Section 11 |
| `docs/PRODUCTION_SCHEMA_INIT_PLAN.md` | §11 | Section 11 |
| `docs/FINAL_DATABASE_VERIFICATION.md` | §11 | Section 11 |
| `docs/FINAL_PROJECT_RELEASE/FINAL_PRODUCTION_COMPATIBILITY_REPORT.md` | §11 | Section 11 |
| `docs/API.md` | §12 | Section 12 |
| `docs/FINAL_PROJECT_RELEASE/FINAL_SECURITY_AUDIT.md` | §14 | Section 14 |
| `docs/FINAL_SECURITY_AUDIT.md` | §14 | Section 14 |
| `docs/SECURITY_REMEDIATION_REPORT.md` | §14 | Section 14 |
| `docs/FINAL_PROJECT_RELEASE/FINAL_KNOWN_LIMITATIONS.md` | §15 | Section 15 |
| `docs/REMAINING_EXTERNAL_DEPENDENCIES.md` | §15 | Section 15 |
| `docs/FINAL_PROJECT_RELEASE/FINAL_TEST_REPORT.md` | §16 | Section 16 |
| `docs/TESTING_REPORT.md` | §16 | Section 16 |
| `docs/FEATURE_RELEASE_READINESS_PHASE_4/FULL_REGRESSION_TEST_REPORT.md` | §16 | Section 16 |
| `docs/END_TO_END_AUDIT_REPORT.md` | §17 | Section 17 |
| `docs/FINAL_PRODUCTION_AUDIT_REPORT.md` | §17 | Section 17 |
| `docs/FINAL_PROJECT_RELEASE/FINAL_ENVIRONMENT_CONFIGURATION_GUIDE.md` | §20 | Section 20 |
| `docs/LOCAL_SETUP.md` | §21 | Section 21 |
| `server/README.md` | §21 | Section 21 |
| `server/tests/README.md` | §21 | Section 21 |
| `scripts/mysql/README.md` | §21 | Section 21 |
| `server/prisma/migrations_postgres_archive/README.md` | §21 | Section 21 |
| `docs/FINAL_PROJECT_RELEASE/FINAL_DEPLOYMENT_REPORT.md` | §22 | Section 22 |
| `docs/DEPLOYMENT.md` | §22 | Section 22 |
| `docs/PRODUCTION_DEPLOYMENT_STATUS.md` | §22 | Section 22 |
| `docs/FINAL_DEPLOYMENT_READINESS.md` | §22 | Section 22 |
| `docs/FINAL_PROJECT_RELEASE/FINAL_ROLLBACK_AND_RECOVERY_GUIDE.md` | §24 | Section 24 |
| `docs/FEATURE_RELEASE_READINESS_PHASE_4/DEPLOYMENT_AND_ROLLBACK_PLAN.md` | §24 | Section 24 |
| `docs/PHASE2_BUG_FIX_REPORT.md` | A | App. A |
| `docs/PHASE4_REPORT.md` | A | App. A |
| `docs/PHASE5A_REPORT.md` | A | App. A |
| `docs/FINAL_PROJECT_COMPLETION_REPORT.md` | A | App. A |
| `docs/PROJECT_PHASE_TRACKER.md` | B | App. B |
| `docs/FINAL_PROJECT_RELEASE/PHASE_0_TO_5_COMPLETE_HISTORY.md` | B | App. B |
| `docs/FINAL_PROJECT_RELEASE/FINAL_MASTER_PROJECT_REPORT.md` | B | App. B |
| `docs/FINAL_PROJECT_RELEASE/FINAL_PROJECT_HANDOVER.md` | B | App. B |
| `docs/FINAL_PROJECT_RELEASE/PENDING_ITEMS_CONSOLIDATED.md` | B | App. B |
| `docs/FINAL_PROJECT_RELEASE/COMMIT_PLAN.md` | B | App. B |

**Total consolidated: 72 files.** After cleanup the repository contains exactly one project-owned Markdown file: `FINAL_SURVEY.md`. Third-party Markdown (inside `node_modules/`, `.git/`, generated `dist/`) was not touched.
