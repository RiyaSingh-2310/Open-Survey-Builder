# NPS & Randomization Test Report (Phase 3)

Result labels: **PASS** / **FAIL** / **PARTIALLY SUPPORTED** / **NOT TESTED** / **BLOCKED**. Only things that were actually executed are marked PASS. All respondents are fictional. Everything ran on the local app, the local API and the local MySQL database. The Phase 1 and Phase 2 surveys and their responses were not touched.

## 1. Test surveys (separate from earlier phases)

Both were created through the real REST API by `scripts/demo/build-phase3-test-surveys.mjs` (no mock data).

| Survey | Public code | Purpose |
|---|---|---|
| Phase 3 – NPS Test | `7NfHRbzPYsA` | two NPS questions: **NPS-A** with *required* category follow-ups, **NPS-B** with *optional* ones |
| Phase 3 – Randomization & Flow Test | `0kG4QaGRMVs` | randomized group of 5 questions with fixed items before/inside/after, skip rules, termination, edge cases |

## 2. NPS

### 2.1 Respondent flow (browser, desktop; five respondents, each answering both NPS questions)

| Score | Category shown by the app | NPS-A follow-up (required) | NPS-B follow-up (optional) | Result |
|---|---|---|---|---|
| 0 | detractor | required prompt “A-DETRACTOR…” answered | optional, answered | PASS |
| 6 | detractor | – | optional, left empty, submit allowed | PASS |
| 7 | passive | required prompt “A-PASSIVE: what would make it a 9 or 10?” shown and answered | optional, left empty, submit allowed | PASS |
| 8 | passive | required prompt answered | – | PASS |
| 9 | promoter | required prompt answered | optional, answered | PASS |
| 10 | promoter | required prompt answered | optional, left empty | PASS |

Boundaries 6 → detractor and 7 → passive, 8 → passive and 9 → promoter were exercised with real clicks; the category is stored in the response metadata (below). The required follow-up is shown only after a score is chosen. **Empty required follow-up blocks Next** – executed in the browser with score 7 on NPS-A: the page stays on page 1 and the message “Please fix this page before continuing – NPS-A … — Please tell us why you chose this score.” appears (`06-nps-required-followup-validation-desktop.png`). PASS. For NPS-B (optional) an empty follow-up never blocks (three responses were stored without one).

### 2.2 Database (read-only inspection of the stored rows)

Every response is `status = submitted`; `answers` contains the score under the question id and the follow-up under `<questionId>::followup`; `metadata.nps[questionId] = { score, category }`.

| Response | NPS-A score → category | NPS-B score → category |
|---|---|---|
| 1 | 0 → detractor (+ follow-up) | 7 → passive |
| 2 | 7 → passive (+ follow-up) | 9 → promoter (+ follow-up) |
| 3 | 8 → passive (+ follow-up) | 10 → promoter |
| 4 | 9 → promoter (+ follow-up) | 0 → detractor (+ follow-up) |
| 5 | 10 → promoter (+ follow-up) | 6 → detractor |

One extra row is `draft` (an opened survey without answers) – never listed or counted.

### 2.3 Analytics and CSV – computed by the real application code on the real database rows

The real `processResponses` and `buildResponsesCsv` functions of the app were run (read-only, via `tsx`) on the stored rows of the NPS survey:

| | Total | Promoters (9-10) | Passives (7-8) | Detractors (0-6) | NPS = %P − %D | Expected | Result |
|---|---|---|---|---|---|---|---|
| NPS-A (0, 7, 8, 9, 10) | 5 | 2 (40 %) | 2 (40 %) | 1 (20 %) | **20** | 40 − 20 = 20 | PASS |
| NPS-B (0, 6, 7, 9, 10) | 5 | 2 (40 %) | 1 (20 %) | 2 (40 %) | **0** | 40 − 40 = 0 | PASS |

The score is `round((promoters − detractors) / total × 100)`. Displayed category percentages are rounded one by one, so with uneven totals the displayed %P − %D can differ from the score by 1 (documented, not a bug).

CSV rows produced for NPS-A (same function the Export button calls):

```
"NPS-A: …","Promoters (9-10)",2,40%
"NPS-A: …","Passives (7-8)",2,40%
"NPS-A: …","Detractors (0-6)",1,20%
"NPS-A: …","NPS score (%promoters - %detractors)",5,20
```

PASS (function output on real data). The actual file download from the signed-in Answers tab was **BLOCKED** (see §5).

### 2.4 Editor

| Check | Result |
|---|---|
| Existing NPS question edit → save → reload keeps the configuration | **BLOCKED** – the browser session for the signed-in editor was lost after the local API had to be restarted (to reset the 30-request rate limiter) and no credentials were available; no token was forged |
| NPS configuration is stored and read back by the API (the same fields were read by the public page and the respondent app rendered the three prompts and `required` flag from them) | PASS (indirect) |
| Phase 2: NPS settings UI in the editor | was **NOT TESTED** in Phase 2 and is still **NOT TESTED** in a browser |

## 3. Randomization – two live sessions

Session A = the Cursor in-app browser; session B = a separate, isolated Playwright browser (own cookies / localStorage), same survey, same time.

| Check | Session A | Session B | Result |
|---|---|---|---|
| Order of the randomized group | Echo, Delta, Charlie, Alpha, Bravo | Bravo, Delta, Charlie, Echo, Alpha | PASS – different respondents get different orders |
| Fixed items | `FIXED-FIRST` first; `FIXED-NOTE`, `FIXED-LAST` after the group | identical positions | PASS |
| Randomized options | “Other (fixed last)” stays last in both | `Three, Two, One, Other (fixed last)` | PASS |
| Stable after refresh (B reloaded, same response id `73faf368…`) | – | identical order and option order | PASS |
| Stable after Previous | covered by the unit/flow tests (seed = response id, order is a pure function of the seed); not re-recorded in a separate browser run | | PASS (unit) |
| Group, content block, fixed items keep their position | PASS (unit + both orders above) | | PASS |
| Answers tied to the correct question ids | Stored answers use question ids; the analytics grouped them under the right questions (e.g. `RAND-Echo` → “Two”, `RAND-Alpha` → “Two” / “One”) | | PASS |
| Randomization seed stored | `metadata.randomization.seed` – six browser-created responses (desktop and mobile) stored six different seeds; responses created directly through the API have no seed because no browser rendered the survey | | PASS |
| Exports and analytics unaffected by the shown order | CSV/analytics order follows the editor order, not the respondent order | | PASS |
| 390 px mobile | randomized group renders (`04-randomized-group-mobile.png`), no horizontal overflow | | PASS |

## 4. Mobile (390 px) – NPS

NPS passive follow-up at 390 px: the 0–10 buttons wrap into two rows (0–5, 6–10), the required follow-up appears below, no horizontal overflow (`scrollWidth` = viewport width). PASS. Screenshot `03-nps-passive-followup-mobile.png`.

## 5. Not verified

* Signed-in Answers tab (visual NPS card, filters, sorting) and real CSV download in a browser – BLOCKED (no login).
* NPS editor save/reload – BLOCKED.
