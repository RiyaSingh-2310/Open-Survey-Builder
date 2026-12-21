# Commit Plan (Part 10) — nothing has been committed or pushed

State: branch `main`, `HEAD 72b8fd0` (= `origin/main`), remote `origin` (SSH). Working tree: 54 modified, 3 deleted, 50 untracked entries (≈ 270 files, most are docs / screenshots / tests). No `git reset --hard`, no destructive checkout, no force-push were used.

## 1. Review results

* **Secret scan** over every changed / untracked file (JWT-shaped strings, key prefixes, DB URLs with passwords, private keys, access-token assignments): **no real secret found**. The only hit is the fictitious `mysql://user:pw@host:3306/db` used to test that error text never leaks.
* **E-mail scan**: only `example.*`, `a@b.co`, `owner@example.invalid` placeholders.
* **Sensitive files**: `.env`, `server/.env`, `uploads/` remain git-ignored; no DB dump is tracked (0-byte `backup.sql` deleted; dump patterns now ignored). `dist/` and `server/dist/` are ignored.
* **Screenshots / evidence**: reviewed names and content types — login screens without credentials, fictional survey data. Production owner tab content was never captured.
* **Generated files**: `*.html` visual guides are generated from the Markdown (intentionally kept, ~25–60 KB each). No `node_modules`, build output or logs are untracked.
* **No user changes lost**: all earlier-phase work is preserved; Phase 5 deletions are limited to `server/debug_token.js`, `backup.sql`, `.gitignore copia` (inspected first, recoverable from history).

## 2. Proposed commits (one PR, in this order)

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

## 3. Before pushing (owner decisions)

1. **Do not push to `main` first.** If Railway / Vercel are connected to `main` with auto-deploy (not visible from the repository) a push deploys immediately and bypasses the monitor → enforce sequence. Push a branch (e.g. `release/phase-5`) and open a PR.
2. **Vercel preview deployments proxy `/api/*` to the PRODUCTION Railway API** (the rewrites in `vercel.json` hard-code it). A preview URL for the PR would therefore read and write production data. Use disposable test surveys only, or turn previews off for this branch, until a staging API exists.
3. Run the quality gates once more on the final tree (`FINAL_TEST_REPORT.md` §1) — the CI directory (`.github`) does not exist, so there is no automatic check.
4. Squash or keep the 8 commits — owner preference. No force-push is needed or planned.

## 4. Approval request

> Approve (a) creating the 8 local commits as listed, and (b) pushing them to a **new branch** `release/phase-5` on `origin` (no merge to `main`, no deployment)?

Until approved: no commit, no push.
