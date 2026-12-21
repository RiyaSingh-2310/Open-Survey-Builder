# Phase 0 Summary

Discovery only. No application source was modified, no survey was created/published/deleted, no response was submitted, nothing was deployed. Evidence tags: **[V]** verified · **[A]** assumption.

## 1. Are we working on the same existing codebase?
**Yes.** The project is `/Users/riya_singh/Desktop/Rgot/Open-Survey-Builder` (git `main`, HEAD `72b8fd0`, identical to `origin/main` on GitHub). `localhost:8080` (Vite) and `localhost:3011` (API) are run from this directory. The production frontend is a byte-identical build of the same HEAD commit (hashed asset names and SHA-256 of the Editor and PublicSurvey chunks match). [V]

## 2. Is `localhost:8080` running correctly?
**Yes**, with a caveat. The frontend loads, the API health check returns ok, login/dashboard/editor/public pages work against the local MySQL database. [V] The dev server runs **HEAD plus 9 uncommitted modified files** (validation, numeric logic operators, hidden-block hiding, hidden-field capture, jump-to-invalid-page), so it is *not* identical to production. Also note that the local API only works when started with `127.0.0.1` in `DATABASE_URL` (the `localhost` form triggers a Prisma pool error). [V from previous task]

## 3. Is production running the expected app?
**The frontend: yes** — it is exactly commit `72b8fd0`. [V] **The backend: probably** — `/health`, `/api/system/capabilities` and nine other unauthenticated probes return the same results as the local API, and the Vercel→Railway proxy works. The deployed backend commit and database schema could not be verified. [A] Production's authenticated UI was **not inspected** (no credentials supplied).

## 4. Are local and production connected to the expected APIs?
- Local browser → `http://localhost:8080/api` → Vite proxy → `127.0.0.1:3011` → local MySQL `open_survey`. [V]
- Production browser → `https://open-survey-builder.vercel.app/api` (production builds always use same-origin `/api`) → Vercel rewrite → `https://api-production-ea2740da.up.railway.app/api` → Railway database. [V for the proxy; A for the database]
- They use different databases, so surveys and accounts created locally never appear in production.

## 5. Why might previous changes not have appeared?
1. **They are uncommitted.** All fixes from the previous task (validation, hidden fields, logic operators…) exist only in the working tree. Production runs HEAD, so it has none of them, and nothing has been deployed. [V]
2. **Earlier fixes were committed** (serial numbers, bulk insert, AND/OR logic, progress bar) and are in production's build — but only matter for surveys that contain such blocks. [V]
3. **No survey existed in the target environment**, or the survey wasn't saved: the editor has autosave **off**, so edits appear only after pressing **Save**; "New survey" creates a record immediately but its contents stay local until saved. [V]
4. **Different data**: local and production databases are separate. [V]
5. **Expired session / API down locally**: the production tab had no valid session, and the local API previously failed to connect until the DB host was set to `127.0.0.1`. [V]
6. **No in-editor preview**: changes to a draft are visible to respondents only after publishing and opening `/p/:code`. [V]

## 6. Which controls actually exist?
36 insertable blocks: short/long text, number, email, phone, link, multiple choice, dropdown, checkboxes, multi-select, date, time, rating, linear scale, ranking, matrix, file upload, signature, hidden field, calculated field, payment, reCAPTCHA, title, H1–H3, text, label, divider, page break, image, video, audio, embed, welcome, thank-you. Not present: NPS, picture-choice authoring, randomization, termination. (Table: `SURVEY_BUILDER_FEATURE_INVENTORY.md`.)

## 7. Which are fully functional?
Verified in a browser (locally; production unverified but running the same frontend code): short/long text, single choice, checkboxes, dropdown, multi-select, number, linear scale, rating, matrix, ranking, file upload (attach), welcome/thank-you, text blocks, H1, page breaks, Required, show/hide logic with AND/OR, progress bar, Next/Previous, publishing, response submission, Answers summary/submissions, appearance settings, email-and-password login with admin approval. (26 PASS rows in the inventory.)

## 8. Which are missing or partial?
- **UI only (configurable but never executed):** hidden-field and calculated-field blocks/cards, jump/skip logic, require-answer / calculate / disable-completion actions, automation rules, auto-jump toggle.
- **Partial:** email/phone/URL (no format validation at HEAD), image-selection (no authoring UI for option images), image/video blocks (editor upload makes temporary `blob:` URLs — source-level finding), audio block (editor writes `embedUrl`, renderer reads `mediaUrl` — source-level finding), embed, headings H2/H3, local draft toggle, version history, share/embed.
- **Not implemented:** NPS block, randomization, termination logic, in-editor preview, autosave (disabled), payment, reCAPTCHA, Google sign-in.
- **Not verified:** date, time, signature, label, divider, CSV export, response deletion, access controls (password/close/max/duplicate), notifications, recordings, teams, custom domains, 2FA, password reset, admin panel, partial submissions.

## 9. How does survey creation work internally?
New survey → `POST /api/surveys` → row in `Survey` (questions = empty JSON array, immediately persisted). The editor keeps the whole survey in React state (`useSurveyState`) and sends the **entire document** with `PUT /api/surveys/:id` when **Save** is pressed (revision snapshot written). Questions are items in one `questions` JSON column — there are no per-question endpoints or tables. Publishing toggles `isPublished` and creates a random `publicCode`. Respondents open `/p/:code`, a draft `SurveyResponse` + session is created, they answer client-side (visibility from `question-visibility.ts`), and `POST /api/surveys/respond` stores `answers` JSON. Details: `CODEBASE_ARCHITECTURE.md`, `API_AND_DATABASE_FLOW.md`.

## 10. Current limitations
- Server-side validation of answers and question definitions is absent; required/format rules are browser-only.
- Only show/hide logic is executed; no branching to pages, no termination, no calculations.
- Manual save only; losing a tab loses unsaved edits.
- No preview, no randomization, no NPS.
- Respondent file uploads are base64 inside the response JSON (2 MB/file, 6 MB total, 10 MB request limit).
- In-memory rate limiting; production backend version and environment unverifiable from the repo.
- Two frontend tests were failing in the last full run (`question-inline-editor`, `responses-layout`) — not re-run in Phase 0. Working tree is not committed.
- Phase 0 could not log in to production: authenticated production behaviour is unverified.

## 11. Recommendation for PHASE 1
Do **not** build the Complete Demo Survey yet. Suggested Phase 1 = **"Stabilise the builder, close the gap between local and production"**, in this order, each item needing your approval before work starts:
1. **Decide on the 9-file working-tree diff**: review, fix the 2 failing tests, commit, and (only with your explicit approval) deploy so production matches local.
2. **Confirm production behaviour read-only**: supply credentials through a secure channel (or log in yourself in the browser tab) so the regular account can be walked through production, and confirm the Railway commit.
3. **Fix the authoring defects found by source review** after confirming them in a browser: image/video `blob:` URLs (needs a real upload endpoint), audio `embedUrl` vs `mediaUrl`, option image authoring.
4. **Make "visible" features honest**: either implement or hide jump logic, automation rules, hidden/calculated fields, `autoJumpSingleQuestionPages`, `saveLocalDraft`.
5. **Add safety nets**: enable autosave or an unsaved-changes warning, an in-editor Preview that does not create responses, and server-side answer validation.
6. Only then (Phase 2) build the demo survey using controls that are verified PASS, plus any newly fixed ones.

Phase 1 has **not** been started.
