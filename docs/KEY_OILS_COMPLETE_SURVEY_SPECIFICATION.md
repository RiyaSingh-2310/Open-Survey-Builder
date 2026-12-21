# Key Oils – Customer Experience & Product Feedback Survey
## Master Specification (source of truth for the live build)

Status: **Specification v1.0 – written before any editor work.**
Audience: survey owner (Key Oils), builder/QA.
Rule for this document: every control, rule and message below must be implemented in the live Open Survey Builder exactly as written, **or** be recorded in section 14 as unsupported / emulated. No result in this document is a test result; results are reported separately after execution.

> Content assumptions (confirm with Key Oils before publishing broadly): the product categories, channels,
> purchase frequencies and complaint reasons below are illustrative, realistic edible-oil market options.
> They are not taken from any Key Oils internal data. No Key Oils logo or brand colour palette was supplied in
> the repository (`public/` contains only `favicon.ico`, `placeholder.svg`, `robots.txt`), so none is invented
> as "official" – see section 11.

---

## 1. Company introduction
Key Oils is an edible-oil brand sold to households, food businesses and resellers through online, retail
and distributor channels. This survey collects structured feedback on purchase behaviour, channel
experience, delivery, product quality and loyalty so the team can prioritise product and service improvements.

## 2. Title and description
- **Title:** Key Oils – Customer Experience & Product Feedback Survey
- **Description (shown on welcome screen):** Tell us how Key Oils products and service are working for you.
  Your answers help us improve quality, availability and delivery.

## 3. Objectives
1. Measure overall satisfaction and likelihood to recommend among Key Oils purchasers.
2. Identify which channel (online / retail / distributor) has the weakest experience.
3. Quantify delivery problems and their types.
4. Understand what drives purchase decisions (attribute ratings + ranking).
5. Measure awareness and barriers among non-purchasers.
6. Capture optional follow-up contact details with explicit consent.

## 4. Target respondents
Adults (18+) who buy cooking oil for a household or business, or resell it. Out of target: under 18, people who
never buy cooking oil. Existing Key Oils purchasers and non-purchasers are both in scope (different paths).

## 5. Estimated completion time
Purchasers: 7–9 minutes. Non-purchasers: 3–4 minutes. Terminated respondents: under 1 minute.

## 6. Consent statement (shown above KO-C1)
"This survey is run by Key Oils. Participation is voluntary and you can stop at any time. We will use your
answers only to improve our products and service and will report them in aggregate. Optional contact details,
if you give them, are used only to follow up on your feedback. By choosing 'I agree' you confirm you are 18 or
older and consent to take part."

---

## 7. Questionnaire

Legend – Builder type is the Open Survey Builder block used. **R** = required, **O** = optional.
Visibility column: `default` = visible unless hidden by logic; `hidden→` = starts hidden and is revealed by a rule
(show-block targets start hidden in this builder). Pages are separated by Page-break blocks (PB).

### Page 1 – Welcome, consent
| ID | Builder type | Text / content | Options | R/O | Visibility |
|---|---|---|---|---|---|
| KO-W | Welcome screen (survey welcome fields) | Title "Help us make Key Oils better"; message "This survey takes about 7–9 minutes."; instructions "Answer honestly – there are no right or wrong answers."; button "Start survey" | – | – | first screen |
| KO-H1 | Title/heading block | "Key Oils – Customer Experience & Product Feedback Survey" | – | – | default |
| KO-I1 | Text block (descriptive) | Purpose, estimated time (section 5), how data is used | – | – | default |
| KO-I2 | Divider | – | – | – | default |
| KO-HF1 | Hidden field `source` | default value `web` (overridable by `?source=` query) | – | – | never shown |
| KO-HF2 | Hidden field `campaign` | default value `cx-feedback` | – | – | never shown |
| KO-CF1 | Calculated field `csat_points` | numeric, initial 0 (scoring, section 9) | – | – | never shown |
| KO-C0 | Text block | consent statement (section 6) | – | – | default |
| KO-C1 | Multiple choice (radio) | "Do you agree to take part in this survey?" | I agree / I do not agree | R | default |
| KO-T1 | Text block (end message A) | "Thank you for your time. Because you did not agree to take part, we cannot continue. No answers have been collected beyond this choice. Please press Submit to close." | – | – | hidden→ |
| PB1 | Page break | – | – | – | hidden→ if C1 = "I do not agree" |

