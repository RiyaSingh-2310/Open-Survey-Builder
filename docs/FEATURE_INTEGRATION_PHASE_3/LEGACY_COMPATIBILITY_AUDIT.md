# Legacy Compatibility Audit (Phase 3)

Question: *do surveys and responses that existed before Phase 2 keep working, and which of them change meaning?*
Method: read-only audit of `HEAD` (`72b8fd0`) versus the working tree, a read-only scan of the local database through the API, and unit tests with legacy fixtures. No stored rule, survey or response was rewritten or deleted.

## 1. Action formats found in the codebase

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

## 2. Behaviour changes for old surveys (potentially breaking)

| # | Case | Old behaviour | New behaviour | Risk | Handling |
|---|---|---|---|---|---|
| L1 | A legacy `jump_to_page` rule that points **forward** and whose conditions match | nothing happened; respondent continued page by page | the respondent is taken to the target page (pages in between are skipped, their answers are not submitted) | **Medium** – the only intentional meaning change; it is what the editor always promised | Documented; editor shows the rule; rule is never rewritten. The local database contained 4 such rules, all in the Phase 2 test survey |
| L2 | `jump_to_page` pointing at the same / an earlier page, or at a deleted question | nothing happened | still nothing happens (ignored at runtime); the editor shows a validation message | none | unit-tested |
| L3 | Jump / terminate rule with **no conditions** | nothing happened (a rule without conditions was inert) | applies to **every** respondent who reaches that page | **Medium** for old surveys that contain an empty rule | the editor now shows a warning (“No conditions: every respondent who reaches this page will skip ahead / will be screened out.”); stored rule untouched |
| L4 | `show_question` / `hide_question` without conditions | inert | inert (unchanged on purpose) | none | unit-tested |
| L5 | Rule with no actions or an unknown action type | inert | inert | none | unit-tested |

No other legacy rule changes meaning.

## 3. Safety properties (all unit-tested)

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

## 4. Local database scan (read-only, structure of logic only)

7 surveys existed at the start of Phase 3: 5 without any logic, 1 Phase 1 demo (8 rules, none of them a jump), 1 Phase 2 test survey (4 `jump_to_page`, all valid and forward). None used the legacy single `conditionalLogic`. Fixtures for the other legacy shapes are therefore covered by unit tests, not by stored data. **Production data was not inspected** (rule 8); production may contain `jump_to_page` rules created in the editor – see “Open items”.

## 5. Open items

* **Production surveys unknown.** Before deploying, an owner-side review of any production survey that has `jump_to_page` rules is recommended (L1) and of rules with an empty condition list (L3). This cannot be checked from the repository.
* **Server does not enforce required fields or strip answers from skipped pages** (it trusts the client for those). Only termination is verified server-side. Documented limitation, no new blocking behaviour was added.

Evidence: `tests/phase3-legacy-compat.test.ts` (35), `tests/phase3-flow-parity.test.ts` (6).
