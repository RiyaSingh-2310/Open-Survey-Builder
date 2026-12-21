# Survey Builder Feature Inventory

## How to read this document

**Statuses** — PASS · PARTIALLY IMPLEMENTED · UI ONLY · BACKEND ONLY · NOT IMPLEMENTED · NOT VERIFIED.

**Evidence level** (a visible button was never treated as proof):
- **B** = exercised in a real browser on `localhost:8080` (editor authoring and/or respondent view). These sessions happened in the previous task (a local demo survey in the local database) and in Phase 0 (read-only clicking through menus/panels). Nothing was exercised on production (no login available).
- **C** = read in source code only.
- **D** = database / command check.

**HEAD vs working tree.** Production = commit `72b8fd0` (HEAD). `localhost:8080` = HEAD + 9 uncommitted modified files. The **Status column describes HEAD (what production runs)**. Where the working tree differs, the last column says so ("WT:").

"Backend connected" means the data is saved through `PUT /surveys/:id` (the survey JSON) and read back on the public page. There are no per-question endpoints (see `API_AND_DATABASE_FLOW.md`).

How to access (editor): Dashboard → **New survey** (creates a survey immediately) → open survey → in the editor click the **+** between blocks or type `/` → pick a block; click a block's **⋯ (Block options)** for Required, Turn into, Logic, etc.; **Save** in the header.

## 1. Basic controls

| Feature | In UI | In source | Backend | Status | Evidence | Limitations / notes |
|---|---|---|---|---|---|---|
| Short text | yes (Insert → Short text) | `blockType shortText`, `inputType text`; `QuestionRenderer` text input | yes | **PASS** | B | |
| Long text | yes | `longText`, textarea | yes | **PASS** | B | |
| Radio / single choice | yes (Multiple choice) | `MultipleChoiceRenderer` (radio) | yes | **PASS** | B | Bulk Insert options dialog exists (B). "Other" free-text option not found. |
| Checkboxes | yes | `CheckboxesRenderer` | yes | **PASS** | B | |
| Dropdown | yes | native `<select>` renderer | yes | **PASS** | B | Not searchable. |
| Multi-select | yes (Insert → Multi-select) | same checkbox renderer as Checkboxes | yes | **PASS** | B | Visually identical to Checkboxes (no dropdown-style multi-select). |
| Number | yes | `inputType number`; letters rejected by the input | yes | **PASS** | B | No min/max at HEAD. WT: min/max value validation on Submit. |
| Email | yes | `inputType email` (HTML input only) | yes | **PARTIALLY IMPLEMENTED** | B (renders) / C | HEAD: no format validation, server accepts anything. WT: regex check on Submit. |
| Phone | yes | `inputType tel` | yes | **PARTIALLY IMPLEMENTED** | B / C | Same as email; no country/format masking. |
| Date | yes | `inputType date` native picker | yes | **NOT VERIFIED** | C | Renders; value capture/submission not exercised. |
| Time | yes | `inputType time` | yes | **NOT VERIFIED** | C | Same. |
| URL / Link | yes (Insert → Link) | `inputType url` | yes | **PARTIALLY IMPLEMENTED** | B / C | Same as email. |

## 2. Advanced controls

