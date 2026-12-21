# Consolidated Pending Items (Phase 5 · Part 1)

Built from `docs/PROJECT_PHASE_TRACKER.md` and the Phase 0–4 documents **before** Phase 5 implementation started.
"Implemented" is never treated as "complete". Status column = state at the end of this Phase 5 working session (evidence in the linked document).

| # | Origin | Item | Phase 5 action | Status now |
|---|---|---|---|---|
| P3-1 | Phase 3 | Signed-in Answers tab, desktop + 390 px (counters, Submissions, terminated badges, last received, sort, pagination, filters, empty states) | needs the owner to sign in | **BLOCKED – needs sign-in** |
| P3-2 | Phase 3 | Real CSV download (headers, completed / terminated handling, NPS rows, quoting, formula guard) | same | **BLOCKED – needs sign-in** (logic is unit-tested) |
| P3-3 | Phase 3 | NPS editor: edit, change labels / prompts, save, reload, submit, analytics | same | **BLOCKED – needs sign-in** |
| P3-4 | Phase 3 | Logic editor: jump / terminate warning, AND/OR groups, save + reload | same | **BLOCKED – needs sign-in** |
| P3-5 | Phase 3 | Bulk delete with disposable data | same | **BLOCKED – needs sign-in** |
| P4-1 | Phase 4 | Server validation review + `monitor → enforce` sequence | re-verified with real HTTP (34 cases enforce, 17 cases monitor) | **TESTED LOCALLY** (production sequence pending) |
| P4-2 | Phase 4 F-08 | Rate limit decision (shared bucket, 30 / 5 min / IP) | measured, redesigned, tested | **TESTED LOCALLY**, production rollout needs approval |
| P4-3 | Phase 4 F-12 | CORS default production origin | made environment-driven | **FIXED, TESTED LOCALLY** |
| P4-4 | Phase 4 F-06 | CSP / HSTS | API headers added, frontend headers in `vercel.json` (CSP report-only) | **FIXED (API), PARTIAL (frontend CSP is report-only by design)** |
| P4-5 | Phase 4 F-09 | In-memory limiter | hard cap + throttled sweep; single-instance limitation documented | **MITIGATED** |
| P4-6 | Phase 4 F-10 | `server/debug_token.js` | inspected (no references, placeholder secret fallback) and removed | **FIXED** |
| P4-7 | Phase 4 F-11 | Tracked empty `backup.sql`, `.gitignore copia` | inspected and removed, dump patterns ignored | **FIXED** |
| P4-8 | Phase 4 F-13 | Stale `config.test.ts` | the code now matches the test's intent | **FIXED** (server 195 / 195) |
| P4-9 | Phase 4 F-17 | Health endpoint without DB check | `/health/ready` and `/api/health/ready` | **FIXED, TESTED LOCALLY** |
| P4-10 | Phase 5 (new) | 2FA challenge JWT accepted as a full session (F-20) | middleware rejects `purpose` / `scope` tokens, HS256 pinned | **FIXED, TESTED LOCALLY** |
| P4-11 | Phase 4 | Production data compatibility (read-only) | no production DB access; tool and queries prepared | **BLOCKED – owner input** |
| P4-12 | Phase 4 | Browser Back / Forward not tested | tested (see test report) | **TESTED LOCALLY** |
| P4-13 | Phase 4 | NPS respondent screens not re-run | re-run in browser (desktop flow + 390 px) | **TESTED LOCALLY** |
| P4-14 | Phase 4 | Staging environment | plan + cost estimate + approval request | **BLOCKED – needs approval** |
| P4-15 | Phase 4 | DB backup and restore plan verified | procedure verified locally (dump → restore → row counts / checksum); production backup not verified | **PARTIAL** |
| P2-x | Phase 2 | NOT TESTED items: Skip-to-page selector in the editor, NPS settings popover, “Phase 1 demo full submit” | editor items need sign-in | **BLOCKED – needs sign-in** |
| P1-x | Phase 1 | Production-only: validation not live in the deployed build; file upload binary storage not verified; unsaved-changes warning (code only) | production behaviour unknowable without deploy | **OPEN (documented)** |
| Q-1 | Quality | Frontend `tsc` 99 errors, ESLint 68, 2 stale frontend tests | reduced where safe | **15 / 64 / 2 failing (stale)** |
| G-1 | Git | 93 uncommitted paths, nothing pushed | commit plan prepared | **WAITING FOR APPROVAL** |
| D-1 | Deploy | Production deployment | all gates listed in `FINAL_DEPLOYMENT_REPORT.md` | **WAITING FOR APPROVAL / gates unmet** |

Nothing in this table was closed without evidence; see `FINAL_TEST_REPORT.md`, `FINAL_SECURITY_AUDIT.md` and the `evidence/` folder.