### Page 2 – Screening
| ID | Type | Text | Options | R/O | Visibility |
|---|---|---|---|---|---|
| KO-H2 | Heading 2 | "A. About you" | – | – | hidden→ (eligible after consent) |
| KO-S1 | Radio | "Are you 18 years of age or older?" | Yes / No | R | hidden→ |
| KO-S2 | Dropdown | "Which best describes how you buy cooking oil?" | I buy for my household / I buy for a restaurant, café or caterer / I buy to resell (shop or distributor) / I buy for an institution (hostel, canteen, hospital) / I never buy cooking oil | R | hidden→ |
| KO-S3 | Radio | "Have you purchased any Key Oils product in the last 12 months?" | Yes / No / Not sure | R | hidden→ |
| KO-T2 | Text block (end message B – failed eligibility) | "Thank you. This survey is only for adults aged 18 or over, so we cannot continue. Please press Submit to close." | – | – | hidden→ |
| KO-T3 | Text block (end message C – outside target) | "Thank you. This survey is for people who buy cooking oil, so we cannot continue. Please press Submit to close." | – | – | hidden→ |
| PB2 | Page break | – | – | – | hidden→ |

### Page 3 – Purchase profile (purchasers: KO-S3 = Yes) – group **G-PURCHASE**
| ID | Type | Text | Options / settings | R/O |
|---|---|---|---|---|
| KO-H3 | Heading 2 | "B. Your Key Oils purchase experience" | – | – |
| KO-P1 | Checkboxes | "Which Key Oils products have you bought in the last 12 months? (Select up to 3)" | Sunflower oil / Mustard oil / Groundnut oil / Olive oil / Rice bran oil / Blended vegetable oil; **Other** enabled; max selections 3 | R |
| KO-P2 | Dropdown | "How often do you buy Key Oils products?" | Weekly / Every 2 weeks / Monthly / Every 2–3 months / Less often | R |
| KO-P3 | Radio | "Where do you usually buy Key Oils products?" | Online (website or app) / Retail store / Distributor or wholesaler | R |
| KO-P4 | Multi-select | "Which of these influenced your choice of Key Oils? (Select all that apply)" | Price / Taste and aroma / Health claims / Brand trust / Recommendation from family or friends / Availability near me / Packaging size | O |
| KO-P5 | Date | "When did you last buy Key Oils?" | date | O |
| KO-RT1..RT3 | Hidden-field **routing carriers** `route_retail`, `route_distributor`, `route_reco` (see 8.2) | – | – | – |

### Page 4 – Channel branches and delivery
**G-ONLINE** (shown when KO-P3 = Online)
| ID | Type | Text | Options | R/O |
|---|---|---|---|---|
| KO-O1 | Dropdown | "Which online channel do you use most?" | Key Oils website / Quick-commerce app / General marketplace / Grocery delivery app / Other | R |
| KO-O2 | Rating (5) | "How easy was it to find and order Key Oils online?" | 1–5 | R |

**G-RETAIL** (KO-P3 = Retail store)
| ID | Type | Text | Options | R/O |
|---|---|---|---|---|
| KO-R1 | Radio | "What type of store do you usually buy from?" | Supermarket / Neighbourhood (kirana) store / Cash-and-carry / Other | R |
| KO-R2 | Radio | "How often do you find Key Oils in stock?" | Always / Most of the time / Sometimes / Rarely | R |

**G-DIST** (KO-P3 = Distributor or wholesaler)
| ID | Type | Text | Options | R/O |
|---|---|---|---|---|
| KO-D1 | Number | "Roughly how many litres do you order in a typical month?" | numeric, decimal allowed | R |
| KO-D2 | Radio | "How satisfied are you with payment terms and credit period?" | Very satisfied / Satisfied / Neutral / Dissatisfied / Very dissatisfied | R |

**G-DELIVERY** (KO-P3 = Online **or** Distributor; retail buyers skip)
| ID | Type | Text | Options | R/O |
|---|---|---|---|---|
| KO-V1 | Radio | "How was the delivery of your most recent order?" | Excellent / Good / Poor / Very poor | R |
| KO-V2 | Checkboxes | "What went wrong with the delivery? (Select all that apply)" | Arrived late / Damaged or leaking pack / Wrong quantity / Wrong product / Delivery staff behaviour; Other enabled | R (when shown) |
| KO-V3 | Long text | "Please describe the delivery problem so we can fix it." | placeholder "Tell us what happened…" | O |

