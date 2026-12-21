# Codebase Architecture

Evidence legend: **[V-code]** read in source · **[V-cmd]** verified by a command · **[V-browser]** observed in the browser · **[A]** assumption.
All paths are relative to `/Users/riya_singh/Desktop/Rgot/Open-Survey-Builder`.

## 1. Stack and versions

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

## 2. Repository layout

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
├── supabase/                 legacy folder (project migrated to MySQL; see docs/MYSQL_MIGRATION.md)  [A: unused]
└── scripts/demo/             added in the previous task (uncommitted)
```
[V-cmd] `ls`, [V-code].

## 3. Entry points and routing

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

## 4. Authentication and authorization

- **Register/login** `POST /api/auth/register|login`. First registered user becomes `admin` + `approved`; everyone else is `user` + `pending` (`auth.ts:125-126`). Login rejects `pending` (403 "Account pending approval") and `rejected` accounts (`auth.ts:160-165`).
- **Token:** JWT `{userId}` signed with `JWT_SECRET`, expires in 24 h. Stored by the SPA in `localStorage['sb_auth_token']` and sent as `Authorization: Bearer` (`src/lib/api.ts`). Middleware: `server/src/middleware/auth.ts` (`auth`, `optionalAuth`) — only the user id is attached; the role is looked up per handler.
- **2FA (TOTP):** `/api/auth/2fa/*`, 5-minute interim token (`auth.ts:66`).
- **Admin:** `GET /api/auth/admin/pending`, `PUT /api/auth/admin/profiles/:id` check `user.role === 'admin'` inside the handler (`auth.ts:504,531`). Frontend `AdminPanel` behind `ProtectedRoute`.
- **Team roles:** `TeamMember.role` = owner / admin / member, checked in `controllers/team.ts`.
- **Survey ownership:** enforced in controllers (`hasSurveyAccess` in `survey.ts`; tests `server/tests/surveys.ownership.test.ts`).
- **Rate limits (in-memory, per IP):** auth endpoints; `public-write` = 30 req / 5 min covering response-session, respond, insights, unlock (`app.ts:123`); avatar upload 10 / 5 min; invitations 10 / 15 min. [V-code]

## 5. Survey creation architecture

1. **Create:** sidebar "New survey" → `SurveySidebar.handleCreateSurvey` (`src/features/survey-editor/components/SurveySidebar.tsx:87`) → `useMutateSurvey.createSurvey` → `POST /api/surveys` → `createSurvey` (`server/src/controllers/survey.ts:404`) → Prisma `survey.create`. The survey **exists in the database immediately** and the SPA navigates to `/survey/:id`.
2. **Edit:** `Editor.tsx` holds survey state in `hooks/useSurveyState.ts`. Auto-save is **disabled** (`autoSaveEnabled: false`, `useSurveyState.ts:251`); the header **Save** button calls `manualSave` → `PUT /api/surveys/:id` (`updateSurvey`, `survey.ts:485`). Each save writes a `SurveyRevision` snapshot (54 rows exist in the local DB). [V-code][V-cmd]
3. **Publish:** Share popover → "Public Status" switch (`src/components/survey/ShareSurveyButton.tsx`) sets `isPublished`; the server generates `publicCode = randomBytes(8).toString('base64url')` on first publish (`survey.ts:572`).
4. **Respond:** `/p/:code` → `GET /api/surveys/public/:code` (404 unless published) → `POST /api/surveys/:id/response-session` (creates a draft response + session token) → `POST /api/surveys/respond` on submit.

## 6. Question model and block definitions

- Types: `src/types/survey.ts` — `QuestionType` (`text, multipleChoice, checkboxes, likert5/7/10, matrix, ranking, fileUpload, signature, payment, recaptcha, content, hiddenField, calculatedField`) plus a finer `QuestionBlockType` (`shortText … embed`) and `QuestionInputType` (`text, textarea, number, email, tel, url, date, time`).
- Insert palette: `src/features/survey-editor/lib/editor-blocks.ts` (`EDITOR_BLOCKS`, 36 entries incl. welcome/thanks). Payment and reCAPTCHA are flagged unavailable through `/api/system/capabilities`.
- Stored form: the whole `questions` array is one JSON column (`Survey.questions`). The server validates only the top-level survey shape (`z.array(z.unknown())`) — **question contents are not validated server-side**. [V-code] `server/src/validators/survey.ts`
- Editing UI: `QuestionInlineEditor.tsx` (inline), `QuestionSettingsPopover.tsx` (Block options), `QuestionConditionalLogic.tsx`, `BlockInserter.tsx`, `BulkInsertOptionsDialog.tsx`, `SortableQuestionCard.tsx` (drag reorder).
- "Turn into" is restricted to compatible families (text / contact / numeric / date-time / selection). [V-browser]

## 7. Conditional logic

- Data: one `QuestionLogic {enabled, match:'all'|'any', conditions[], actions[]}` per question; legacy single `conditionalLogic` still supported.
- Evaluation: `src/features/survey-response/lib/question-visibility.ts` → `expression-runtime.ts`. Only `show_block` / `hide_block` are executed at runtime. A block that is the target of a `show_block` starts hidden; later rules win.
- Editor UI limits: the logic panel excludes the question that holds the rule from both the WHEN and THEN lists (rules must be stored on a third question). [V-code][V-browser]
- Action types defined: `show_block, hide_block, jump_to_page, calculate, require_answer, disable_completion` — **only show/hide execute for respondents** (see inventory).
- Survey-level `automationRules` (Settings → Automation rules) has a runtime library (`automation-rules.ts`) that **nothing imports** except tests. [V-cmd] `rg evaluateAutomationRules`

## 8. Respondent experience

`PublicSurvey.tsx`: welcome → (optional recording permission) → pages split by `pageBreak` blocks → thank-you or redirect. State: `useSurveyResponseLogic` (answers, draft in `localStorage['survey-response-draft:<code>']`, response session). Validation runs only on **Submit** over visible questions (`getFirstValidationError`, `src/lib/answer-values.ts`). Progress bar top/bottom (`PublicSurveyProgressBar`). Appearance from `survey.appearance`; branding/SEO/share metadata/custom head code exist.

## 9. Response submission and storage

`submitResponse` (`survey.ts:728`) requires the survey to be published, applies access rules (closed, max submissions, password, duplicate protection), then stores `answers` (JSON array of `{questionId,value}`) and `metadata` in `SurveyResponse`. **No answer validation on the server.** Partial submissions and notifications are optional features (`lib/partial-submissions.ts`, `lib/survey-notifications.ts`).

## 10. File upload implementation

| Use | Mechanism | Evidence |
|-----|-----------|----------|
| Respondent "File upload" question | Client reads file into a `dataUrl` stored **inside the answer JSON** (limits shown in UI: 2 MB per file, 6 MB total); API body limit `express.json({limit:'10mb'})` | `src/features/survey-response/components/FileUploadQuestionRenderer.tsx`, `src/types/survey.ts` `UploadedFileValue`, `app.ts:185` |
| Avatar / branding images | `POST /api/upload`, `/api/upload/branding` — multer disk storage, MIME allow-list (jpeg/png/webp/gif; svg for branding), served from `/uploads/avatars|branding` | `server/src/uploads.ts`, `app.ts:187-195,319-325` |
| Screen/audio/video recordings | `POST /api/surveys/recordings/upload` (multer, allow-listed audio/video MIME types) → `QuestionRecording` rows | `app.ts:238-269`, `survey.ts:1196` |
| Image/Video **block** upload in editor | `URL.createObjectURL(file)` — a temporary `blob:` URL, not uploaded to the server | `src/features/survey-editor/hooks/useQuestionMedia.ts:9` |

## 11. Database and ORM

Prisma `server/prisma/schema.prisma` (MySQL provider; adapter `@prisma/adapter-mariadb`, connection in `server/src/prisma.ts`, URL helper `server/src/lib/mysql-url.ts`). 14 models: User, Team, TeamMember, Folder, Survey, SurveyResponse, QuestionRecording, ResponseDeletion, TeamInvitation, SurveyRevision, SurveyInsightEvent, CustomDomain, PasswordResetToken, DomainRoute. Two migrations applied locally. There is **no separate service layer**: controllers call Prisma directly. Details in `API_AND_DATABASE_FLOW.md`.

## 12. Testing

- Frontend: Vitest (`vitest.config.ts`, `environment: node`, Testing Library for components) — 62 test files in `tests/` (editor blocks, logic, rendering, settings, autosave, insights…).
- Server: Vitest + supertest — ~30 files in `server/tests/` (auth security, ownership, public access, password gate, duplicate protection, partial submissions, recordings, revisions, retention…).
- No end-to-end (browser) test suite is configured although `playwright` is a devDependency. [V-code]
- Last known result of `npm test` (previous task, working tree): 166 passed, 2 failed (`question-inline-editor`, `responses-layout`). Not re-run in Phase 0 (no source changes were made).

## 13. Build and deployment configuration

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

## 14. Observations worth carrying into later phases

1. Autosave exists in code but is switched off; edits are lost on reload unless Save is pressed.
2. The `questions` JSON is trusted by the server, so any shape the editor writes (or an API client sends) is stored.
3. Several editor features have no runtime counterpart (details in the inventory): jump/skip logic, `require_answer`, `calculate`, `disable_completion`, automation rules, survey-level hidden/computed fields, `autoJumpSingleQuestionPages`, `saveLocalDraft` toggle.
4. No in-editor respondent preview: `PreviewTab` is imported by `Editor.tsx` but never rendered, and the `?preview=true` URL flag is never read (`getPreviewSurveyPath` is unused). [V-cmd] `rg`
