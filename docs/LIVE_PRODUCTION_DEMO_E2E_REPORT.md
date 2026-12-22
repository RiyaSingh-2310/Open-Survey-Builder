# Live Production Demo Workspace – E2E Report

Date: 2026-12-22 · App: https://open-survey-builder.vercel.app · Account: the existing signed-in production session (`QA Tester`, role `user`).
Everything below was done against production (Vercel front end, Railway API via the same-origin `/api` proxy). Nothing was run on localhost.

## 1. Projects

Original inventory, recorded before any change (none of these was deleted or had its content changed):

| Original name | ID | Action |
| --- | --- | --- |
| Untitled Survey (empty, 0 blocks) | `3bf5d0e0-7eb2-471f-baf3-994e681df5e5` | **Renamed and filled** → Demo 09 |
| Untitled Survey (empty, 0 blocks) | `6093fd3b-c47f-46ed-be42-644ba3bd1b62` | **Renamed and filled** → Demo 10 |
| Open Survey Builder – Complete Controls Demo (42 blocks, published) | `ed947cef-9409-4323-94e0-1303a94ae3a8` | Untouched |
| Prod Connectivity Check (1 block, published) | `5e28205a-b9c4-48cc-9df6-dc8b3e764f2b` | Untouched |
| Demo Survey (22 blocks, published, 2 responses) | `b90c58d0-f754-4151-b558-fcdb064ed029` | Untouched |
| Marvel (4 blocks, draft) | `2567d4b1-c1e0-4f7e-8bd8-5ef99ada6c06` | Untouched |

The four existing surveys with content were kept exactly as they were. Only the two empty placeholders were renamed.
**Surveys created: 8 new + 2 repurposed = 10 demo projects, all published.** Total projects now: 14 (4 original + 10 demo).

| # | Project (name in the app) | Survey ID | Public URL | Blocks | Questions (req/opt) | Logic rules |
| --- | --- | --- | --- | --- | --- | --- |
| 01 | Demo 01 – Introduction & General Information | `b6927a87-10ae-4916-93a3-10ba0256ffd5` | `/p/bUCOqpez7qU` | 30 | 24 (18/6) | 6 |
| 02 | Demo 02 – Bank Cards & Financial Services | `089dbeda-0d11-4dee-9e07-c7249a839448` | `/p/DtV61OcfHLU` | 27 | 21 (19/2) | 6 |
| 03 | Demo 03 – Clothing & Fashion | `78c778d1-fef8-457c-b84e-2ecba22d1ce6` | `/p/87me43p1yL8` | 31 | 25 (23/2) | 9 |
| 04 | Demo 04 – Real Estate & Housing | `61e5efa7-c9f8-4815-a662-5e9a0b6c5c46` | `/p/OovstyaI9Vg` | 29 | 21 (19/2) | 4 |
| 05 | Demo 05 – Cosmetics & Makeup | `52d7c5a4-3829-44b3-8c7c-b00a364df3eb` | `/p/rGJ0QJ5nDjI` | 30 | 22 (19/3) | 4 |
| 06 | Demo 06 – Brands & Consumer Products | `9b746951-a981-4482-bc43-e8ed09fe1fc7` | `/p/kd7_7Aq7z24` | 24 | 18 (14/4) | 4 |
| 07 | Demo 07 – Mobile Phones & Technology | `fa3511a9-cb3d-403a-9290-dd08a22c991b` | `/p/SfodXRfsM4U` | 30 | 20 (18/2) | 4 |
| 08 | Demo 08 – Watches | `692333a9-435f-46d5-b5d9-9bcd1fd3d075` | `/p/ZzrRQG0MMn4` | 22 | 17 (14/3) | 5 |
| 09 | Demo 09 – Apple Products & Ecosystem | `3bf5d0e0-7eb2-471f-baf3-994e681df5e5` | `/p/-ANCNafRiJM` | 32 | 24 (22/2) | 7 |
| 10 | Demo 10 – RGOT Technology – Company Survey | `6093fd3b-c47f-46ed-be42-644ba3bd1b62` | `/p/nndIkDzGmcs` | 26 | 16 (14/2) | 4 |

Totals: 281 blocks, 208 questions, 53 logic rules. Questionnaire categories are exactly the ten requested. The clothing survey covers only T-shirts, Pants, Shirts, Trousers and Jackets.
The sidebar lists them as Demo 01 … Demo 10, followed by the four original projects.

### Questionnaire design
Every survey has a welcome page with purpose and duration, an anonymity note, a themed thank-you message and a progress bar, split into 3–5 pages with section headings.
Question types used: single choice (62), dropdown (23), multiple choice / checkboxes (45), Yes/No (single choice), star rating (12), linear scales (15: 5-point Likert agreement and 10-point), NPS (8, with follow-up prompt), matrix (11), ranking (9), short text (7), long text (10), number with min/max (4), and email (2).
Validation: required flags, number ranges (e.g. sleep 3–14 h, household 1–15), min/max length, email format, "choose up to 3".
Logic, as authored in the data (and shown correctly in the editor):
- **Termination:** under-18 screen-out in 9 surveys, plus not-applicable screen-outs (no card, no products, no smartphone, no purchases, no housing plan, consent declined).
- **Skip logic:** Demos 05, 07, 08, 09 and 10 each jump over a section.
- **Conditional show:** follow-ups appear only when relevant (e.g. credit-card questions only for credit-card holders, per-product blocks only for owned Apple products).

## 2. E2E results on production