KO-V2/KO-V3 are shown **only** when KO-V1 is Poor or Very poor; otherwise they are skipped.

### Page 5 – Product experience (purchasers)
| ID | Type | Text | Options / settings | R/O |
|---|---|---|---|---|
| KO-M1 | Matrix | "How would you rate Key Oils on each of the following?" | Rows: Quality / Price for value / Packaging / Availability / Aroma and taste; Columns: Poor / Fair / Good / Very good / Excellent | R |
| KO-K1 | Ranking | "Rank these factors by how important they are when you choose cooking oil (1 = most important)." | Price / Quality and purity / Brand reputation / Health benefits / Pack size / Availability | R |
| KO-Q1 | Rating (5) | "Overall, how satisfied are you with Key Oils?" | 1–5 (1 very dissatisfied … 5 very satisfied) | R |

### Page 6 – Follow-up on satisfaction
**G-IMPROVE** (satisfaction below 3)
| ID | Type | Text | R/O |
|---|---|---|---|
| KO-X1 | Long text | "We are sorry to hear that. What disappointed you most?" | R |
| KO-X2 | Checkboxes | "Which areas should we improve first?" – Product quality / Price / Packaging / Availability / Delivery / Customer support; Other enabled; max 3 | R |
| KO-X3 | Radio | "May we contact you to resolve this?" – Yes / No | R |

**G-RECO** (satisfaction 3 or higher)
| ID | Type | Text | Options | R/O |
|---|---|---|---|---|
| KO-N1 | Linear scale | "How likely are you to recommend Key Oils to a friend or colleague?" | 10-point scale, left label "Not at all likely", right label "Extremely likely" (NPS emulation, see 14) | R |
| KO-N2 | Long text | "What is the main reason for your score?" | – | O |

**Escalation (OR logic)** – **KO-E1** Radio "May a Key Oils representative contact you about your experience?" Yes / No, shown when satisfaction is below 3 **OR** delivery is Poor/Very poor.

### Page 7 – Non-purchasers (KO-S3 = No or Not sure) – group **G-BRAND**
| ID | Type | Text | Options | R/O |
|---|---|---|---|---|
| KO-B1 | Radio | "Before today, had you heard of Key Oils?" | Yes, I know it well / Yes, I have heard the name / No | R |
| KO-B2 | Multi-select | "Where have you seen or heard about Key Oils? (Select all that apply)" | In a store / Online ad / Social media / TV or radio / Family or friends / Not seen anywhere | O |
| KO-B3 | Checkboxes | "What stops you from buying Key Oils? (Select all that apply)" | Not available where I shop / Price / Happy with my current brand / Unsure about quality / Never seen it / Other (enabled) | O |

### Page 8 – About you and optional follow-up (all eligible respondents) – group **G-COMMON**
| ID | Type | Text | Validation | R/O |
|---|---|---|---|---|
| KO-U1 | Number | "How many people live in your household (or are served by your business)?" | numeric only | O |
| KO-U2 | Dropdown | "Which region are you in?" North / South / East / West / Central / North-East | – | O |
| KO-U3 | Short text | "Your name" | – | O |
| KO-U4 | Email | "Email (only if you want us to follow up)" | valid e-mail format | O |
| KO-U5 | Phone | "Phone number (only if you want us to follow up)" | phone input | O |
| KO-U6 | Date | "Best date to contact you" | valid date | O |
| KO-U7 | Time | "Best time to contact you" | valid time | O |
| KO-U8 | URL (link) | "Link to a review or photo of your experience" | valid URL | O |
| KO-U9 | File upload | "Attach a photo of the product or pack (max 2 MB)" | 2 MB limit enforced by the app | O |
| KO-U10 | Long text | "Anything else you would like to tell Key Oils?" | – | O |
| KO-U11 | Signature | "Sign to confirm we may contact you (optional)" | – | O |
| KO-END | Text block | closing note "That is everything – press Submit to finish." | – | – |

Thank-you screen (survey thank-you fields): title "Thank you for helping Key Oils improve"; message "Your feedback has been recorded."; no button redirect.

