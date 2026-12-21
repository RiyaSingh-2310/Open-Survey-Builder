# Production Compatibility Audit

Date: 2026-12-21 · Status: **BLOCKED for production data** (no safe read-only access). Local data is **not** used to infer production data.

## 1. Can production surveys be inspected read-only?

| Route | Possible? | Why |
|---|---|---|
| Authenticated app / API | No | No credentials supplied; the only production browser tab is the owner's own session — it was deliberately not used (rules 6, 9, 10: no session reuse, no production writes, no exposure) |
| Direct production database | No | No `DATABASE_URL`/network access; Phase 0 and the rules forbid touching it. The repo's `backup.sql` is 0 bytes and unusable |
| Unauthenticated public API (`GET /api/surveys/public/:code`) | Only for *published* surveys whose public code is known | The only production code on record is the Phase 1 demo (`1RgQho2o36k`), created by us; it cannot tell us about the owner's real surveys. It was not queried again in Phase 4 |
| Railway / Vercel dashboards | No access | |

Every compatibility question below is therefore **BLOCKED**, not "assumed fine".

## 2. What cannot be confirmed (BLOCKED)

| Item | Why it matters | Status |
|---|---|---|
| Which surveys use `jump_to_page` and with what page numbers | Phase 3 interprets page numbers as 1-based forward jumps | BLOCKED |
| Surveys with terminate rules | Production code (HEAD) has no termination at all; none should exist | BLOCKED (expected: none) |
| Old JSON shapes (`conditionalLogic`, missing `options`, `logic.enabled` absent) | Phase 3 + the new validator tolerate them (tests), but production samples are unseen | BLOCKED |
| Status values in `SurveyResponse.status` | Code understands `draft`, `partial`, `submitted`, `terminated`; anything else would be listed "other" | BLOCKED |
| Required questions that are required but unreachable / hidden | **New with Phase 4:** the server now enforces required on the *walked path*; a survey whose required question can never be shown would block every submission only if the browser also blocks it (the browser already does) | BLOCKED |
| Deployed Railway commit and env | unknown | BLOCKED |
| Production DB schema equals the 2 repo migrations | `prisma migrate deploy` runs at container start; unverified | BLOCKED |

## 3. Compatibility reasoning that **is** evidence-based

| Statement | Basis |
|---|---|
| Phase 2–4 add **no** schema migration; `SurveyResponse.status` and `SurveyInsightEvent.eventType` are free strings | `server/prisma/schema.prisma` + `server/prisma/migrations/` unchanged (`git status`) |
| An old production frontend (HEAD build) can talk to the new API | The API contract only gets stricter on **final** submissions; the old browser also validated required questions on submit and sent every answer it had. Differences (old browser sends answers for hidden/skipped questions) are *cleaned*, not rejected. Risk that remains: an old browser submitting something the new walk considers a required-and-visible question that the old browser did not enforce (e.g. a question the old build treated as unsupported). Hence the rollout flag |
| The new frontend works with the old API | Termination submission (`submissionMode: 'terminated'`) is rejected by an API without Phase 2 code → the **API must be deployed before the frontend** |
| Responses stored before Phase 4 stay readable | No read-path or data change |

## 4. Safe way to close this audit (needs the owner)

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

## 5. Verdict

Production compatibility: **BLOCKED / UNKNOWN**. This alone prevents a "READY FOR PRODUCTION" decision.
