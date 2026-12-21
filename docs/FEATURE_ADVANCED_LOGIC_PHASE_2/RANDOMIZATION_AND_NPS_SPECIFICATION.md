# Randomization and NPS Specification

## Part A — Randomization

### A.1 Settings (stored in the existing `questions` JSON; no schema change)
| Field | On | Meaning |
|---|---|---|
| `randomizeOptions?: boolean` | Single choice, Dropdown, Multiple choice, Multi-select, Ranking | show the options in a random order per respondent |
| `QuestionOption.fixed?: boolean` | option | the option keeps its position (e.g. "None of the above", "Other") while the others shuffle |
| `randomizationGroup?: string` | any answerable question | questions with the same group key **on the same page** swap places with each other |

Unsupported (documented, deliberately not shuffled): Rating, Linear scale, NPS and Matrix columns (scale order carries meaning); content blocks (headings, text, labels, dividers, images, page breaks, welcome / thank-you) never move.

### A.2 Semantics
- **Randomize options:** movable options are permuted among the slots they occupy; fixed options keep their index. The "Other (please specify)" free-text row (`allowOther`) always stays last.
- **Randomize questions within a page:** inside each structural page, for every group key `g`, the questions with `randomizationGroup = g` are permuted among *their own slots*; every other block (headings, structural blocks, ungrouped = **fixed-position** questions) stays exactly where it is. Different groups on the same page shuffle independently ("selected question groups").
- Group key `page` is the editor shortcut "Shuffle with the other questions on this page"; keys `A`, `B`, `C` are generic groups.
- Questions never move across pages; page-break positions never change.
- Randomization is applied to **display order only**. Question ids, option ids, stored answers, logic rules and serial numbering by position-in-display are unaffected (serial numbers follow the displayed order so the respondent always sees 1, 2, 3 …).
- Visibility (logic) is evaluated on the original order; a hidden question's slot is simply not displayed.

### A.3 Determinism and persistence
`order = shuffle(seed = responseId + ':' + scope)` using a seeded PRNG (xmur3 hash → mulberry32).
- Same response id ⇒ same order on refresh, Previous/Next, and after a browser restart (the response id is stored in the draft).
- Different respondents (response ids) get different orders; a new session gets a new order.
- Preview mode (no response id) uses a random per-mount seed.
- The seed is recorded at submission in `metadata.randomization = { seed }` so analytics can re-derive each respondent's order.
- While the response id is not yet available and the survey uses randomization, the respondent view waits (spinner) instead of showing one order and then switching.

### A.4 Editor
Block options popover → **Randomization** section (answerable blocks only):
- Choice / ranking blocks: **Randomize options** switch; in the inline option list each option has a **Keep position** toggle (pin icon).
- All answerable blocks: **Question order** select — *Fixed position* (default) · *Shuffle with page* · *Group A* · *Group B* · *Group C*.
Helper text explains the rules ("Headings and other blocks stay where they are").

## Part B — Dedicated NPS question

### B.1 Type
`QuestionType 'nps'`, `QuestionBlockType 'nps'`, insert-menu entry **Net Promoter Score (NPS)** in *Rating & Ranking*. It is **not** a renamed Linear scale: it has its own renderer, fixed 0–10 domain, categorisation, follow-up, analytics and validation.

### B.2 Definition
| Field | Default |
|---|---|
| `text` (title) | "How likely are you to recommend us to a friend or colleague?" (editable) |
| `description` | optional hint (editable) |
| `options` | 11 options, `id` = score (`"0"` … `"10"`), `text` = score |
| `scaleLeftLabel` / `scaleRightLabel` | "Not at all likely" / "Extremely likely" (editable) |
| `npsFollowUp` | `{ enabled:false, required:false, promoterPrompt:'What did we do well?', passivePrompt:'What could we do better?', detractorPrompt:'What went wrong, and how can we improve?' }` |

### B.3 Categories
| Score | Category |
|---|---|
| 9 – 10 | Promoter |
| 7 – 8 | Passive |
| 0 – 6 | Detractor |

`NPS = %promoters − %detractors` (range −100…+100, rounded to an integer) over answered responses.

### B.4 Answer storage
| Data | Stored as |
|---|---|
| Score | normal answer `{ questionId, value: "7" }` (string of the integer 0–10; same shape as other choice answers, so logic operators `is`, `is any of`, `>`, `<=` … work without special cases) |
| Follow-up text (optional) | answer `{ questionId: "<id>::followup", value: "text" }` |
| Category (convenience copy) | `metadata.nps = { "<id>": { score: 7, category: "passive" } }` written at submit |

### B.5 Respondent view
Eleven themed buttons 0–10 in one row (wraps to two rows on narrow screens), left/right labels, selected state using the existing primary colours. When a score is chosen and the follow-up is enabled, a textarea appears below with the prompt of the matching category. Required NPS blocks block Next/Submit until a score is selected; a *required follow-up* blocks until text is entered.

### B.6 Analytics
Summary card for an NPS question shows: responses, **NPS score**, promoters / passives / detractors (count and %), a 0–10 distribution, and the follow-up comments grouped by category. Existing Likert/Linear cards are unchanged.

### B.7 Logic
NPS score is a number-like source: numeric operators are available. Typical rules: *NPS ≤ 6 → show "What went wrong?"*, *NPS ≥ 9 → skip to the referral page*.

## Part C — What is explicitly out of scope
Randomizing Matrix rows, Likert/NPS option order, cross-page randomization, weighted/quota randomization, server-side validation of answers, `require_answer` and `calculate` actions, automation rules.
