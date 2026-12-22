# UI/UX Fix Report

- **Insert block:** only the "Insert block here" pill is a button now; divider lines and surrounding space are inert (`EditorInsertGuide`). Inserting blocks is unchanged, and a new block is scrolled into view inside the canvas.
- **White space / page jumps:** root cause was `scrollIntoView` (Settings `#account` link) scrolling the `overflow-hidden` app shell (117px offset, brand cut off, blank strip at the bottom). Fixed by scrolling only the editor canvas (`editor-scroll.ts`) and using `overflow-clip` on the shell containers.
- **Sidebar:** order is Dashboard, Search surveys, New survey, then Projects. The Settings item is removed from the editor sidebar (Settings page, route and "Profile Settings" in the account menu are unchanged; the Admin sidebar keeps its Settings item).
- **Projects list:** the only scroll area in the sidebar, so brand, actions and account block stay fixed. The open project has a stronger highlight (accent bar, `aria-current`) and is scrolled into view.
- **Title/description:** no border or ring when idle, a subtle border only on focus (1px transparent border, so no layout shift). Other inputs are untouched.
- **Tests (local servers, Chrome via Playwright):** new UI script 32/32 at 1440, 768 and 390 px (24 projects: dropdown/separator clicks, insert, editor and Settings scrolling, `#account` link, sidebar scroll, borders, Dashboard/Search, overflow, console). Earlier suites: project drag-and-drop 39/39 (desktop and touch), dashboard/export script 31/31, admin script all pass except one stale check (see below).
- **Automated:** vitest 92 files / 429 tests pass; server 42 files / 222 tests pass; `tsc` (app and server) clean; ESLint 0 errors / 17 existing warnings; `vite build` succeeds; `npm audit --omit=dev` 0 vulnerabilities.
- **Known issue:** my admin script's "table lists every user" check (A8) expects all users on one page, but the admin table shows 25 per page by design; this is a stale script expectation, not a UI defect. Not tested against production.

## Production verification (2026-12-22, commit `bb1b181`)
- **Git:** `bb1b181` is on `origin/main`. **Vercel:** production deployment `dpl_Dqmw7t3CA7u14HJm2NcYLTqTWD2w` is Ready, created 14:36:27 IST (6 s after the commit), aliased to `open-survey-builder.vercel.app`. The deployment metadata doesn't list a commit SHA, so I matched the build instead: production serves `index-C9mmS46a.js` and `Editor-CVoSt0uS.js`, the same content-hashed filenames as my local build, and the `Editor` chunk's SHA-1 is identical to the local one.
- **Tested read-only on production** (existing QA session, existing survey, small 926x548 viewport):
  - Clicking the left and right divider lines did not open the dropdown; clicking the button opened it. I closed it without choosing a block.
  - Title and description have no border when idle and a border on focus; the title border goes away when focus moves to the description.
  - At the end of the editor the canvas gap was 32 px, the page and app shell stayed at scroll 0, and the shell filled the viewport.
  - The project list scrolled by 71 of 71 px while the brand and Dashboard stayed put.
  - Settings scrolled to the end and back to the top (8890 px), with the same shell checks.
  - Dashboard navigation opened `/dashboard` with the item marked current.
  - Search filtered the list to the two matches for "Demo".
  - Console errors: 0. Failed requests (4xx/5xx): 0 of 29 API calls. Horizontal overflow: 0.
- **Not done on production:** inserting a block, creating a survey or editing text, because that would change real data. Those flows passed in the local run (report above).
- **Test note:** the embedded browser doesn't hold OS focus, so `:focus-visible` never matched until I enabled CDP focus emulation (since turned off). It's an artifact of the test browser, not an app bug.

## Admin panel update
- **Dashboard** (`/dashboard`, admins): KPI overview and a Recent Users card with exactly 5 accounts and a "View All Users" button to `/admin`. Admins are no longer redirected away from it, and sign-in now lands there.
- **Admin** (`/admin`): pending access requests and the full All users list with the existing search, status filter, pagination and approve/deny confirmation.
- **Settings** (`/settings`): a page of its own, linked from the admin sidebar. "Profile Settings" in the account menus and the old `/profile` route go there. No popup.
- **Account menu**: the initials avatar now sits at the top of the sidebar (brand row) as well as at the bottom. It opens Profile Settings, Admin Panel (admins only) and Log out.
- **Two-factor toggle**: it works in both directions. Turning it off asks for your password and an authenticator or recovery code in a confirmation dialog, which the server still verifies. The switch flips off straight away on success. Switching it off during setup cancels the setup.
- No API, permission or schema changes. Verified locally with Playwright (desktop and 390 px) against a local admin and a local member account. Production was not tested.
