# Advanced Logic Specification

## 1. Rule model
A rule lives on one question (the *carrier*): `Question.logic`. Existing shape is kept; Phase 2 adds fields (all optional, backward compatible).

```ts
interface QuestionLogic {
  enabled?: boolean;                 // false → ignored
  match?: 'all' | 'any';             // how conditions + groups combine (AND / OR)
  conditions: LogicCondition[];      // flat conditions
  groups?: LogicConditionGroup[];    // NEW: nested groups, each with its own AND / OR
  actions: LogicAction[];
}
interface LogicConditionGroup { id: string; match: 'all' | 'any'; conditions: LogicCondition[] }
interface LogicCondition { id; questionId; operator; values: string[] }
```
Evaluation: `result = combine(match, [...conditions, ...groups.map(g => combine(g.match, g.conditions))])`.
Example: `A = 1 AND (B = 2 OR C = 3)` → `match: 'all'`, `conditions: [A=1]`, `groups: [{match:'any', conditions:[B=2, C=3]}]`.

Compatibility: surveys that only use `conditions` + `match` (and the legacy `conditionOperator`) behave exactly as before.

## 2. Condition operators
| Editor label | `operator` | Semantics (answer = value of the source question) | Value input |
|---|---|---|---|
| Is | `is` | single value: equals; multi-answer (checkboxes): the selected set **contains** the value | one option / typed number |
| Is not | `isNot` | negation of Is (true when unanswered) | one option |
| Is any of | `isAnyOf` | answer equals **any** listed value (multi-answer: at least one selected value is listed) | multi-pick |
| Is none of | `isNotAnyOf` | negation of Is any of (true when unanswered) | multi-pick |
| Is empty | `isEmpty` | not answered (empty string / empty array / empty structure) | – |
| Is not empty | `isNotEmpty` | answered | – |
| Greater than | `greaterThan` | numeric `answer > value`; non-numeric or empty → false | number |
| Greater than or equal | `greaterThanOrEqual` | `>=` | number |
| Less than | `lessThan` | `<` | number |
| Less than or equal | `lessThanOrEqual` | `<=` | number |

Numeric operators are offered for sources whose answers are numbers: **Number** inputs and **NPS** (score 0–10). For other sources the editor hides them (an existing rule that already uses one is kept and still evaluated).

Audit result (before changes): the runtime engine (`expression-runtime.ts`) already implemented all ten operators; the editor mislabelled *is none of* and could not use the current question as a source. Phase 2 fixes labels, adds the operator matrix test, and allows the current question as a condition source (needed for "this answer → skip/terminate").

## 3. Actions
| Action | Stored as | Runtime behaviour | Phase |
|---|---|---|---|
| Show block | `{type:'show_block', targetId}` | target hidden by default, shown when the rule matches | existing |
| Hide block | `{type:'hide_block', targetId}` | target hidden when the rule matches | existing |
| Disable completion | `{type:'disable_completion'}` | final Submit disabled while matched (Phase 1) | Phase 1 |
| **Terminate survey** | `{type:'terminate_survey', title?, message?}` | ends the survey on leaving the page, shows the end screen, response status `terminated` | **new** |
| **Skip to page** | `{type:'jump_to_page', page}` (1-based structural page) | next page becomes `page` (forward only) | existing field, now executed |
| **Skip to question** | `{type:'jump_to_block', targetId}` | next page becomes the page that contains the question (forward only) | **new** |
| Require answer / Calculate | existing | still UI-only (not part of Phase 2) | – |

### Rule activation
- A rule with **no conditions and no groups** is inactive for `show_block` / `hide_block` / `disable_completion` (unchanged Phase 1 behaviour), but **always applies** for `jump_*` and `terminate_survey` (e.g. "after this page, always continue at page 5").
- Conditions with an empty source question are ignored by the editor validator ("choose a question") and evaluate to *not matched* at runtime.

### Evaluation context
- Visibility (show/hide) is evaluated against all current answers, as before.
- Navigation and termination rules are evaluated against **effective answers**: answers of questions that are currently visible. Stale answers of hidden questions never drive branching.
- Rules are visited in survey order; for navigation the first matching rule/action wins; termination takes priority over a jump on the same page.

## 4. Editor ↔ runtime parity
| Concern | Single source of truth |
|---|---|
| Operator semantics | `expression-runtime.ts` (frontend runtime + editor preview text) and `server/src/lib/survey-flow.ts` (termination check); shared fixture matrix in `tests/phase2-flow-parity.test.ts` runs both. |
| Rule → condition tree | `question-visibility.ts#mapLogicConditions` (extended for `groups`) reused by `survey-flow.ts`. |
| Config validation | `validateLogicConfiguration(questions)` in `survey-flow.ts`, used by the editor panel and by tests. |

## 5. Editor configuration validation
`validateLogicConfiguration` returns issues `{ questionId, ruleId, actionId?, severity: 'error' | 'warning', message }`:
| Check | Severity | Message (example) |
|---|---|---|
| Condition without source question | error | "Choose the question this condition checks." |
| Condition needing a value without values | error | "Choose a value for this condition." |
| Source question deleted | error | "This condition refers to a question that no longer exists." |
| Numeric operator on non-numeric source | warning | "Greater/less than only works with numbers." |
| Show/hide/skip target missing or deleted | error | "Choose a target block." |
| `jump_to_page` page < 1, > last page, or not after the page where the rule is evaluated | error | "Choose a page after page N." |
| `jump_to_block` target on the same / earlier page | error | "Choose a question on a later page." |
| Rule can never be reached (all targets same page) | warning | – |
| Circular skip (a chain of forward jumps cannot loop; backward jumps are rejected) | error | "Skip logic can only move forward." |
| Show/hide rule with no conditions | warning | "Without conditions this rule never fires." |
| Terminate with empty custom message | none | default message "Thank you for your time. Based on your answers you are not eligible to continue this survey." |

Errors are shown inline in the logic panel (destructive text, same style as picker validation messages) and block nothing at save time (consistent with the existing editor); the runtime ignores invalid destinations safely.

## 6. Data integrity rules
1. Required validation applies only to questions that are **visible and on a page the respondent traversed**.
2. Answers for hidden questions and for questions on skipped pages are **not** submitted (they stay in the browser draft in case the respondent navigates back).
3. Question ids never change; rules reference ids (not positions) except `jump_to_page`, which references a structural page number (editor validation flags it when pages are inserted/removed).
4. One response row per respondent session: `startResponseSession` creates the row; every later write (`terminated`, `partial`, `submitted`) updates that row (`responseId` + session token). A second final submit is rejected (`Response has already been submitted`).
