# Survey Builder – User Guide (with the demo survey)

For people who do not write code. Screenshots are in `docs/demo-screenshots/` and were taken on the local test copy of the app. The same screens are used on the live site once it is updated.

The finished example is called **Survey Builder – Complete Controls Demonstration**. Open it to see every control described below.

## 1. Sign in and find your surveys
1. Open the app and sign in with your email and password (`local-01-login.png`).
2. The **Dashboard** lists your surveys (`local-02-dashboard.png`, `local-03-dashboard.png`). Click one to edit it, or press **New survey** (`local-04-new-survey-menu.png`).
3. Your account must be **approved**; new accounts wait for an administrator.

## 2. Create a survey
1. Press **New survey**. A blank survey opens in the **Edit** tab.
2. Click the title at the top to rename it. Add a description under the title.
3. The **Welcome page** (shown before question 1) and **Thank-you page** (shown after submitting) are edited in the same tab. Change their title, text and button label.

## 3. Add a question
1. Press **Add your first block** or **Insert block here** (or type `/`). A menu opens with a search box (`local-05-block-menu.png`).
2. Pick a type. The demo uses:
   - **Input:** short answer, long answer, email, phone, number, date, time, link (URL)
   - **Choice:** multiple choice (one answer), checkboxes (several), dropdown, multi-select
   - **Scales:** linear scale (1–10, 0–10), star rating
   - **Advanced:** matrix, ranking, file upload, image choices
   - **Content:** headings, text, page break, embed (video), audio
3. Type the question text. The new block appears with its number (`local-06-question-added.png`). Numbers are renumbered automatically on the respondent page when conditional questions appear or disappear.

## 4. Options for choice questions
- Click **Add option** and type the text. Use the bin icon to remove one.
- **Bulk insert options** (block menu) lets you paste one option per line.
- To use pictures, add an image to each option (the demo uses three images for the workplace question).
- For a **matrix**, edit the row labels (statements) and column labels (answers).

## 5. Required, optional and validation
1. Hover over a block and click the **…** button on its left to open **Block options** (`local-07-block-options.png`).
2. Switch **Required** on to force an answer (`local-08-required-on.png`).
3. Text fields also show **Min characters** and **Max characters**; number fields show **Min value** and **Max value** (`local-12-validation-settings.png`, `local-12b-number-validation.png`). Leave a box empty for "no limit".
4. Email, phone and link blocks automatically check the format.
5. Respondents see these messages when they press **Submit Response**, and the survey jumps to the page with the problem.

The same menu has **Delete**, **Duplicate**, **Hide block**, **Conditional logic**, **Bulk insert options** and **Turn into** (change the question type).

## 6. Sections and pages
- Add a **Heading** block for each section title (Section A, B, …).
- Add a **Page break** block between sections. Each part between page breaks becomes one page with **Next / Previous** buttons.
- A progress bar is set in the survey appearance settings (the demo shows it at the bottom).

## 7. Conditional logic (show or hide questions)
1. Block menu → **Conditional logic**.
2. Under **WHEN** choose another question, a condition (for example *is any of*, *is greater than*) and a value. **Add condition** adds more.
3. With two or more conditions choose **All** (AND) or **Any** (OR).
4. Under **THEN** choose **Show block** (or **Hide block**) and pick the target block (`local-32-logic-panel-rule3.png`).
5. A block that is shown by a rule stays hidden until the rule is true.

Important details:
- A rule cannot use its own question as the WHEN or the target, so put the rule on a different question near the ones involved. The demo does this and lists every rule in `DEMO_SURVEY_SPECIFICATION.md`.
- "Is greater than / at least / less than / at most" work on **Number** questions and compare the number typed.
- Logic is not available on hidden-field or content blocks.

### "End the survey" (termination)
There is no real end-survey action. To imitate it, add a text block with your message, show it when the answer is "No", and hide the remaining questions (demo Rule 5, `local-28-respondent-rule5-consent-no.png`). The respondent can still press Submit, so tell them to close the page.

## 8. Not available / not working yet
- Calculated values and the **Calculate** and **Disable completion** logic actions can be set up but do nothing for respondents.
- Question randomization.
- A dedicated NPS block (use a 0–10 linear scale).
- Real "terminate survey".

## 9. Hidden fields
A **Hidden field** block stores a value with the response but is never shown. Give it a **key** (for example `source`) and a default. If the survey link ends with `?source=newsletter`, that value is stored instead. Hidden fields work after the local fixes are deployed.

## 10. Save, share, publish
1. Press **Save** often – edits are not saved automatically and are lost if you reload.
2. **Share** shows the **public link**. Publishing creates the link; anyone with it can answer.
3. The respondent link looks like `/p/<code>` (demo: `/p/XN7NMn54-sw` on the local copy).

## 11. What a respondent sees
Welcome page (`local-20-respondent-welcome.png`) → pages with questions (`local-22…`, `local-24…`, `local-25…`, `local-26…`) → **Submit Response** → thank-you page (`local-30-respondent-thank-you.png`). Answers are kept in the browser so a reload does not lose them.

## 12. See the results
Open the survey → **Answers** tab (`local-31-answers-tab.png`):
- **Summary:** views, starts, submissions, conversion.
- **Submissions:** one row per response with the answers; **Export CSV** downloads them.

## 13. Tips
- Test with your own public link before sharing it; submit a test answer and check the Answers tab.
- The server accepts about 30 respondent actions per five minutes from one internet address; many test runs from one computer can show "Too many requests" for a few minutes.
- Use only controlled test submissions; never send test links to real customers.
