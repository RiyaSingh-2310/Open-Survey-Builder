# Phase 0 — Master Discovery: Open Survey Builder

Date: 2026-12-21 · Scope: discovery only (no implementation) · Repository: `/Users/riya_singh/Desktop/Rgot/Open-Survey-Builder`

This file is the entry point. Detailed material lives in the sibling documents:

| Document | Contents |
|---|---|
| `PHASE_0_SUMMARY.md` | Answers to the 11 required questions and the Phase 1 recommendation |
| `CODEBASE_ARCHITECTURE.md` | Stack, folders, routing, auth, survey/question model, upload, DB, tests, deploy config |
| `LOCAL_VS_PRODUCTION_AUDIT.md` | Git state, build-parity proof, API configuration, differences |
| `SURVEY_BUILDER_FEATURE_INVENTORY.md` | 66-row feature table with status and evidence level |
| `API_AND_DATABASE_FLOW.md` | Endpoint inventory, UI → API → controller → DB maps, schema |
| `BROWSER_EXPLORATION_REPORT.md` | What was clicked, what was not, screenshots |
| `PHASE_0_VISUAL_GUIDE.html` | Standalone visual version of the above |
| `screenshots/` | 17 PNG files |

## 1. Executive summary

- One codebase: React 18 + Vite SPA (Vercel) and Express 5 + Prisma + MySQL API (Railway). Production's frontend equals commit `72b8fd0` (verified by comparing hashed assets). `localhost:8080` runs the same repo **plus 9 uncommitted modified files**.
- The builder stores a whole survey as one JSON document and saves it only when the user presses **Save**. Respondent logic executes only show/hide rules.
- 26 of the 66 inventoried features were verified as working in a browser (local); 12 are partial, 5 are UI-only, 9 not implemented, 14 not verified.
- Production's authenticated UI and backend internals were **not** inspected (no credentials supplied; no dashboard access).

## 2. Method

1. Identified processes and working directories behind ports 8080 and 3011 (`lsof`, `curl`).
2. Read git state (`status`, `diff --stat`, `log`, `remote`, `ls-remote`).
3. Read source for routing, auth, survey editor, renderer, controllers, Prisma schema, deploy files; searched for callers (`rg`) to tell wired features from dead ones.
4. Built HEAD from `git archive` in a temporary folder and compared hashed assets and SHA-256 of production chunks.
5. Probed ten unauthenticated API endpoints on production and on local and compared.
6. Read-only SQL on the **local** database (`SET SESSION TRANSACTION READ ONLY`, counts and schema only).
7. Browser walkthrough of the local app using the existing local demo survey; production limited to public pages.

## 3. Safety compliance

| Rule | Status |
|---|---|
| Modify application source | **Not done** in Phase 0. (The 9 modified files pre-date Phase 0.) Only the new folder `docs/FEATURE_DISCOVERY_PHASE_0/` was created. |
| Create / publish / delete / overwrite surveys | Not done |
| Submit responses | Not done in Phase 0 |
| Modify users, DB schema, production env vars, infrastructure | Not done |
| Deploy | Not done |
| Replace existing documentation | Not done; existing `docs/*.md` untouched |
| Credentials | None printed, stored or committed. Secrets in `.env` files were never displayed (variable names only). The throw-away local account is not recorded. |
| Production writes | None |

## 4. Top findings

1. **Production ≠ local.** Fixes from the last task (validation, hidden-field handling, numeric logic) are uncommitted, so production does not have them.
2. **Features that look available but are not executed:** hidden/calculated fields, jump/skip logic, `require_answer`, `calculate`, `disable_completion`, automation rules.
3. **Source-level defects that need browser confirmation:** image/video block upload creates `blob:` URLs (`useQuestionMedia.ts:9`); audio block editor writes `embedUrl` while renderer reads `mediaUrl`.
4. **No preview, autosave disabled**, "New survey" writes to the DB immediately.
5. **No server-side answer validation**; question JSON is trusted.
6. **Production backend version unknown**; response parity is the only evidence.
7. Previous test run: 2 frontend test failures (`question-inline-editor`, `responses-layout`).

## 5. Verified facts vs assumptions (global)

| Verified | Assumed / unknown |
|---|---|
| Project path, ports, git HEAD = origin/main, 9-file diff | Railway commit, Railway/Vercel env values |
| Production frontend ≡ HEAD build | Production DB content and migration state |
| Proxy local/prod, API probe parity | Whether Railway auto-deploys on push |
| Local DB schema, counts | Admin UI behaviour (admin account not used) |
| Local browser behaviour of 26 features | Production authenticated behaviour (identical frontend code is expected, backend-dependent behaviour unverified) |

## 6. Blockers

- No credentials for production were available through a secure channel in this phase → authenticated production walkthrough not done. To continue read-only, log in yourself in the browser tab (or provide credentials via a secure channel) and ask for a read-only production pass.
- The admin account was not used because nothing in Phase 0 required administrative access.

## 7. Temporary artefacts

Build and probe files were created under `/tmp` (not in the repo) and removed at the end of the phase.
