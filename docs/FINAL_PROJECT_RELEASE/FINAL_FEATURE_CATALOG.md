# Final Feature Catalog

Source of truth: code in the working tree (`src/types/survey.ts`, `src/features/**`, `server/src/**`) and the Phase 0–5 test evidence. "Verified" = executed in a test or browser run (see `FINAL_TEST_REPORT.md`); signed-in editor items are marked BLOCKED.

## 1. Question blocks and controls (36 insertable block types)

| Group | Block types |
|---|---|
| Text input | `shortText`, `longText`, `number` (min / max value), `email`, `phoneNumber`, `link`, `date`, `time` (+ date range via date-time picker) |
| Choice | `multipleChoice`, `dropdown`, `checkboxes`, `multiSelect` — options with media, “Other”, `fixed` position, badge style (off / letters / numbers) |
| Scales | `rating`, `linearScale` (start / end / step, labels), Likert 5 / 7 / 10, **`nps`** (0–10) |
| Structured | `ranking`, `matrix` |
| Special | `fileUpload`, `signature`, `payment`, `recaptcha` (UI-level), `hiddenField`, `calculatedField` |
| Content blocks | `title`, `heading`, `heading1`–`heading3`, `textBlock`, `label`, `divider`, `pageBreak`, `image`, `video`, `audio`, `embed` |
| Common controls | required / optional, description, placeholder, min / max length, media, visibility, conditional logic, per-question settings popover, inline editor |

## 2. Logic

* **Operators:** `is`, `isNot`, `isAnyOf`, `isNotAnyOf`, `isEmpty`, `isNotEmpty`, `greaterThan`, `greaterThanOrEqual`, `lessThan`, `lessThanOrEqual`.
* **Combination:** top-level `match: all | any` plus nested **groups** each with `all | any` (AND/OR).
* **Actions:** `show_block`, `hide_block`, `jump_to_page`, `jump_to_block`, `terminate_survey` (custom title / message), `disable_completion`.
* **Legacy:** `conditionalLogic {dependsOn, operator: equals | notEquals | isAnswered | isNotAnswered}` still evaluated.
* **Rules are evaluated when the respondent leaves the trigger page** (latest page among the rule's source questions). Jumps go forward only. A rule **without conditions applies to every respondent** (the editor warns).
* **Termination flow:** matching `terminate_survey` rule → respondent sees the screened-out page; the client submits `submissionMode: terminated`; the **server re-evaluates the rule** and refuses a "terminated" claim that no rule supports, and refuses a normal submission that must have terminated. Stored as `status: terminated` with `metadata.termination`. Terminated responses are excluded from completed counts, CSV and summaries; they are counted as “screened out” and appear in Submissions with a badge.
* **Branching:** `jump_to_page` / `jump_to_block` skip pages; answers belonging to skipped pages are dropped (client and server).

## 3. Randomization

Seeded shuffle (xmur3 + mulberry32); the seed is the response id (stored in `metadata.randomization.seed`), so the order is **stable across refresh / Previous / restore and different between respondents**. `randomizeOptions` shuffles options; `randomizationGroup` shuffles questions that share a group **within a page**; options with `fixed` and content blocks keep their position.

## 4. NPS

Score 0–10 (stored as the number). Categories: **detractor 0–6, passive 7–8, promoter 9–10**. Optional follow-up prompt per category (defaults: promoter “What did we do well?”, passive “What could we do better?”, detractor “What went wrong, and how can we improve?”), each can be required; the follow-up is stored under `<questionId>::followup`. **NPS = % promoters − % detractors** (range −100…+100), computed from completed responses only; `metadata.nps` stores `{score, category}` per question. CSV adds Promoters / Passives / Detractors / NPS summary rows.

## 5. Editor workflow (verified except signed-in parts)

Create → add / edit blocks (inline editor, settings popover, block inserter) → logic card per question → welcome / thank-you pages, appearance, branding, share metadata, delivery modes, retention, notifications → autosave / manual save with revisions (list / restore) → publish → share link `/p/<publicCode>`. Warnings: jump / terminate rule without conditions.

## 6. Respondent workflow (verified)

Welcome → Start (creates a response session, signed 2-hour token) → pages with progress → required / format validation → conditional visibility → branching / termination → draft restore on refresh and after browser Back / Forward → Submit (duplicate and tampered submissions rejected) → thank-you / redirect. Mobile 390 px: no horizontal overflow.

## 7. Answers and analytics

Summary (counters, completion, screened-out, last received, per-question charts, NPS card), Submissions (table, status badges, filters, sorting, pagination, response details, bulk delete), CSV export (completed only; quotes escaped; formula-injection guard), insights (views, starts, submits, terminate events, question drop-off). Signed-in verification: **BLOCKED**.

## 8. API architecture

REST under `/api` (Express 5): `auth/*` (register, login, 2FA, reset, profile), `surveys/*` (CRUD, public GET by code, `response-session`, `respond`, `public/:code/access|insights`, revisions, responses, insights, recordings), `teams/*`, `invitations/*`, `custom-domains/*`, `upload*`, `system/capabilities`, health: `/health`, `/api/health`, **`/health/ready`**, **`/api/health/ready`**.
Controls: JWT (HS256, 24 h) for users; scoped 2-hour tokens for response sessions and password-protected forms; rate limits (see `RATE_LIMIT_DECISION.md`); zod / manual validation; server answer validator.

## 9. Database behaviour

MySQL 8 via Prisma (MariaDB adapter). `Survey.questions` is JSON (the full block definition, including `logic`); `SurveyResponse.answers` JSON list of `{questionId, value}`; `status` ∈ draft / partial / submitted / terminated (free string); `metadata` JSON (randomization seed, NPS, termination); `SurveyInsightEvent.eventType` free string (`form_view`, `form_start`, `question_reached`, `form_submit`, `form_terminate`). Two migrations (`mysql_init`, `user_two_factor`); **none added** in Phases 1–5. The container runs `prisma migrate deploy` on start.

## 10. Security controls

See `FINAL_SECURITY_AUDIT.md`: session-token separation, ownership checks, public payload minimisation, server validation, CORS allow-list, rate limits, security headers, upload controls, generic errors, no secrets in logs.

## 11. Deployment architecture

See `FINAL_DEPLOYMENT_REPORT.md` §1.
