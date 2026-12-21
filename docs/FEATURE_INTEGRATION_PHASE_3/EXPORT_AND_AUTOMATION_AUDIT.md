# Export, Analytics & Automation Audit — Terminated Responses (Phase 3)

A **terminated** response is a respondent who was screened out by a `terminate_survey` rule. It is stored in the existing `SurveyResponse.status` string column as `terminated` (no schema change). This document states, for every consumer of responses, what happens to such a row. Evidence = code read + automated test + real API/DB check, as marked.

## 1. Populations

| Population | Statuses | Used by |
|---|---|---|
| **Completed** | `submitted`, `partial`, legacy rows without status | Summary, question analytics, NPS, CSV |
| **Submission rows** | everything except `draft` (so also `terminated`) | Submissions table |
| **Submitted only** | `submitted` | notifications, duplicate protection, response limits, `GET /responses` default, insights “submissions” |
| **All** | every status | retention clean-up, account data export |

`draft` rows (a respondent who opened the survey) are never listed by the API and never counted.

## 2. Behaviour per consumer

| # | Consumer | Behaviour for a terminated response | Change in Phase 3 | Evidence |
|---|---|---|---|---|
| 1 | **Summary counters** (“N total”) | Not counted. A separate “N screened out” line appears only when N > 0 | new line (`data-testid="summary-terminated-count"`) | unit test PASS |
| 2 | **Last received** date | Newest completed response (was: the *oldest*, a latent bug) | fixed | unit test PASS |
| 3 | **Completion rate** | Completed ÷ (completed + terminated); a screened-out respondent cannot raise it. Implemented as the helper `countResponses`; the current UI does not show this number | helper added | unit test PASS (**not displayed in the UI**) |
| 4 | **Question analytics / charts** | Computed from the completed population only | none | unit test PASS |
| 5 | **NPS analytics** | Excluded. NPS = round(%promoters − %detractors) over completed responses. A test proves that including terminated rows would change the score | none | unit test PASS; DB-verified values in `NPS_AND_RANDOMIZATION_TEST_REPORT.md` |
| 6 | **Submissions table** | Listed with a clear **Terminated** badge; completed rows stay “Submitted” | mapper fix was Phase 2; terminated-only survey no longer shows an empty page | unit test PASS |
| 7 | **Empty state, terminated only** | “No completed responses yet. N respondent(s) … screened out … listed under Submissions.” and Export is disabled | new | unit test PASS |
| 8 | **CSV export** | Contains **no** terminated data (completed population). Format unchanged: same four columns; an NPS block is appended (see §3) | hardened, see §3 | unit test PASS |
| 9 | **Individual submission download / response detail** | Same pipeline as the Submissions table: terminated rows can be opened and are marked Terminated | none | code read; not separately exercised in a signed-in browser (**NOT TESTED**) |
| 10 | **API `GET /surveys/:id/responses`** | Default: `submitted` only (existing integrations unchanged). `?includeTerminated=true` adds terminated rows. Partial/draft are never returned | none (Phase 2) | server test PASS |
| 11 | **Form insights** — views / starts | A terminated respondent still counts as a view and a start | none | server test PASS |
| 12 | **Form insights** — submissions / conversion | Not a submission, so conversion is not inflated | none | server test PASS |
| 13 | **Form insights** — drop-off | A terminated respondent is **no longer a drop-off** and cannot be inferred as “completed”. New event `form_terminate` is sent by the respondent app after the server accepted the termination; `overview.terminated` is returned by the API (the UI does not display it yet) | **new** (`form_terminate`; the event column is a plain string, no migration) | server test PASS |
| 14 | **E-mail notifications** | Not sent – they only fire for `status === 'submitted'`. A tampered final submit that must terminate is stored as terminated and also sends nothing | none | server test PASS |
| 15 | **Automation rules / webhooks** | Rules are stored configuration only; **nothing in the client or server executes them for any response status**. A terminated response can therefore never fire a webhook “as a success”. There is **no** termination event for webhooks (support would be a new feature and is deliberately not added) | none | code search (no executor), documented |
| 16 | **Duplicate protection / access limits / response limit** | Count `submitted` (or submitted/partial/draft when configured) only. A screened-out respondent does not use up a response and is not a “duplicate” of a later attempt | none | server test PASS |
| 17 | **Respondent resubmission** | A terminated response cannot be resubmitted as a normal one (403 `SURVEY_TERMINATED`) | none (Phase 2) | real API PASS, see `INTEGRATION_TEST_REPORT.md` |
| 18 | **Bulk delete / data erasure** | Terminated rows are now deletable (previously only `submitted`, so they could never be removed from the UI). Soft delete never touches drafts | **fixed** | server test PASS |
| 19 | **Retention clean-up, account export** | Include every status (the owner’s data). Intentional | none | code read |

Backward compatibility: no existing API response shape changed; the only additions are the optional `terminated` field in the insights overview, the optional `form_terminate` event type, and the existing opt-in `includeTerminated` query flag. Mixed-version note: a **new frontend talking to an old backend** gets HTTP 400 for the unknown `form_terminate` event; the client ignores insight errors, so respondents are not affected, but the drop-off figure would stay as before. Deploy the server first.

## 3. CSV format

Header: `Question,Answer,Count,Percentage` (four columns; the file always ends with a newline).

Hardening (all in `src/features/survey-editor/lib/CSVExporter.ts`, covered by tests):

* quotes are doubled, commas / newlines are kept inside quoted fields;
* a value beginning with `=`, `+`, `-`, `@` (or tab / CR) is prefixed with `'` so a spreadsheet cannot execute it (formula injection);
* NPS summary rows are appended after the normal rows of an NPS question:

```
"<question> (NPS)","Promoters (9-10)",<n>,<p>%
"<question> (NPS)","Passives (7-8)",<n>,<p>%
"<question> (NPS)","Detractors (0-6)",<n>,<p>%
"<question> (NPS)","NPS score (%promoters - %detractors)",<total>,<score>
```

* an NPS question with no answers adds no summary rows;
* terminated responses are never in the file.

The real downloaded file could not be opened in a browser in this phase (see the blocker in `INTEGRATION_TEST_REPORT.md`); the file content is produced by the same pure function that the tests call (`buildResponsesCsv`).

## 4. Open items

* Webhook / automation **execution** does not exist anywhere; if it is implemented later it must filter on `status === 'submitted'` and decide explicitly about a termination event.
* The `overview.terminated` and the completion-rate helper are available but not shown in the UI (no UI redesign in this phase).