| Feature | In UI | In source | Backend | Status | Evidence | Limitations / notes |
|---|---|---|---|---|---|---|
| Linear scale | yes (likert 5/7/10) | `QuestionRenderer` scale buttons | yes | **PASS** | B | Labels configurable. |
| Rating | yes (stars) | rating renderer | yes | **PASS** | B | |
| NPS | **no dedicated block** | – | – | **NOT IMPLEMENTED** | C | Can be emulated with a 0–10 linear scale; no NPS scoring/categories. |
| Matrix / grid | yes | `MatrixQuestionRenderer` | yes | **PASS** | B | Rows/columns authoring UI not individually verified (rows/columns present in demo data). |
| Ranking | yes | `RankingQuestionRenderer` — up/down buttons | yes | **PASS** | B | No drag-and-drop for respondents. |
| File upload | yes | `FileUploadQuestionRenderer`; file stored as base64 `dataUrl` in the answer JSON | yes | **PASS** (attach) | B | Limits 2 MB/file, 6 MB total; no virus scan; stored inside DB JSON, not as files. Download/preview of uploaded files in Responses view **NOT VERIFIED**. |
| Image selection (choice with images) | partial | option `media` rendered by choice renderers | yes | **PARTIALLY IMPLEMENTED** | B (render) / C | Renders when options carry images; no dedicated "Picture choice" block and **no authoring UI to attach an image to an option was found**. Demo used data set outside the UI. |
| Image block | yes (Insert → Image) | `QuestionRenderer` image | – | **PARTIALLY IMPLEMENTED** | C | Editor "upload" calls `URL.createObjectURL(file)` → a temporary `blob:` URL is saved in the survey (`src/features/survey-editor/hooks/useQuestionMedia.ts:9`). Such a URL only works in the author's own browser session; respondents and later sessions cannot load it. **Needs browser confirmation.** |
| Video block | yes | same hook | – | **PARTIALLY IMPLEMENTED** | C | Same limitation as Image. |
| Audio block | yes | renderer reads `mediaUrl` or `media.url` | – | **PARTIALLY IMPLEMENTED** | B (renders with `mediaUrl`) / C | The editor's URL field writes `embedUrl` (`QuestionInlineEditor.tsx` ~L440–575), but the audio renderer does not read `embedUrl` → a URL typed in the UI probably shows "Audio media has not been configured". **Needs browser confirmation.** |
| Embed block | yes | iframe from `embedUrl` | – | **PARTIALLY IMPLEMENTED** | B (iframe renders) | Remote content not verified; iframe allow-list/sandbox not reviewed. |
| Signature | yes | canvas signature renderer | yes | **NOT VERIFIED** | C | |
| Payment | listed but disabled | capability flag `payment` unavailable | – | **NOT IMPLEMENTED** | B / D | `/api/system/capabilities` reports unavailable. |
| reCAPTCHA | listed but disabled | capability `recaptcha` unavailable | – | **NOT IMPLEMENTED** | B / D | Same. |
| Hidden field | yes (block + Settings → Hidden fields card) | `hiddenField` block | – | **UI ONLY** | B | HEAD: block is **shown to respondents** as "This question type cannot be answered in the current build." and values are never captured. WT: hidden from respondents, URL params saved to `metadata.hiddenFields`. |
| Calculated field | yes (block + Settings → Computed fields card) | `computed-fields.ts` | – | **UI ONLY** | B / C | HEAD: shown as error text; library runs only in tests (no runtime caller). WT: hidden, still not computed. |

## 3. Survey functionality

