# Phase 2 Bug Fix Report — Open Survey Builder

**Date:** 2026-12-17  
**Mode:** Local fixes + verification only — **no deploy, no migrations, no destructive DB ops**  
**Repo:** local clone only (original GitHub remote untouched)

---

## 0. Audit count reconciliation (pre-fix)

`END_TO_END_AUDIT_REPORT.md` executive summary claimed **78 / 64 / 7 / 2 / 5**, while §11 area rows summed to **~70 / 8 / 10 / 1** and did not add up to the footer.

**Corrected totals (recount of §§2–3, no double-count):**

| Metric | Before (inconsistent) | After (reconciled) |
|--------|----------------------:|-------------------:|
| Total checks | 78 | **83** |
| PASS | 64 | **64** |
| FAIL | 7 | **8** |
| BLOCKED | 2 | **1** (Direct MySQL CLI only) |
| PENDING | 5 | **10** |

Completion estimate adjusted **~78% → ~77%** to match the corrected FAIL/PENDING set. Details live in the updated audit report §1 and §11.

---

## 1. Bug outcomes

| Bug | Status | Severity |
|-----|--------|----------|
| BUG-1 Revision restore unpublishes | **PASS** | High |
| BUG-2 Empty Likert scales | **PASS** | High |
| BUG-3 Advanced type FE mapping | **PASS** | High |
| BUG-4 Answers Summary filtering | **PASS** | Medium |
| BUG-5 Choice click / a11y | **PASS** | Medium |
| BUG-6 Recording upload 500 | **PASS** | Medium |
| BUG-7 Checkbox option normalization | **PASS** | Low |

**No database schema changes or production config changes were required.**

---

## 2. Per-bug detail

### BUG-1 — Revision restore must preserve published availability

**Root cause:** `restoreSurveyRevision` unconditionally set `updateData.isPublished = false`, taking live public forms offline.

**Fix:** Preserve the survey’s current `isPublished`. If published and the snapshot omits/clears `publicCode`, keep the existing public code.

**Files:**
- `server/src/controllers/survey-revisions.ts`
- `server/tests/survey-revisions.test.ts`

**Tests:** `npm test -- survey-revisions.test.ts` → **3/3 PASS** (published preserve + unpublished stay unpublished).

---

### BUG-2 — Default Likert scale options

**Root cause:** API/create paths accepted `likert5|7|10` with `options: []`. Renderers only iterated `question.options`, so public forms showed headings with zero controls.

**Fix:**
- Server normalizes questions on create/update and seeds default Likert labels when empty.
- FE `normalizeQuestion` / `ensureQuestionOptionsForDisplay` seed defaults.
- `LikertScaleRenderer` defensively ensures options before render.

**Files:**
- `server/src/lib/question-normalization.ts` (new)
- `server/src/controllers/survey.ts`
- `src/lib/question-normalization.ts` (new)
- `src/features/survey-response/components/LikertScaleRenderer.tsx`

**Tests:** server + FE question-normalization + choice-renderers likert case → **PASS**.

---

### BUG-3 — Matrix / Ranking / File Upload / Signature mapping

**Root cause:** `dbSurveyToSurvey` dropped advanced fields (`matrixColumns`, `blockType`, `placeholder`, etc.) and did not map API aliases `rows`/`columns`. `src/types/survey.ts` was also truncated vs. editor/runtime usage.

**Fix:**
- Expanded `src/types/survey.ts` with full question/answer/settings types used by the app.
- `normalizeQuestion(s)` maps advanced fields, string options, and matrix `rows`/`columns` → `options`/`matrixColumns`.
- `dbSurveyToSurvey` now uses `normalizeQuestions`.
- Matrix/Ranking renderers consume normalized options/columns.

**Files:**
- `src/types/survey.ts`
- `src/lib/question-normalization.ts`
- `src/utils/type-mappers.ts`
- `src/features/survey-response/components/MatrixQuestionRenderer.tsx`
- `src/features/survey-response/components/RankingQuestionRenderer.tsx`
- `server/src/lib/question-normalization.ts` + create/update wiring

**Tests:** `question-normalization.test.ts` (FE+server), `type-mappers.test.ts`, `editor-blocks.test.ts`, `answer-values.test.ts` → **PASS**.

---

### BUG-4 — Answers Summary empty / mismatch UX

**Root cause:**
1. Complex answer values became `"[object Object]"`, weakening summary utility.
2. Empty `filteredResponses` was treated as “No responses match your filter” even with **no filter text** after structure changes.
3. `SummaryCard` was passed invalid `stats` prop (ignored `onExportCSV`).

**Fix:**
- `ResponsesProcessor` uses `getAnswerAnalyticsValues` for readable labels; adds orphaned + fallback groups.
- `AnswersTab` only shows filter-mismatch empty state when `filterText` is non-empty; wires `onExportCSV` correctly.

**Files:**
- `src/features/survey-editor/lib/ResponsesProcessor.ts`
- `src/features/survey-editor/components/AnswersTab.tsx`
- `tests/responses-processor.test.ts` (new)