### Control coverage matrix (requested vs used)
Short text KO-U3 · Long text KO-U10/KO-X1 · Radio KO-C1 · Checkbox KO-P1 · Dropdown KO-S2 · Multi-select KO-P4 ·
Number KO-D1/KO-U1 · Email KO-U4 · Phone KO-U5 · Date KO-P5/KO-U6 · Time KO-U7 · URL KO-U8 · Linear scale KO-N1 ·
Rating KO-Q1 · Matrix KO-M1 · Ranking KO-K1 · File upload KO-U9 · Signature KO-U11 · Hidden fields KO-HF1/2 ·
Calculated field KO-CF1 · Welcome KO-W · Section headings KO-H2/H3 · Descriptive text KO-I1 · Divider KO-I2 · Page
breaks PB · Thank-you screen. **Image, video, audio, embed** blocks are covered in the separate internal
control-test survey "Key Oils – Control Test Harness (internal)" (section 13) so that no placeholder media is shown to
customers. **NPS** and **image-selection** have no dedicated block (section 14).

---

## 8. Logic

### 8.1 How logic works in this builder (verified from source)
- Logic is attached to a **source question** (`question.logic`): `conditions[]`, `match` = all (AND) / any (OR), `actions[]`.
  There is **one logic object per question**, so one question cannot route to several different branches.
- Conditions: is / is not / is empty / is not empty / is any of / is not any of – against option values only
  (text/number/date answers can be tested only for empty / not empty).
- Visibility actions: **show block** (target starts hidden until a rule shows it), **hide block**. Rules are
  evaluated in question order; the later rule wins.
- Other action types exist in the UI (jump to page, calculate, require answer, disable completion); runtime
  support is verified during testing and reported in section 14.
- Pages: required answers are checked on **Submit** for visible questions only, not on "Next".

### 8.2 Routing carriers
Because one question has one logic object, branches that must react to the same answer use **hidden-field carrier
blocks** (`route_retail`, `route_distributor`, `route_reco`, `route_common`, `route_brand`) whose own logic
references the real question. Carriers are never visible to respondents and hold no data.

### 8.3 Rules
**Gate rule (applies to every show rule):** every "show" condition set also requires the upstream gates
(KO-C1 = agree, KO-S1 = Yes). This prevents stale answers from re-opening terminated paths.

| Rule | Source | Condition(s) | Actions |
|---|---|---|---|
| R0 | KO-C1 | KO-C1 = I agree | show KO-H2, KO-S1, PB1 (screening opens only after consent) |
| R1 | KO-S3 | KO-S3 = Yes AND KO-C1 = agree AND KO-S1 = Yes | show G-PURCHASE (KO-H3, P1–P5, PB3) |
| R1b | carrier route_brand | KO-S3 is any of [No, Not sure] AND gates | show G-BRAND (KO-B1–B3, PB7) |
| R2a | KO-P3 | KO-P3 = Online | show G-ONLINE, KO-V1 |
| R2b | carrier route_retail | KO-P3 = Retail store | show G-RETAIL |
| R2c | carrier route_distributor | KO-P3 = Distributor | show G-DIST, KO-V1 |
| R3a | KO-Q1 | KO-Q1 is any of [1, 2] AND KO-S3 = Yes | show G-IMPROVE |
| R3b | carrier route_reco | KO-Q1 is any of [3, 4, 5] AND KO-S3 = Yes | show G-RECO |
| R4 | KO-V1 | KO-V1 is any of [Poor, Very poor] AND KO-P3 is any of [Online, Distributor] | show KO-V2, KO-V3 (otherwise skipped) |
| R5 (OR) | carrier route_escalate | KO-Q1 is any of [1, 2] **OR** KO-V1 is any of [Poor, Very poor] (match = any) | show KO-E1 |
| R6 | carrier route_common | KO-S3 is any of [Yes, No, Not sure] AND KO-C1 = agree AND KO-S1 = Yes AND KO-S2 is not "I never buy cooking oil" | show G-COMMON |
| R7 | KO-S2 | KO-S2 = other than "never buy" (via carrier) | show KO-S3 |
| R8 | KO-S1 | KO-S1 = Yes | show KO-S2 |

AND is tested by R1/R3a/R4/R6 (multiple conditions, all required). OR is tested by R5 (and by `is any of`).

