# Final Feature Test Matrix — Open Survey Builder

**Date:** 2026-12-17  
**Legend:** PASS = executed & verified · FAIL = executed & broken · BLOCKED = cannot run without external dependency · NOT RUN = intentionally skipped this session

---

## Automated suites (this session)

| Suite | Result |
|-------|--------|
| Frontend `npm test` | **123/123 PASS** (53 files) |
| Backend `npm test` | **100/100 PASS** (32 files) |
| Frontend `npm run build` | **PASS** |
| Backend `npm run build` (`tsc`) | **PASS** |

---

## Feature matrix

| Module / Feature | Automated | Manual / API | Status | Notes |
|------------------|-----------|--------------|--------|-------|
| Register / login / approval gate | Auth tests | Prior E2E audit | **PASS** | First user admin; others pending |
| Change password | Auth tests | — | **PASS** | |
| Password reset request API | Auth + capability gate | — | **PASS** | No email without SMTP (**BLOCKED** delivery) |
| Account export / delete | Capability-gated controllers | — | **PASS** (code+tests) | Requires confirm password |
| Google OAuth | Capability false | — | **BLOCKED** | Not implemented; UI disabled |
| 2FA | Capability false | — | **BLOCKED** | Not implemented |
| Survey CRUD / duplicate / publish | Ownership + revision tests | Prior E2E | **PASS** | |
| Revision restore preserves publish | survey-revisions | — | **PASS** | Phase 2 |
| Password-protected public forms | password-gate | Prior E2E | **PASS** | |
| Closed form / max submissions | form-access + controller wiring | — | **PASS** (unit/API) | Enforced on session/submit; public shell shows closed |
| Themes/appearance on public form | appearance tests + PublicSurvey wiring | — | **PASS** | Appearance/branding passed to layout |
| Likert defaults / option normalize | question-normalization | — | **PASS** | Phase 2 |
| Matrix / ranking / file / signature mapping | normalization + answer-values | — | **PASS** | Phase 2 |
| Image/video/audio content blocks | QuestionRenderer | — | **PASS** (code) | Uses `media` or `mediaUrl` |
| Page breaks → multi-page navigation | PublicSurvey | — | **PASS** (code) | Next/Previous paging |
| Legacy conditional logic | expression-runtime + visibility | — | **PASS** | |
| Advanced show/hide logic | question-visibility tests | — | **PASS** | |
| Response submit + MySQL persist | Prior prod audit + respond tests | Prod previously | **PASS*** | *Live prod not re-probed this session |
| Answers summary / orphan handling | ResponsesProcessor | — | **PASS** | Phase 2 |
| CSV export | CSVExporter unit paths | Click download | **PASS** (unit) / **NOT RUN** (browser download) |
| Insights track + dashboard panel | insights tests + FE wiring | — | **PASS** | Public track + Answers FormInsightsPanel |
| Notifications on submit | survey-notifications + wired submit | SMTP | **PASS** (code) / **BLOCKED** (delivery) |
| Retention cleanup job | retention-cleanup + scheduled in index | — | **PASS** | Hourly after boot |
| Recordings upload validation | recordings.flow | Capture UX | **PASS** (API) / **NOT RUN** (browser media) |
| Teams invite/accept/roles | team tests | Invitee browser | **PASS** (API) / **NOT RUN** (full invitee UI) |
| Custom domain API routes | custom-domains helpers + routes mounted | DNS | **PASS** (API mounted) / **BLOCKED** (real DNS/SSL) |
| Payment / reCAPTCHA | Capability-gated stubs | Providers | **BLOCKED** | Local stubs only |
| Authenticated survey/folder delete | — | Policy skip on prod | **NOT RUN** | Use disposable env |
| Live production MySQL CLI | — | No docker/creds | **BLOCKED** | |
| Responsive UI | Prior audit | — | **PASS** (prior) / **NOT RUN** (this session browser) |

---

## Counts (this finalization pass)

| Status | Count |
|--------|------:|
| PASS (automated this session) | **223** (FE 123 + BE 100) |
| PASS (builds) | **2** |
| FAIL | **0** |
| BLOCKED (external) | **6** (Google, 2FA, SMTP delivery, payment, reCAPTCHA, live DNS/MySQL CLI) |
| NOT RUN | **4** (browser CSV/media/invitee/prod deletes) |

Do not treat prior production audit rows as re-executed unless noted.
