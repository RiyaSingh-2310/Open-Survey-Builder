# Termination and Branching Specification

## 1. Pages
A **structural page** is the run of blocks between `pageBreak` blocks (the first page starts at the top of the survey). System blocks (hidden / calculated fields) are not rendered but still belong to a page. Page numbers are 1-based and **stable**: a page whose blocks are all hidden is *empty* (not renderable) but keeps its number; navigation skips it.

```
pages = split(questions, pageBreak)          // [{ number, questionIds[] }]
renderable(page) = some question on the page is visible, not a system block, not a pageBreak
```

## 2. Trigger page of a rule
A navigation or termination rule is evaluated when the respondent **leaves** its *trigger page*:
`triggerPage = max(page of every condition source question)`; if the rule has no conditions, `triggerPage = page of the carrier block`.
This lets a rule be stored on the question it reads ("Employment status → …") or on any other block.

## 3. Navigation algorithm
```
next(P, answers):
  1. effective = answers restricted to visible questions
  2. if a terminate rule with triggerPage <= P matches            → TERMINATE(rule)
  3. else first matching jump rule with triggerPage == P          → dest = target page / page of target block
       valid only if dest > P and dest <= lastPage               (otherwise ignored)
  4. else dest = P + 1
  5. dest = first renderable page >= dest ; none → END (the survey ends here: Submit)
path(answers):
  cur = first renderable page ; path = [cur]
  loop: r = next(cur) ; END / TERMINATE → stop ; cur = r ; push (guard: stop if cur already in path or > 200 steps)
```
- **Previous** = the page before the current one on `path(answers)`. If the current page is no longer on the path (answers changed) the respondent is moved to the last page of the path that is ≤ the current page.
- **Progress** = `(index of current page in path + 1) / path length`; the path is re-projected after every answer, so the bar always reflects the pages this respondent will actually see (no jumps backwards unless the path itself shortens/lengthens).
- **Last page** = the current page's `next()` is END; its primary button is **Submit**.
- **Loop safety:** jumps are forward-only (`dest > P`), so the path is strictly increasing and finite; the visited-set guard is a second line of defence for corrupted data.
- **Invalid destinations** (deleted target, page out of range, backward jump, empty page) never throw: the rule is ignored (or the empty page skipped) and the respondent continues to the next renderable page. The editor flags them as errors.

## 4. Worked example (employment status)
| Page | Content | Rules |
|---|---|---|
| 1 | Employment status (Employed / Student / Unemployed) | Employed → skip to page 2 (explicit, optional); Student → skip to page 3; Unemployed → skip to page 4 |
| 2 | Employment details | no conditions → skip to page 4 |
| 3 | Education details | (falls through) |
| 4 | General feedback | – |

| Answer | Path | Progress |
|---|---|---|
| Employed | 1 → 2 → 4 | 1/3 → 2/3 → 3/3 |
| Student | 1 → 3 → 4 | 1/3 → 2/3 → 3/3 |
| Unemployed | 1 → 4 | 1/2 → 2/2 |

Previous from page 4 returns to page 2 (Employed), page 3 (Student) or page 1 (Unemployed). Required questions on pages 2/3 never block a respondent who did not visit them.

## 5. Termination
### 5.1 Action
`{ type: 'terminate_survey', title?: string, message?: string }`, stored in any rule. Example: *"Are you above 18 years old?"* — rule: `answer is "No"` → terminate with title "Thank you" and message "This survey is only for adults."

### 5.2 Respondent behaviour
1. Respondent selects the answer; **nothing happens yet** (they can still change their mind).
2. On **Next / Submit** from the trigger page the flow engine returns TERMINATE.
3. The client calls `POST /api/surveys/respond` with `submissionMode: 'terminated'` (answers so far + `metadata.termination`). The server re-evaluates the rule against the supplied answers; only if a termination rule really matches does it store status `terminated`.
4. The page is replaced by the **termination screen** (themed like the thank-you page, no Previous/Next/Submit). The draft in `localStorage` is marked `terminated` with the message.
5. **Refresh / reopening the link / back button:** the hook reads the draft (and `GET /surveys/respond/session/:id`, authoritative) and shows the termination screen again; the questions cannot be reached. `Previous` does not exist on that screen.
6. If the respondent clears browser storage they start a *new* response session (identity-less public surveys cannot do better); the old response stays `terminated` and a second final submission for it is rejected by the server.

### 5.3 Server enforcement (authoritative)
| Case | Result |
|---|---|
| `submissionMode:'terminated'` and a termination rule matches the supplied answers (or an unconditional termination rule exists) | 200, `status:'terminated'`, `answers` kept, `metadata.termination = { questionId, actionId, title, message, at }` |
| `submissionMode:'terminated'` but no rule matches | 422 `NO_TERMINATION_RULE` — nothing stored |
| final submit for a response that is already `terminated` | 403 `SURVEY_TERMINATED`, response unchanged |
| final submit whose answers match a conditional termination rule (client tampered with) | response converted to `terminated`, 403 `SURVEY_TERMINATED` |
| final submit for a `submitted` response | 400 `Response has already been submitted` (unchanged) |

Existing data is preserved: terminated responses keep all answers given so far; no other responses are modified. `terminated` is a new value of the existing free-text `status` column — **no migration**.

### 5.4 Analytics
`terminated` responses are excluded from the Summary aggregates and completed-submission counts, and appear in **Submissions** with a "Terminated" badge (status filter option "Terminated").

### 5.5 Messages
Per-rule `title` / `message`; defaults: title "Thank you", message "Thank you for your time. Based on your answers you are not eligible to continue this survey." The screen never shows a "Submit" button and never redirects unless the survey's completion redirect is configured (ignored for terminations).

## 6. Consent question
The Phase 1 demo emulated "Consent = No" with `disable_completion`. With Phase 2 the same survey pattern is: *Do you agree to participate? is "No"* → **terminate survey** (title "No problem", message "You chose not to participate"). `disable_completion` remains available and unchanged.

## 7. Edge cases covered by tests
| Case | Expected |
|---|---|
| Terminate rule on page 1, answer "No", Next | termination screen, no page 2 |
| Answer changed back to "Yes" before Next | continues normally |
| Refresh on the termination screen | still terminated |
| Terminated + direct API final submit | 403 |
| Jump + terminate on same page | terminate wins |
| Jump to deleted page / backward / page beyond end | ignored, sequential navigation |
| Jump to an empty (all hidden) page | skips to next renderable page |
| Required question on a skipped page | does not block Submit |
| Hidden question with stale answer | not submitted |
| Branching rejoin (example above) | correct path, progress and Previous |
| Two jump rules match | first in survey order wins |