### 8.4 Scoring
KO-CF1 `csat_points`: on KO-Q1 answer assign points (1–5) via a "calculate" action. Expected: points equal the
rating. **Support is unverified**: runtime evaluation of `calculate` is checked during testing and reported.

---

## 9. Termination (screen-out) logic
This builder has **no native "terminate / disqualify" action**. Termination is **emulated** with show/hide rules:
the terminating answer reveals a dedicated end-message block and hides every block that follows, so the
respondent cannot continue. They can only press Submit. Limitations are in section 14.

| ID | Trigger | Revealed message | Hidden |
|---|---|---|---|
| T1 | KO-C1 = I do not agree | KO-T1 (end message A) | everything after KO-C1 (pages 2–8, all page breaks) |
| T2 | KO-S1 = No (and consented) | KO-T2 (end message B – failed eligibility) | KO-S2, KO-S3 and everything after |
| T3 | KO-S2 = I never buy cooking oil (and KO-S1 = Yes) | KO-T3 (end message C – outside target) | KO-S3 and everything after |

"Never purchased" in the brief is covered two ways: T3 (never buys cooking oil → terminated) and
KO-S3 = No (never bought **Key Oils** → continues on the non-purchaser path, not terminated, since they are in target).

## 10. Randomization
**Not supported by the builder** (verified: no shuffle/randomise control in the editor, types or renderers).
Answer-option order, question order within groups, block rotation and "fixed/excluded" settings cannot be
configured. All order is fixed as written above. Nothing is emulated and nothing is claimed.

## 11. Branding
- Header text: survey title "Key Oils – Customer Experience & Product Feedback Survey" (text only).
- **Logo:** no Key Oils logo was found in the repository or provided. None is fabricated. The Branding setting
  accepts a logo URL – to be added once the client supplies the official asset.
- Colours: neutral warm palette chosen as a *suggested* theme, not an official brand palette – background `#FFFBF0`,
  card `#FFFFFF`, text `#1F2937`, primary `#B45309` (amber), primary text `#FFFFFF`, progress `#B45309`.
- Typography: system font stack for body and headings (no external font licence needed).
- Progress bar: enabled, position bottom (just under the Continue button).
- Responsive: the public survey layout is responsive; verified on desktop and mobile widths.
- Thank-you screen: custom title/message above.

## 12. Validation and settings
| Item | Plan | Supported? |
|---|---|---|
| Required / optional | per column R/O | Yes |
| Min / max characters | – | **No** (section 14) |
| Number range | – | **No**; numeric-only is enforced |
| Email / URL / date / time format | native typed inputs | Yes (browser-enforced) |
| Phone validation | phone input type, no pattern | Partial |
| Min / max selections | KO-P1 max 3, KO-X2 max 3 | Max only |
| "Other" option | KO-P1, KO-V2, KO-X2, KO-B3 | Yes |
| "None of the above" / exclusive option | – | **No** (can be a plain option, not exclusive) |
| Custom error messages | – | **No** (fixed app messages) |
| Page navigation | page breaks + Continue/Back | Yes |
| Progress | enabled | Yes |
| Completion redirect | left empty (no redirect during tests) | Yes (not used) |
| Access | published, public link, no password | Yes |
| Max submissions | set high enough to allow testing | Yes |
| Closed message | title "This survey is closed", description "Thank you for your interest. Key Oils is no longer collecting responses." | Yes |

## 13. Build and verification approach
1. Build with a regular (non-admin) account; admin only if a permission blocks a required step.
2. New survey only; **no existing survey or record is modified or deleted**; no schema changes.
3. Create in the live app (editor UI; bulk structure through the same authenticated survey API the editor uses),
   save, reload, and confirm persistence through the API and a read-only database check.
4. A second, separate survey "Key Oils – Control Test Harness (internal)" covers image, video, audio and embed
   blocks and the unverified action types; it is unpublished or clearly internal.
5. Controlled test submissions only; no invitations/notifications to real customers (notification settings off).
6. Credentials are never written to source, docs, logs or screenshots.

## 14. Known unsupported controls / limitations (pre-build assessment, to be confirmed by test)
1. No NPS block (emulated with a 10-point linear scale; scale is 1–10 not 0–10).
2. No image-selection (picture choice) block; options can carry media only.
3. No randomization of any kind.
4. No native termination; emulated; terminated respondents still press Submit and a **submitted** response is stored,
   identifiable only through their answers; the final thank-you screen is the generic one (per-reason end messages
   appear in-page, not as separate end screens).
