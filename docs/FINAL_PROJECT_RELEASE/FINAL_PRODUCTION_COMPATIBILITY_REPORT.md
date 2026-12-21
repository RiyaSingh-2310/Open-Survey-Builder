# Production Data Compatibility (Mandatory Gate)

## Gate status: **BLOCKED**

No production snapshot and no approved read-only database connection exists in this environment, and production must not be written to or load-tested. Nothing below claims production compatibility from local data.
Local results are shown only to prove that the audit tooling works.

## 1. What must be verified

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

## 2. Tools prepared (read-only, no PII)

1. **`server/scripts/legacy-compat-audit.ts`** — run by the owner against a restored production **snapshot or a SELECT-only database user**:
   ```bash
   cd server
   DATABASE_URL='<read-only snapshot URL>' npx tsx scripts/legacy-compat-audit.ts > audit.json
   ```
   It issues only reads (`findMany`), prints aggregate JSON (counts + survey ids, no titles, answers, emails or connection data), and exits `2` when it finds a blocker (conditionless terminate rule, survey that terminates with no answers, non-array questions / answers). It replays every historical `submitted` response through `walkSurvey` and `checkFinalSubmission`.
2. **`evidence/production_readonly_queries.sql`** — four plain SQL statements (status counts, rule-type counts, legacy conditional logic, non-array answers). Syntax verified on the local MySQL 8 (`evidence/readonly_queries_LOCAL_output.txt`).

Return `audit.json` (it contains no personal data) and the query output; the gate is then re-assessed.

## 3. Local run (tool validation only — NOT production evidence)

`evidence/legacy_compat_audit_LOCAL_output.json` (15 surveys, 114 responses at the time):

* 3 surveys with terminate rules — **all** have conditions; no survey terminates on empty answers.
* 1 local test survey has a jump rule without conditions (flagged by the tool, as intended).
* 4 responses have non-array `answers` (legacy object-form and one deliberately malformed test body); 19 historical submitted responses (16 in one local test survey) would be rejected by enforce mode — all are local test artefacts.
* The tool exits `2` on this data (the non-array finding), which demonstrates that the blocker detection works.

Consequence worth deciding before `enforce` in production: **enforce rejects an `answers` value that is not a list** of `{questionId, value}`. Pre-Phase-4 the API stored anything. The first-party client always sends a list; the monitor period is the evidence that no other consumer exists (`[answer-validation:monitor]` lines with `code: INVALID_ANSWERS`).

## 4. Backward-compatibility reasoning that is evidence-based

* No schema migration in Phases 1–5 (`server/prisma/migrations` unchanged).
* Old frontend → new API: only **final** submissions are stricter; the old browser validated required questions itself and sent all answers it had (hidden / skipped answers are now dropped server-side, not rejected).
* New frontend → old API: a terminated respondent would be stored as `submitted` → **deploy the API first**.
* Existing responses are read-only data for the new code; no read path was changed to require new fields.

## 5. Verdict

Production compatibility: **BLOCKED (unknown)** until the owner supplies the audit output. This blocks `READY FOR PRODUCTION`.
