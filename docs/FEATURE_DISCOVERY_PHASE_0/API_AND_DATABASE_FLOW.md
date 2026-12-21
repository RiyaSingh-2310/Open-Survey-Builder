# API and Database Flow

Evidence tags: **[V-code]** read in source · **[V-cmd]** verified by command · **[V-browser]** observed in the app. Base path for all endpoints: `/api` (route table in `server/src/app.ts`).

## 1. How a request travels

```
React component ─► hook (src/hooks/**) ─► apiFetch (src/lib/api.ts, adds Bearer token)
   ─► /api/…  ─►  [local] Vite proxy → 127.0.0.1:3011      [prod] Vercel rewrite → Railway
   ─► Express route (server/src/app.ts) ─► middleware (auth / rate-limit / multer)
   ─► controller (server/src/controllers/*.ts) ─► Prisma client (server/src/prisma.ts) ─► MySQL
```
There is **no service layer**: controllers contain the business logic and call Prisma directly. [V-code] (`ls server/src` has no `services/`). The only "service" files are on the frontend (`src/services/teamService.ts`, `src/services/team/`).

## 2. Endpoint inventory

Auth column: `—` public, `auth` JWT required, `opt` optional JWT. "Rate" = limiter in `app.ts`.

### Authentication & account (`controllers/auth.ts`)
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

### Admin
| GET | `/auth/admin/pending` | auth + `role==='admin'` | list pending users |
|---|---|---|---|
| PUT | `/auth/admin/profiles/:id` | auth + admin | approve/reject |

### Survey CRUD & publishing (`controllers/survey.ts`)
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

### Public / respondent
| Method | Path | Auth | Rate | Notes |
|---|---|---|---|---|
| GET | `/surveys/public/:publicCode` | — | – | 404 unless published; sanitised payload (`getSurveyByPublicCode` 363) |
| POST | `/surveys/public/:publicCode/access` | — | public-write | password unlock |
| POST | `/surveys/public/:publicCode/insights` | — | public-write | view/start/page/submit events |
| POST | `/surveys/:surveyId/response-session` | opt | public-write | creates draft response + session token (`startResponseSession` 619) |
| GET | `/surveys/respond/session/:responseId` | opt | – | resume session |
| POST | `/surveys/respond` | opt | public-write | final/partial submit (`submitResponse` 728) |
| GET | `/custom-domains/resolve` | — | – | branded domain → route |

### Responses
| GET | `/surveys/:surveyId/responses` | auth | `getSurveyResponses` (914) |
|---|---|---|---|
| DELETE | `/surveys/:surveyId/responses` | auth | `deleteResponses` (947) — soft delete with `ResponseDeletion` backup |
| GET | `/surveys/:surveyId/recordings` | auth | list recordings |
| POST | `/surveys/recordings/upload` | opt, public-write | multer, `uploadRecording` (1196) |
| GET/DELETE | `/surveys/recordings/:id[/file]` | auth | |

### Uploads
| POST | `/upload` | auth, 10/5 min | avatar (jpeg/png/webp/gif) |
|---|---|---|---|
| POST | `/upload/branding` | auth, 10/5 min | logo/cover (adds svg) |
| (static) | `/uploads/avatars/*`, `/uploads/branding/*` | — | served by Express |

### Teams, domains, system
`/teams` CRUD + members + invitations (`team.ts`), `/invitations`, `/custom-domains` + routes (`custom-domains.ts`), `GET /health`, `GET /api/health`, `GET /api/system/capabilities` (feature flags: googleAuth, passwordReset, twoFactor, accountExport, accountDeletion, payment, recaptcha).

## 3. UI → API → DB maps for the Survey Builder workflow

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

## 4. Database schema (verified read-only on the local database)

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

## 5. Data-shape notes

- `Survey.questions` item (example fields): `id, type, blockType, inputType, text, description, isRequired, options[{id,text,media?}], logic{enabled,match,conditions[],actions[]}, minLength/maxLength/minValue/maxValue (working tree only), matrixColumns, scale…, embedUrl, mediaUrl, fieldKey…`. The server does not interpret these fields. [V-code]
- Answer value shapes: string, string[], `{kind:'ranking',orderedOptionIds}`, `{kind:'matrix',selections}`, `{kind:'fileUpload',files[{name,type,size,dataUrl}]}`, signature/payment/verification objects. [V-code] `src/types/survey.ts`
- Hidden-field values (working tree) are stored in `SurveyResponse.metadata.hiddenFields`. In HEAD nothing writes them.

## 6. Security-relevant observations (read-only review)

- Unauthenticated calls to protected routes return 401 `{"message":"No token provided"}` on both production and local. [V-cmd]
- `public-write` limiter is in-memory and per IP; with several app instances it would not be shared. [A]
- Server-side answer validation is absent; required/format rules exist only in the browser. [V-code]
- Uploaded respondent files are base64 inside JSON (10 MB request cap). [V-code]

## 7. What was **not** inspected
Production database, production environment variables, Railway logs, admin-only UI (no admin session was used), and any endpoint that writes data.