5. One logic object per question (carriers needed); conditions on text/number/date cannot compare values.
6. No min/max length, number range, custom error text, or exclusive "none of the above".
7. Required checks run on Submit, not on Next; answers of questions later hidden are still submitted.
8. Server does not re-validate required answers or option membership (client-side only).
9. Jump-to-page, require-answer, disable-completion and calculate actions are configurable but their runtime
   effect must be proven in testing.
10. Fixed defect found while preparing this spec: the AND/OR toggle in the logic editor stored `conditionOperator`
    but the runtime reads `match`, so OR always behaved as AND. Fixed in commit `753f5a9` (editor writes `match`,
    runtime also accepts legacy `conditionOperator`); unit-tested; live verification pending.

---

## 15. Test scenarios and expected outcomes
Each scenario is run on desktop (≈1280 px) and mobile (≈390 px) with controlled test data. "Stored" = verified
through the API and database, not by screenshot.

| # | Scenario | Key inputs | Expected visibility / flow | Expected stored result |
|---|---|---|---|---|
| T-01 | Regular purchaser, online, satisfied | C1 agree, S1 Yes, S2 household, S3 Yes, P3 Online, V1 Good, Q1 = 5 | G-PURCHASE, G-ONLINE, V1 shown; V2/V3 skipped; G-RECO shown; G-IMPROVE, G-BRAND hidden; KO-E1 hidden | submitted; answers for visible questions only expected |
| T-02 | Dissatisfied | as T-01 but Q1 = 2 | G-IMPROVE and KO-E1 shown; G-RECO hidden | submitted with X1–X3 |
| T-03 | Retail buyer | P3 Retail | G-RETAIL shown; G-ONLINE, G-DIST, V1 hidden | submitted, no delivery answers |
| T-04 | Distributor | P3 Distributor, D1 = 400 | G-DIST and V1 shown | submitted with D1 numeric |
| T-05 | Online with poor delivery | P3 Online, V1 Poor | V2, V3 and KO-E1 (OR rule) shown | submitted with delivery issues |
| T-06 | Delivery fine | V1 Excellent | V2, V3 skipped | no V2/V3 answers |
| T-07 | OR rule | Q1 = 5 and V1 Poor | KO-E1 shown through delivery branch only | – |
| T-08 | AND rule | P3 Online only (no V1) / S3 = Yes without consent path | follow-ups depending on AND stay hidden | – |
| T-09 | Non-purchaser | S3 No | G-BRAND shown; G-PURCHASE hidden; G-COMMON shown | submitted |
| T-10 | No consent | C1 not agree | KO-T1 shown; all later content hidden | Submit allowed; stored answers contain only C1 |
| T-11 | Under 18 | S1 No | KO-T2 shown; S2 onward hidden | stored: C1, S1 |
| T-12 | Never buys oil | S2 never | KO-T3 shown; S3 onward hidden | stored: C1, S1, S2 |
| T-13 | Terminate then change mind | after T-10, change C1 to agree | pages re-open | – |
| T-14 | Stale answers | answer S3 Yes, then switch S1 to No | G-PURCHASE hidden again | record what is stored |
| T-15 | Optional left blank | skip all O questions | Submit succeeds | submitted |
| T-16 | Required missing | leave KO-P3 blank | Submit blocked with "This field is required." | nothing stored |
| T-17 | Invalid values | invalid email, URL, number "abc", file > 2 MB | blocked by browser/app messages | nothing stored |
| T-18 | Max selections | choose 4 in KO-P1 | fourth selection blocked | – |
| T-19 | Hidden field via URL | `?source=email` | stored value `email` | hidden field value stored |
| T-20 | Persistence | save, hard reload, reopen editor, republish | all blocks, logic and settings identical | API and database match |
| T-21 | Branding and progress | open on desktop and mobile | theme colours, progress below Continue, no overflow | – |

## 16. Deliverables checklist
Specification (this file) · live survey · published URL · editor URL · implemented question types list · conditional-logic
report · termination report · randomization report · validation report · desktop test report · mobile test report ·
API/database persistence report · unsupported controls list · screenshots · final published working URL.
