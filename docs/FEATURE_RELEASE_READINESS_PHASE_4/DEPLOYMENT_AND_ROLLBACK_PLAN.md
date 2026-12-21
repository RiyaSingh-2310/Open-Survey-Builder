# Deployment & Rollback Plan (proposal — nothing executed)

Date: 2026-12-21 · Status: **PLAN ONLY.** No commit, push, deploy or production change was made. Every step needs explicit approval first.

## 1. What would be released

Uncommitted Phase 0–4 working tree on top of `72b8fd0` (93 paths in `git status`). Components:

| Component | Changes |
|---|---|
| Frontend (Vercel) | demo-survey support, date/time pickers, per-page validation, branching/termination/randomization/NPS, Answers/CSV hardening (Phases 1–3) |
| API (Railway) | termination verification, terminated-aware consumers (Phase 2–3); **server answer validation, auth/payload/rate-limit/CORS fixes (Phase 4)** |
| Database | **no migration**, no data change |

## 2. Required order (API first)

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

## 3. Pre-deployment gates (all mandatory)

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

## 4. Production smoke test (after step 3/5)

1. `GET /health`, `/api/health`, `/api/system/capabilities`.
2. Public survey of the Phase 1 demo (`1RgQho2o36k`): loads, no `userId/notifications/automationRules/retention` keys.
3. Create **one fictional test survey** via the UI, publish, submit valid/invalid answers, confirm 201 / 422, delete the test survey only.
4. Verify CORS from the production origin and the respondent token header.
5. Confirm uploads path still serves an existing file.

## 5. Rollback

| Layer | How | Data impact |
|---|---|---|
| Behaviour only (validation too strict) | set `SERVER_ANSWER_VALIDATION=monitor` or `off` and restart the API — seconds, no deploy | none |
| Frontend | Vercel → previous deployment → "Promote to Production" (instant) | none |
| API | Railway → previous deployment → redeploy (previous image) | none: no migration was applied; responses stored by the new API remain readable by the old API (same JSON shape; `terminated` is a free-text status — how the old Answers UI displays such rows was not tested) |
| Database | not expected to be needed; restore the step-1 snapshot only for data corruption (would lose responses collected after the snapshot — avoid) | |

Note: because the schema is unchanged, rollback never requires a migration down-step.

## 6. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Server mirror rejects a legitimate respondent | `monitor` period, parity fuzz test, one-switch rollback |
| Public rate limit blocks groups on one IP (F-08) | decide before launch; verify real client IP on staging |
| Old API + new frontend window | deploy API first, frontend second, keep the gap short |
| `terminated` rows seen by old production code | only created by the new frontend, which is deployed after the API; how the old Answers UI shows them was not tested (rows stay in the database; no data loss) |
| Operator error pointing staging at production DB | DB isolation checklist in `STAGING_READINESS_PLAN.md` |

## 7. Approvals required before any step

Commit/PR · staging creation · each production deploy · changing `SERVER_ANSWER_VALIDATION` in production · any production data read.
