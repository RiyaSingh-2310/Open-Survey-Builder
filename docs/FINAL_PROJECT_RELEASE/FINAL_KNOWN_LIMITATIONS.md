# Known Limitations (end of Phase 5)

## Verification gaps (not defects — evidence is missing)
1. Signed-in editor / Answers / CSV / bulk-delete / NPS-editor / logic-editor checks have not been executed (no signed-in session; the owner must sign in at `http://localhost:8080/login`).
2. Production data compatibility is unknown (no read-only access). Tooling and queries are ready.
3. No staging environment exists; the real Vercel → Railway client-IP chain and the Vercel header configuration are unverified.
4. Production environment variables, volume and backups are not visible from the repository.
5. Frontend CSP is **report-only**; enforcement needs staging data.

## Product / platform limitations (by design or inherited)
6. Jumps are forward-only; question randomization works within one page only; fixed items keep position.
7. The respondent app does not create a browser-history entry per page: the browser Back button leaves the survey (progress is kept; **Start survey** resumes where the respondent stopped).
8. Webhook / automation **execution** does not exist anywhere (UI only). Any future implementation must exclude `terminated` responses deliberately.
9. Rate limiting is in-memory: correct for one API replica only, resets at each deploy.
10. Session JWTs live 24 h and cannot be revoked server-side; response-session tokens live 2 h.
11. Enforce mode rejects an `answers` value that is not a list of `{questionId, value}` (before Phase 4 any shape was stored). Run `monitor` first to find any other consumer.
12. SVG sanitising of branding uploads is regex based.
13. On the public page the first question appears after the response session exists (≈ 1–2 s locally) because the randomization seed is the response id.
14. Local data note: the monitor-mode probe stored a few deliberately malformed bodies in the local database (expected; production must only use monitor briefly).

## Code-quality debt (pre-existing)
15. 15 frontend TypeScript errors remain (component prop / Json typing), 64 ESLint problems (mostly `no-explicit-any`, `react-refresh`), 2 stale frontend tests (`question-inline-editor`, `responses-layout`) that assert outdated wording / a width class.
16. No CI pipeline (`.github` is absent); no `npm audit` was run.
17. Frontend bundle has chunks > 500 kB (pre-existing).