| Feature | In UI | In source | Backend | Status | Evidence | Limitations / notes |
|---|---|---|---|---|---|---|
| Welcome screen | yes (Welcome block) | `welcomeEnabled` + text columns | yes | **PASS** | B | |
| Section headings (H1/H2/H3, Title) | yes | content blocks | yes | **PARTIALLY IMPLEMENTED** | B (H1) / C | H1 verified; H2, H3 and Title rendering not individually verified. |
| Text / description block | yes | `textBlock` | yes | **PASS** | B | |
| Label block | yes | `label` | yes | **NOT VERIFIED** | C | |
| Divider | yes | `divider` | yes | **NOT VERIFIED** | C | |
| Page break (multi-page) | yes | `pageBreak` splits pages | yes | **PASS** | B | |
| Thank-you screen | yes | `thankYou*` columns, `redirectUrl` | yes | **PASS** | B | Redirect after submit not exercised. |
| Required / optional | yes (Block options → Required) | `isRequired`; `getFirstValidationError` | client only | **PASS** | B | Enforced only in the browser; server does not re-check. |
| Validation rules | yes (Block options → Min/Max, etc.) | working tree only | client only | **NOT IMPLEMENTED** at HEAD | B (WT) / C | HEAD has required-only. WT adds length/value/format validation. Not applied on the server in either case. |
| Conditional logic (show / hide) | yes | `question-visibility.ts` | yes | **PASS** | B | Rule must be stored on a third question (a question cannot target itself). WT adds numeric operators. |
| AND / OR across conditions | yes (match all / any) | `QuestionLogic.match` | yes | **PASS** | B | Fixed in commit `753f5a9`. |
| Skip / jump logic | action exists | `jump_to_page` defined | – | **UI ONLY** | C | No runtime executes it. |
| Other actions (require answer, calculate, disable completion) | yes | defined in types | – | **UI ONLY** | C | Only `show_block` / `hide_block` are executed. |
| Survey automation rules | yes (Settings → Automation rules card) | `automation-rules.ts` | saved (`automationRules` column) | **UI ONLY** | B / C | No runtime import outside tests (`rg evaluateAutomationRules`). |
| Termination / screen-out logic | no | – | – | **NOT IMPLEMENTED** | C | |
| Randomization (question or option order) | no | – | – | **NOT IMPLEMENTED** | C | No shuffle setting found. |
| Progress indicator | yes (Settings → Progress bar, top/bottom) | `PublicSurveyProgressBar` | yes | **PASS** | B | |
| Navigation (Next/Previous, back) | yes | `PublicSurvey` pages | – | **PASS** | B | `autoJumpSingleQuestionPages` toggle is **UI ONLY**. |
| Draft saving for respondents | toggle `saveLocalDraft` | localStorage draft always used | – | **PARTIALLY IMPLEMENTED** | C | Toggle appears unused. |
| Preview inside editor | no | `PreviewTab` component unused; `?preview=true` ignored | – | **NOT IMPLEMENTED** | C | The only way to see the respondent view is to publish and open `/p/:code`; opening it also creates a draft response. |
| Publishing | yes (Share → Public Status) | `updateSurvey` → `publicCode` | yes | **PASS** | B (local) | Local only; production not exercised. |
| Public link / share / embed | yes | `ShareSurveyButton`, share metadata | yes | **PARTIALLY IMPLEMENTED** | B / C | Link works locally; embed snippet and social metadata not verified. |
| Appearance / theming | yes (Settings → Appearance live preview) | `appearance` JSON | yes | **PASS** | B | |
| Branding, SEO, custom head code | yes | `branding, seo` | yes | **NOT VERIFIED** | C | |
| Password protection, close date, max submissions, duplicate protection | yes (Settings → Access) | `public-form-access.ts` | yes | **NOT VERIFIED** | C | Server tests exist in `server/tests/`. |
| Response submission | yes | `submitResponse` | yes | **PASS** | B / D | Stored in `SurveyResponse.answers` (13 rows locally). |
| Response management: Summary / Submissions views | yes | `AnswersTab`, insights | yes | **PASS** | B | |
| Response export (CSV), deletion | yes | `CSVExporter`, `deleteResponses` | yes | **NOT VERIFIED** | C | Not exercised (deletion forbidden in Phase 0). |
| Partial submissions | yes | `partial-submissions.ts` | yes | **NOT VERIFIED** | C | |
| Email notifications | yes | `survey-notifications.ts`, nodemailer | needs SMTP | **NOT VERIFIED** | C | |
| Recording (screen/audio/video) | yes | `recordings` endpoints | yes | **NOT VERIFIED** | C | |
| Version history | yes | `survey-revisions.ts` | yes | **PARTIALLY IMPLEMENTED** | D | 54 revision rows exist, UI dialog not opened. |
| Teams / invitations / custom domains | yes | `team.ts`, `custom-domains.ts` | yes | **NOT VERIFIED** | C | |
| Authentication: email+password, admin approval | yes | `auth.ts` | yes | **PASS** | B (local) | Production login not exercised. |
| 2FA (TOTP) | yes | `auth.ts` | yes | **NOT VERIFIED** | C | |
| Google sign-in | button gated | capability `googleAuth` | – | **NOT IMPLEMENTED** | D | Unavailable per capabilities. |
| Password reset | gated | needs SMTP | – | **NOT VERIFIED** | C / D | Capability flag controls it. |
| Autosave | not enabled | `useSmartAutoSave` exists, `autoSaveEnabled:false` | – | **NOT IMPLEMENTED** (disabled) | C | Edits are saved only with the Save button. |

## 4. Summary counts (inventory rows above)

66 rows: PASS 26 · PARTIALLY IMPLEMENTED 12 · UI ONLY 5 · NOT IMPLEMENTED 9 · NOT VERIFIED 14 · BACKEND ONLY 0

## 5. Things that look available but are not (high-risk for demos)

1. Hidden field and Calculated field blocks (HEAD) show an error message to respondents.
2. Jump/skip logic, "require answer", "calculate", "disable completion", Automation rules — configurable, never executed.
3. Image and video **upload** in the editor likely produces unusable `blob:` URLs. (source-level finding)
4. Audio URL typed in the editor is likely ignored by the audio renderer. (source-level finding)
5. Email/phone/URL/min/max validation does not exist in production and never exists on the server.
6. No Preview; opening the public link creates response sessions.
7. "New survey" creates a database record immediately; leaving without Save loses edits.
