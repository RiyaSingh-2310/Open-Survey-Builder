# Survey Builder – Complete Controls Demonstration (specification)

**Title:** Survey Builder – Complete Controls Demonstration
**Description:** This demonstration survey showcases the available question types, input controls, validation settings, survey navigation, conditional logic, and advanced features supported by our Survey Builder.
**Created by:** `scripts/demo/build-demo-survey.mjs` through the real authenticated API (`POST /api/surveys`, `PUT /api/surveys/:id`). It always creates a new survey and refuses to run if a survey with the same title already exists.
**Welcome screen:** "See every question type, validation rule and logic feature in one survey." Button "Start survey".
**Thank-you screen:** "Thank you for completing our demonstration survey!" / "Your response has been submitted successfully. We appreciate your time and feedback."
**Layout:** five pages (page-break blocks), progress bar at the bottom, two hidden system blocks at the top.

Numbers below are the numbers a respondent sees when no conditional block is shown.

## Section A – Personal information (page 1)
| # | Question | Control | Required | Validation |
|---|----------|---------|----------|-----------|
| 1 | Full Name | Short text | Yes | min 2, max 100 characters |
| 2 | Email Address | Email | Yes | email format |
| 3 | Phone Number | Phone | No | 7–15 digits, optional `+` |
| 4 | Residential Address | Long text | No | max 500 characters |
| 5 | Date of Birth | Date | No | – |
| 6 | Preferred Contact Time | Time | No | – |
| 7 | Personal or Professional Website | URL | No | `http://` / `https://` |

## Section B – Personal preferences (page 2)
| # | Question | Control | Options |
|---|----------|---------|---------|
| 8 | What is your age range? (required) | Single choice (radio) | Below 18, 18–24, 25–34, 35–44, 45–54, 55 and above |
| 9 | Which hobbies are you interested in? | Checkboxes | Reading, Travelling, Photography, Sports, Music, Cooking, Gaming, Technology, Art and Design, Other |
| 10 | What is your highest education level? | Dropdown | High School, Diploma, Bachelor’s Degree, Master’s Degree, Doctorate, Other |
| 11 | Which programming languages or technologies do you know? | Multi-select | JavaScript, TypeScript, React, Angular, Vue, Python, Java, PHP, Other |
| (conditional) | Eligibility message · Please specify your hobby · Which technology interests you most? | Text block · Short text · Checkboxes | Appear by Rules 1, 3, 2 |

## Section C – Numeric and rating controls (page 3)
| # | Question | Control | Settings |
|---|----------|---------|----------|
| 12 | How many years of experience do you have? | Number | min 0, max 50 |
| 13 | How would you rate your technical skills? | Linear scale 1–10 | labels Beginner / Expert |
| 14 | How satisfied are you with your current work-life balance? | Star rating (5) | Very dissatisfied … Very satisfied |
| 15 | How likely are you to recommend our survey platform…? | NPS-style scale 0–10 | Not at all likely / Extremely likely |
| (conditional) | Describe your most advanced technical project · Mentoring question · Improvement question · Contact consent | Long text / choice | Rules 4, AND test, 6, OR test |

## Section D – Advanced controls (page 4)
| # | Question | Control |
|---|----------|---------|
| 16 | Rate the following areas | Matrix, 5 rows (Ease of use, Design, Performance, Navigation, Reliability) × 5 columns (Very Poor … Excellent) |
| 17 | Rank your preferred work environments | Ranking: Work from Home, Office, Hybrid, Flexible Location |
| 18 | Upload your profile document | File upload (optional, 2 MB per file) |
| 19 | Select your preferred workplace environment | Single choice with an image on each option: Office, Home Office, Co-working Space |
| – | Media demonstration | Text block, YouTube embed block, audio block |

## Section E – Long answers and feedback (page 5)
| # | Question | Control | Required | Settings |
|---|----------|---------|----------|----------|
| 20 | Describe your professional background | Long text | No | max 1000 characters |
| 21 | What improvements would you suggest for our survey platform? | Long text | No | – |
| 22 | Do you agree to participate in this survey? | Yes / No | **Yes** | – |

## Section F – Logic rules
Rules are stored on a third question so the editor's logic panel can display them (the panel excludes the question that holds the rule from both the WHEN and THEN lists). Runtime behaviour does not depend on where a rule is stored.

| Rule | WHEN | THEN |
|------|------|------|
| 1 | Age = Below 18 | Show eligibility message |
| 2 | Hobbies include Technology | Show "Which technology interests you most?" |
| 3 | Hobbies include Other | Show "Please specify your hobby" |
| 4 | Years of experience **is greater than** 5 | Show "Describe your most advanced technical project" |
| 5 | Consent = No | Show termination message and hide the two long-answer questions (**emulated** – see limitations) |
| 6 | Recommendation (NPS) is 0–4 | Show improvement question |
| AND test | Years > 5 **AND** skills 8–10 | Show mentoring question |
| OR test | NPS 0–4 **OR** balance Very dissatisfied / Dissatisfied | Show contact-consent question |
| Calc | Work-life rating answered | `calculate` action on `balance_score` (**authorable, not executed at runtime**) |

## Section G – Thank-you screen
Shown after a successful submission; the response (answers + metadata) is stored in the database.

## Hidden system blocks
`hiddenField` key `source`, default `demo-survey` (overridden by `?source=…` in the respondent URL) and `calculatedField` `balance_score`. Neither is shown to respondents.

## Known limitations of the builder (shown honestly in this demo)
- No true "end survey" action – Rule 5 is a message plus hidden questions; Submit remains available.
- `calculate` and `disable_completion` actions are not executed at runtime.
- No question randomization option.
- NPS is a 0–10 linear scale (no dedicated NPS block).
- Validation messages appear on Submit, not on leaving a field.
