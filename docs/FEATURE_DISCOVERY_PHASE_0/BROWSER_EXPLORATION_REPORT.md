# Browser Exploration Report

## Scope and honesty statement

| Environment | Authenticated? | What was done |
|---|---|---|
| **Local** `http://localhost:8080` | Yes — a **throw-away local account** that was created in the local database during the previous task (not one of the two accounts named in the Phase 0 request; its password is not recorded anywhere in the docs) | Read-only walk-through of the dashboard, editor menus, block options, logic panel, settings, share panel, answers view. An already-existing local demo survey (from the previous task) was used. |
| **Production** `https://open-survey-builder.vercel.app/` | **No** | Landing page and the login redirect only. |

**Why production was not explored in depth:** the Phase 0 message says to "use the credentials supplied by the user through the appropriate secure login interface", but no credentials were supplied in the conversation and the production tab had no stored session. Nothing was guessed, reused from other environments, or typed into forms. The admin account was not used (no admin-only access was necessary). Everything below about production's authenticated UI is therefore **NOT VERIFIED**; production behaviour is inferred from the byte-identical frontend build (see `LOCAL_VS_PRODUCTION_AUDIT.md`).

**Safety:** in Phase 0 no survey was created, published, deleted, saved, or answered; no response was submitted; no setting was changed. Menus and panels were opened and closed; a page reload was used to dismiss a stuck popover. Screenshots 14–18 were captured in the previous task (local demo survey, working-tree code); they are re-used here and labelled as such. No password or token appears in any screenshot; the sidebar shows only the truncated email of the throw-away local demo account.

## Walkthrough checklist

| # | Step requested | Local | Production | Notes |
|---|---|---|---|---|
| 1 | Login | PASS (local account) | login page loads, **sign-in NOT performed** | Production redirects `/dashboard` → `/login` with the toast "Authentication Required". |
| 2 | Dashboard | PASS | NOT VERIFIED | Sidebar: search, **New survey**, Workspace, Projects; the main pane lists surveys. |
| 3 | Create-survey screen | Observed the **New survey** button only — **not clicked** (it would create a record) | NOT VERIFIED | Source shows it POSTs immediately. |
| 4 | Editor | PASS (existing demo survey) | NOT VERIFIED | Tabs: Edit · Settings · Answers · Recordings. |
| 5 | Add question | Insert-block menu opened and scrolled (screenshots 05, 06); no block inserted | NOT VERIFIED | |
| 6 | Change question type | "Turn into" submenu opened (Text / Contact / Numeric / Date & Time groups) — not applied | NOT VERIFIED | Options are limited to compatible families. |
| 7 | Edit answer options | Dropdown options visible with A/B labels, delete buttons, "Add option", **Bulk insert options** menu entry | NOT VERIFIED | Bulk dialog exercised in the previous task. |
| 8 | Question settings | Block options popover: Required toggle, Delete, Duplicate, Hide block, Conditional logic, Bulk insert options, Turn into | NOT VERIFIED | |
| 9 | Survey logic | Conditional-logic panel viewed (WHEN conditions with AND/OR, THEN actions) | NOT VERIFIED | Screenshot 09 is from the previous task. |
| 10 | Preview | **No Preview exists** in the editor (no button; `PreviewTab` unused). Respondent view was only seen through the published public link in the previous task | – | |
| 11 | Save | Header **Save** button visible with "Saved N minutes ago"; **not clicked** | NOT VERIFIED | Manual save (autosave disabled). |
| 12 | Publish | Share popover: **Public Status** switch (on), Team Sharing, Public Link; not toggled | NOT VERIFIED | |
| 13 | View responses | Answers tab (Summary / Submissions) — previous task screenshot | NOT VERIFIED | |

## UI observations