### Public flow (Phase 4) – 32 scenarios, final run on the deployed build for the happy path
Driver: Playwright against the production public URLs. It filled every visible question, clicked Next/Submit and recorded the confirmation page.
All answers carry the marker `E2E TEST` and are the only responses on the demo surveys.

| Survey | Scenarios | Result |
| --- | --- | --- |
| 01 | student path, employed path, consent declined, under 18 | 4/4 pass |
| 02 | credit-card holder, debit only, no card, under 18 | 4/4 pass |
| 03 | T-shirts+Jackets, Pants+Shirts+Trousers, bought none | 3/3 pass |
| 04 | buyer, future renter, not planning | 3/3 pass |
| 05 | daily makeup + reaction, never wears makeup (skip), no products | 3/3 pass |
| 06 | aware + contacted care, unaware of all, no categories | 3/3 pass |
| 07 | issues + will buy, no issues + won't buy (skip), no smartphone | 3/3 pass |
| 08 | smartwatch, traditional, both, no watch (skip) | 4/4 pass |
| 09 | iPhone+AirPods, Mac+iPad+Watch, none (skip) | 3/3 pass |
| 10 | customer, never heard (skip), vendor | 3/3 pass |

For each scenario the test asserted which conditional questions were shown or hidden, the outcome (submitted vs. terminated page with the right message), a confirmation reference, and no console or API errors.
Required-field validation was observed ("Please complete required questions"). A mobile-width (390 px) run of Demo 07 also submitted with no horizontal overflow.
Persistence was verified through the production API (`GET /surveys/:id/responses?includeTerminated=true`):
- Submitted: 55 across the demos.
- Screened out (terminated): 21.
- The totals match the dashboard: 14 surveys, 13 published, 58 completed responses (55 demo + 3 existing), 21 screened out.

An earlier partial run (same scenarios, before the test driver's timing was fixed) also left some E2E responses, so counts per survey exceed one run. Responses cannot be deleted, per the "never delete responses" rule.

### Features verified on production (IDE browser session, via the real UI and confirmed through the API)

| Feature | Result |
| --- | --- |
| New survey (sidebar) | Pass – created and navigated to the editor |
| More menu: Rename, Move to, Duplicate, Delete | Pass – menu shows all four; rename persisted; duplicate created "… Copy"; Move dialog moved the copy into a new folder (`folderId` set); Delete asked for confirmation and the copy returned 404 afterwards |
| Folder create / delete | Pass – `POST` and `DELETE /surveys/folders` (the test folder was empty and was removed) |
| Project reorder via drag handle | Pass – order changed and survived a reload; **stored in the browser (`sb_project_order`), not on the server**, so it is per-browser |
| Edit: insert block, edit title and options, duplicate block, delete block, Save | Pass – each confirmed via the API |
| Conditional logic panel | Pass – the generated rules display correctly, e.g. "WHEN bought is any of T-shirts THEN show block …" |
| Publish toggle and public link | Pass – `isPublished` true with a public code |
| Public page, submit at 390 px width | Pass – confirmation shown |
| Answers → Summary / Submissions | Pass – response listed with its answers |
| Dashboard | Pass – counters, top surveys, recent activity; survey grid shows 6 cards, "Load more (8 remaining)" shows 12 |
| Profile menu / Settings | Pass – menu shows Profile Settings and Log out; Profile Settings opens `/settings` |
| Responsive (390 px) | Pass – dashboard and editor have no horizontal overflow |
| Loaders | Only partly checked – the "Verifying your session…" loader was seen on page loads with no layout problems. No new centering measurement was taken on production; centering was verified locally in the earlier loader task |

The throwaway projects created for these tests were deleted afterwards (they were mine, not existing data).

## 3. Issue found and fixed
- **Per-question analytics showed "Reached by 0 respondents" for every question.** The public page sent `question_reached` with only a page index, while the analytics read a question id.
  Fix (commit `b2db3b3`, `PublicSurvey.tsx`): each block the respondent is actually shown is reported once per session, including blocks revealed by logic.
  Verified on production after the deploy: Demo 03, 08 and 10 now report non-zero reach for their questions (e.g. 26 of 31 blocks in Demo 03). Responses collected before the fix have no reach data.

## 4. Failed or unverified items and remaining issues
- **Admin pages not verified on production.** The signed-in account has role `user`; `/admin` correctly shows "Access Denied". No admin credentials were used or requested, and the admin account was not switched to. Admin dashboard, All Users and the admin avatar menu are therefore verified only by the earlier local tests, not on production.
- **Logout not exercised.** The session was deliberately not logged out.
- **There is no separate "Preview" tab in the current editor.** The public URL is the preview. The unused `PreviewTab` component exists in the code but is not reachable.
- **The question drop-off list still shows content blocks** (headings, text, "Next page" page breaks) as rows; page breaks always show 0. This is cosmetic and pre-existing.
- **Test responses stay in the workspace.** All carry the "E2E TEST" marker, 55 completed and 21 screened out. They can only be removed from the UI with explicit approval, so they were left in place.
- **Move to a pre-existing folder was not tested**, because the account had no folders. It was tested with a temporary folder.

## 5. Production deployment status
- Pushed to `main`: `b2db3b3` (analytics fix and `scripts/demo/build-live-demo-workspace.mjs`, the generator for the ten questionnaires).
- Vercel production deployment for `b2db3b3`: **Ready**.
- This report is committed as a docs-only follow-up. Its own deployment status is stated in the final message.