**Tests:** `responses-processor.test.ts` → **4/4 PASS**.

---

### BUG-5 — Radio / checkbox click handling and accessibility

**Root cause:** Controls used `sr-only` while decorative sibling `div`s intercepted pointer hits. Checkbox also risked label + `onCheckedChange` double-toggle confusion.

**Fix:** Full-card transparent control overlay (`absolute inset-0 opacity-0`) with `pointer-events-none` on decorative content; `aria-label` on controls.

**Files:**
- `src/features/survey-response/components/MultipleChoiceRenderer.tsx`
- `src/features/survey-response/components/CheckboxesRenderer.tsx`
- `src/features/survey-response/components/LikertScaleRenderer.tsx`
- `tests/choice-renderers.test.tsx` (new)

**Tests:** choice-renderers + question-renderer-settings → **PASS**.

---

### BUG-6 — Recording upload without file returned 500

**Root cause:** Non-multipart / malformed multipart requests threw busboy errors that were not classified as `MulterError`, falling through to the generic 500 handler—even though `uploadRecording` already returns 400 when `req.file` is missing.

**Fix:** Wrap `recordingUpload.single('recording')` to map multipart/busboy/multer failures to **400**; extend global error handler similarly.

**Files:**
- `server/src/app.ts`
- `server/tests/recordings.flow.test.ts`

**Tests:** `recordings.flow.test.ts` → **4/4 PASS** (includes bare body + missing file field).

---

### BUG-7 — Checkbox options showed A/B/C instead of X/Y/Z

**Root cause:** String options `["X","Y","Z"]` were kept as raw strings. Renderers read `option.text` (undefined) while letter **badges** still rendered A/B/C—appearing as if options were replaced.

**Fix:** Same option normalization as BUG-3 (`normalizeQuestionOptions` on server create/update and FE render/mapping). Badges remain letters/numbers by design; **labels** now show X/Y/Z.

**Files:** shared normalization paths above + `CheckboxesRenderer.tsx`  
**Tests:** FE/server normalization + choice-renderers string-options case → **PASS**.

---

## 3. Tests executed (actual results)

### Frontend (`npm test -- …`)

| Suite | Result |
|-------|--------|
| `question-normalization.test.ts` | **PASS** |
| `responses-processor.test.ts` | **PASS** |
| `choice-renderers.test.tsx` | **PASS** |
| `type-mappers.test.ts` | **PASS** |
| `question-renderer-settings.test.tsx` | **PASS** |
| `answer-values.test.ts` | **PASS** |
| `editor-blocks.test.ts` | **PASS** |
| **Total** | **29/29 PASS** |

### Backend (`server/npm test -- …`)

| Suite | Result |
|-------|--------|
| `survey-revisions.test.ts` | **PASS** (3) |
| `question-normalization.test.ts` | **PASS** (4) |
| `recordings.flow.test.ts` | **PASS** (4) |
| Related: `password-gate` + `surveys.get-by-id.security` | **PASS** (8) |
| **Targeted Phase 2 suites** | **11/11 PASS** |

---

## 4. Remaining issues (not in BUG-1…7 scope)

| Item | Notes |
|------|-------|
| Google Auth / 2FA / payment / reCAPTCHA | Still capability-disabled / incomplete |
| SMTP password reset + notification delivery | Requires production SMTP config (report separately if enabling) |
| Recording capture happy-path | Browser media permissions; not run this phase |
| CSV download / conditional logic / invitee accept E2E | Still PENDING from audit |
| Authenticated delete tests | Intentionally skipped on production data |
| In-memory rate limits across replicas | Residual Medium ops item |
| Live production re-verification | **Not done** — waiting for deploy approval |

---

## 5. Updated completion estimate

| Layer | Prior | Now (local) |
|-------|------:|------------:|
| Core survey lifecycle | ~90% | **~93%** (restore safe) |
| Question type coverage | ~55% | **~80%** (mapping + Likert defaults + option normalize) |
| Answers / analytics UX | ~60% | **~75%** |
| Uploads / recordings robustness | ~60% | **~70%** (validation only; capture path still pending) |
| **Weighted overall (local code)** | **~77%** | **~84%** |

Production completion remains **~77%** until these fixes are deployed and re-audited against Railway/Vercel.

---

## 6. Roadmap to production-ready (next)

1. **Await explicit deploy approval** → Railway API first, then Vercel FE (same order as security remediation).  
2. Re-run E2E audit checklist on production (BUG-1…7 regression probes).  
3. Medium follow-ups: CSV download verification, conditional-logic E2E, recording happy-path.  
4. Ops/product: SMTP, shared rate-limit store, capability gating in marketing copy.  
5. Disposable-env authenticated delete regression suite.

---

## 7. Verdict

Phase 2 local bug fixing for **BUG-1 through BUG-7 is complete and regression-tested**.  
**Stopped before deploy** per instructions — waiting for explicit approval before any Railway/Vercel deployment.