- **Dashboard / Editor chrome:** left sidebar with survey search, New survey, folders ("Workspace") and "Projects (n)"; top bar with breadcrumb, save status, Save, Share and avatar. Editor is a Notion/Typeform-style vertical list of blocks with hover handles (⋯ options, + insert, ⠿ drag).
- **Insert menu** ("Insert block — type to search or use arrow keys", with a search box and a `/` shortcut hint): group headings seen in the screenshots are **Input** (Short answer, Long answer, Number, Email, Phone number, Link, …) and **Advanced** (File upload, Signature, Hidden field, …), with Linear scale / Ranking / Matrix in a group between them. The full list of 36 blocks comes from `src/features/survey-editor/lib/editor-blocks.ts` (source, not all seen on screen). Payment and reCAPTCHA are flagged unavailable by the capabilities endpoint.
- **Settings tab** opens on a "Form theme" card (colours, typography, layout width, progress behaviour) with a bottom bar "All changes saved / Save settings". Further down (screenshot 11) are the **Hidden fields** card ("Add hidden fields to capture values from the public form URL without showing them to respondents") and the **Computed fields** card; the Automation-rules card is below them (source: `SettingsWorkspace.tsx`, `AutomationRulesCard.tsx`). The editor also shows Hidden-field and Calculated-field blocks inline (dashed cards, `Key: source`, `balance_score`).
- **Questions are numbered** by display order (fix from a previous task).

## Issues observed

1. HEAD/production only (inferred from identical build, observed in `p0-local-18…` which was captured **before** the previous task's fix): system blocks (hidden/calculated fields) appear to respondents as error text.
2. The conditional-logic panel does not let a question use itself as the condition or the target (by design in `QuestionConditionalLogic.tsx`).
3. A popover/menu occasionally stays open after Escape (Block options → Turn into); a reload cleared it.
4. Production: first navigation to `/dashboard` timed out once (ERR_TIMED_OUT) and succeeded on retry — transient, cause unknown.
5. No in-editor preview — authors must publish a survey to see the respondent view.

## Screenshots

All under `docs/FEATURE_DISCOVERY_PHASE_0/screenshots/`.

| File | Environment | Shows | Captured |
|---|---|---|---|
| `p0-prod-01-landing.png` | production | public landing page | Phase 0 |
| `p0-prod-02-login-redirect.png` | production | login page after redirect, "Authentication Required" | Phase 0 |
| `p0-local-02-dashboard.png` | local | dashboard | Phase 0 |
| `p0-local-03-editor-top.png` | local | editor, top of the demo survey | Phase 0 |
| `p0-local-05-insert-block-menu.png` | local | insert-block menu | Phase 0 |
| `p0-local-06-insert-menu-advanced.png` | local | advanced controls part of the insert menu | Phase 0 |
| `p0-local-08-block-options-turn-into.png` | local | Block options + Turn into submenu | Phase 0 |
| `p0-local-09-conditional-logic-panel.png` | local | conditional-logic panel | previous task (working tree) |
| `p0-local-10-settings-tab.png` | local | Settings tab | Phase 0 |
| `p0-local-11-settings-hidden-computed-automation.png` | local | Hidden fields / Computed fields / Automation cards | Phase 0 |
| `p0-local-12-share-publish-panel.png` | local | Share panel with Public Status, public link | Phase 0 |
| `p0-local-13-answers-tab.png` | local | Answers tab | previous task |
| `p0-local-14-respondent-welcome.png` | local | respondent welcome screen | previous task |
| `p0-local-15-respondent-matrix.png` | local | matrix question | previous task |
| `p0-local-16-respondent-ranking.png` | local | ranking question | previous task |
| `p0-local-17-respondent-image-options.png` | local | choices with images | previous task |
| `p0-local-18-respondent-system-block-text-HEAD-behaviour.png` | local | respondent page showing the "cannot be answered" text for system blocks (HEAD behaviour, captured before the fix) | previous task |

Screenshot numbers 01, 04 and 07 are intentionally absent from the folder (they were not copied in; numbering follows capture order).
