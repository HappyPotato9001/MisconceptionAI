# MisconceptionAI quality audit

December 19, 2026 · Local production build · Synthetic data

## Decision

**Competition readiness: 6/10 for the Student Standard Track.** The guided demonstration, comparison exercise, blind review, practice, and teacher warm-up all ran in Chromium. The app is suitable for a supervised demonstration using clearly marked synthetic work. Private classroom use should wait for class authorization, mathematically reliable checking, and independent evaluation. Competition submission and team eligibility were outside the available evidence.

The two highest-impact findings are the absence of classroom access controls and acceptance of unsupported or invalid math. The independent classifier benchmark also showed a sharply lower coverage rate than the app's synthetic development benchmark. The production build and all 23 existing automated tests passed.

## Execution record

**495 checks executed, 363 passed, 132 failed. Six additional validation areas were blocked or outside permitted runtime scope.** Of the 132 misses, 76 were classifier deferrals, five were incorrect labels, 33 were step-checker mismatches, and 18 were other checks. Some failures concern classroom expectations beyond the documented demo behavior. Each executed case or script counts once. Eight exploratory ambiguity probes have no pass/fail grade. [Breakdown and reproduction commands](TEST-TOTALS.md)

- **Installation and startup.** Node v24.14.1, npm 11.11.0, Next.js 16.5.3, Prisma 6.19.3, and Playwright 1.66.1. The first install failed on sandbox DNS resolution. With network access, `npm ci` installed 136 packages from the lockfile. Prisma's first build attempt could not reach the engine host. Once the engines were available, a fresh build compiled, type-checked, and generated all app routes. The audit used a dedicated SQLite file under `prisma/qa-audit.db`, seeded by the project's seed script, and served the production build on loopback. The documented setup command also completed using the local demo database. [Build](build.log) · [Dedicated database setup](setup-isolated.log)
- **Existing checks.** All 14 Node test cases and nine Playwright scripts executed successfully. Browser scripts covered challenge workbook export/print and evidence, Reasoning Lab, Judge Demo Mode, Blind Review, practice sessions and mastery, smoke/mobile, topic selection, whiteboard/retry/teacher tools, and the notebook workspace. [Unit output](unit.log) · [Browser script exits](existing-browser.json)
- **Additional checks.** All six app pages and the Judge variant were loaded at 1440×900, 768×1024, and 375×812 in Chromium. At those widths the tested route states fit the viewport. The browser checks exercised upload, manual transcription, rotation, hints, correction, English/Spanish, keyboard skip navigation, contrast and large text settings, CSV, offline retry, blocked storage, and film playback. Camera capture passed with Chromium's synthetic device and a controlled canvas stream. The existing scripts covered whiteboard, clipboard, projector view, CSV, keyboard math entry, and print. [Browser results](browser-audit.json) · [Screenshots](../playwright/)
- **Data and persistence.** A recorded diagnosis and verified correction persisted across process restart. Eight concurrent ordinary diagnoses produced eight unique events and an aggregate total of eight. Judge mode left the same class aggregate unchanged. [API results](api-results.json) · [Restart result](persistence-results.json)
- **Provider coverage.** The remote adapter was exercised with a loopback mock and a synthetic credential. Mock vision verified request/response handling only. A real model endpoint, handwriting corpus, and real Supabase backend were unavailable. No production endpoints or student records were used. [Mock results](mock-results.json)

## Mathematical accuracy

**Three practice previews showed a different mathematical expression from the one graded.** For example, the student types `3^2/4`, the preview shows 3 raised to the power 2/4, and the backend evaluates 9/4. That can teach the wrong order of operations. The screenshot is from the running production build.

![Exponent and fraction grouping discrepancy](../playwright/preview-3-2-4.png)

The independent synthetic bank ran through `DemoProvider.inspect`. It has **280 distinct submissions** with gold first-error indices, valid controls, or an expected unsupported response. The outcomes are 247 correct and 33 mismatches. Parameter sweeps intentionally stress repeated notation and numerical boundaries, so these scores describe the bank rather than student work prevalence.

| Measure | Result |
|---|---:|
| Valid sequences accepted | 104/118 (88.1%) |
| Valid sequences assigned an incorrect error flag | 0/118 |
| Valid sequences rejected as unsupported | 14/118 (11.9%) |
| First incorrect line correctly located, among supported erroneous sequences | 115/117 (98.3%) |
| Incorrect supported sequences marked valid | 2/117 (1.7%) |
| Unsupported / malformed submissions rejected | 28/45 (62.2%) |
| Unsupported / malformed submissions marked valid | 17/45 (37.8%) |
| Overall agreement | 247/280 (88.2%) |

The suite covers arithmetic, negatives, opposing signs, fractions, distribution, linear equations with different variable names, rearrangements by division first, radicals, powers and exponent precedence, decimals, LaTeX and Unicode variants, multiple mistakes, and equal final answers reached by different paths. It separates a genuine wrong-step flag on valid work from rejection of valid syntax. It also separates unsupported-input acceptance from missed errors in supported work. The 33 failures cluster around five causes recorded below. [Case outcomes](math-cases.json) · [Generator and assertions](evaluate.mjs)

The checker estimates a linear signature at x = 0 and 1, then tests it at x = 2 and −3. The polynomial `x(x−1)(x−2)(x+3)` vanishes at all four inputs. Adding it to `x` changes the value at x = 3 from 3 to 39. The app still accepted the rewrite to `x`. A separate equation test falsely accepted the linear solution as well. More sample points alone cannot prove algebraic equivalence.

**Correction verification passed 14 of 16 additional cases.** The app accepted direct solutions and alternative valid rearrangements. Its two misses concern mathematical progress. Copying the question onto both sides and adding zero to a previous equation maintain equality but provide little evidence of repair. The audit required meaningful progress to award mastery. [Correction results](follow-up.json) · [Browser evidence](../playwright/self-equality.png)

## Independent classifier evaluation

The audit used two synthetic sets, with a reference label for the visible mathematical error. The **varied set** contains six differently written cases for each of the six trained labels. I authored it after seeing the stress-test results to measure sensitivity to the choice of forms. The **stress set** contains 72 cases using 12 parameter variants of a deliberately shifted form per trained label, plus 22 cases from 11 untrained categories. Template families remain correlated. I normalized and checked the ordered pairs for exact overlap against each other, 136 training examples, adjacent steps in 30 development cases, the 48 Reasoning Lab paths, and the prepared samples. These are independent case inputs authored with knowledge of the implementation. No model weights, labels, or thresholds were tuned. Both sets measure behavior on these forms only. Student validation would require a separately collected and independently labeled sample.

| Scope | Correct / total | Accuracy | Deferral | Accuracy when answered | Macro precision | Macro recall | Macro F1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Varied set, six trained labels | 25/36 | 69.4% | 9/36 (25.0%) | 25/27 (92.6%) | 92.1% | 69.4% | 77.5% |
| Stress set, six trained labels only | 24/72 | 33.3% | 48/72 (66.7%) | 24/24 (100%) | 33.3% | 33.3% | 33.3% |
| Stress set, all 17 taxonomy labels | 24/94 | 25.5% | 67/94 (71.3%) | 24/27 (88.9%) | 10.9% | 11.8% | 11.3% |

Deferrals count as missed labels in accuracy and recall. Precision and F1 use zero for a label with no predictions. Accuracy when answered is conditional on the classifier issuing a label. In the existing development suite the demo scored 20/24 with four deferrals. The two new sets have different difficulty and coverage. Comparing the results shows why a single demo number is insufficient.

### Confusion matrix for varied forms

The step checker flagged all 36 transitions. Each row is a reference category, and each column is the classifier's prediction. [Case-level predictions, scores and full matrix](varied-classifier.json)

| True label | Distribution | Add denominators | Sign flip | Order | One-sided | Arithmetic | Deferred |
|---|---:|---:|---:|---:|---:|---:|---:|
| Incomplete distribution | 5 | 0 | 0 | 0 | 0 | 0 | 1 |
| Adding denominators directly | 0 | 5 | 0 | 0 | 0 | 0 | 1 |
| Negative sign flip | 0 | 0 | 6 | 0 | 0 | 0 | 0 |
| Order of operations violation | 0 | 0 | 0 | 3 | 0 | 1 | 2 |
| One-sided equation operation | 0 | 0 | 0 | 0 | 4 | 0 | 2 |
| Arithmetic check | 0 | 0 | 1 | 0 | 0 | 2 | 3 |

### Confusion matrix for the stress set

The audit also replayed the 94 stress cases and eight ambiguous probes through the step checker. It flagged the transition in 88 and rejected the notation in 14. The direct classifier matrix includes transitions that the app can reject before classification. The eight ambiguous probes are excluded.

| True label | Distribution | Add denominators | Sign flip | Order | One-sided | Arithmetic | Deferred |
|---|---:|---:|---:|---:|---:|---:|---:|
| Incomplete distribution | 0 | 0 | 0 | 0 | 0 | 0 | 12 |
| Adding denominators directly | 0 | 12 | 0 | 0 | 0 | 0 | 0 |
| Negative sign flip | 0 | 0 | 12 | 0 | 0 | 0 | 0 |
| Order of operations violation | 0 | 0 | 0 | 0 | 0 | 0 | 12 |
| One-sided equation operation | 0 | 0 | 0 | 0 | 0 | 0 | 12 |
| Unlike terms | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| Exponent product rule | 0 | 0 | 0 | 0 | 0 | 1 | 1 |
| Division by a fraction | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| Decimal alignment | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| Percent conversion | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| Squaring a sum | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| Fraction multiplication | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| Absolute value | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| Mean and total | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| Ratio scaling | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| Area and perimeter | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| Arithmetic check | 0 | 0 | 0 | 0 | 0 | 0 | 12 |

All other prediction columns contain zero because the model has no output class for those labels. The three wrong specific labels consist of two fraction multiplication cases called denominator addition and one exponent case called arithmetic. The classifier's fraction check counts slashes without distinguishing addition from multiplication.

Eight additional exploratory examples had plausible slip and misconception explanations. The classifier deferred on three and labeled five. A single transition such as `31-(-5) → 26` is compatible with both a sign-rule misconception and a one-off transcription or calculation slip. These examples have no learner-intent ground truth and are excluded from scored metrics. A useful follow-up is a transfer item or a request to explain the disputed operation. [All cases and outputs](classifier-cases.json) · [Full metrics and confusion matrix](evaluation-summary.json)

## Finding register

**P0** means an immediate critical failure. None were verified. **P1** means a blocker for reliable or private classroom use. **P2** means a material reliability or usability defect with narrower impact. **P3** means a limited issue, friction, or evidence gap. Source-confirmed security design gaps are marked separately from runtime observations. The recommended changes below are proposed for approval.

| ID | Priority | Finding and evidence | Recommended fix |
|---|---|---|---|
| M-01 | P1 | **Nonlinear expressions are accepted as linear.** Submit math cases M255–M257 using the typed workspace or rerun the bank. Expected an unsupported response. Actual result was no error for all three. In `lib/math.ts:69`, `signature` infers equivalence from four evaluations. | Parse an expression tree, explicitly track degree and domains, and normalize supported affine expressions before comparison. Reject unsupported nonlinear forms. |
| M-02 | P1 | **Nested division by zero can disappear.** Submit `11/(1/0)` followed by `0`. Expected rejection of the undefined inner operation. Actual result was no error. All 14 nested cases were accepted. The `value` parser in `lib/math.ts:11` checks finiteness only at the end. | Validate every division and intermediate value as it is computed. Add nested domain failures to CI. |
| M-03 | P2 | **Valid linear equations containing fractions are rejected.** Submit `x/2+x=33 → 3x=66 → x=22`. Expected acceptance. Actual unsupported response on the first line in all 14 variants. The regex at `lib/math.ts:71` scans beyond the denominator and sees the next variable. | Detect variables in denominator subexpressions using the parse tree. Accept constant denominators with nonzero values. |
| M-04 | P2 | **Precision and tolerance erase real differences.** The cases `9007199254740992 → 9007199254740993` and `0 → 0.000000001` both produced no error. `value` parses into JavaScript numbers and `close` in `lib/math.ts:68` uses a fixed absolute tolerance. | Use exact rationals and integers for supported arithmetic and linear equivalence. Apply explicitly documented approximation policy to numerical practice where appropriate. |
| AI-01 | P2 | **Classifier deferral and label mismatch under changed notation.** Rerun the independent six-label bank. Expected useful coverage across the trained categories and abstention when evidence is weak. Actual result was complete deferral in four trained families. Fraction multiplication was mislabeled twice on the full taxonomy bank. See `lib/classifier.ts:67`, the confusion matrix, and case-level output. | Add operation-aware features and improve evidence checks for each eligible label. Choose targets by category and evaluate on a fresh independently authored bank after tuning. Surface uncertainty in classroom aggregates. |
| AI-02 | P1 | **Deferrals become arithmetic diagnoses in the teacher dashboard.** In a fresh class submit C001, `-13(16-x)=20 → -208-x=20`, and generate a warm-up. The student saw uncertainty. The teacher saw Arithmetic Check at 100% and a single addition exercise, 6 + 3. Expected a separate uncertain group. The route persists fallback skill 16 and reports rank it as arithmetic. See `lib/classifier.ts:83`, the diagnosis route at line 69, and `lib/db.ts:112`. [Student view](../playwright/uncertain-work.png) · [Teacher view](../playwright/uncertain-category-remains-distinct-in-the-class-report.png) | Preserve the disposition with the event, report uncertainty separately, and exclude deferrals from skill-specific warm-ups and mastery updates. |
| S-01 | P1 | **Class codes are labels with no authorization.** The API validates the code's format and directly accepts it for reads, warm-ups and event writes without authenticated identity or teacher role checks. Hosted SQL defines privileged functions and includes no explicit function-level revocation or membership check. Source-confirmed in `app/api/[...path]/route.ts:41`, `lib/db.ts:34`, and `prisma/hosted.sql:5`. The README documents this limit. No unauthorized request was executed. | Add authenticated membership and distinct teacher permissions to every class-scoped operation. Bind database access to authorized principals, review actual hosted grants and restrict privileged functions. Keep demo telemetry separate. |
| S-02 | P1 when a paid provider is enabled | **No app-level request quotas.** The route can issue up to three model calls for an ordinary diagnosis and implements no account/IP/request budget. JSON is parsed before image schema bounds apply. Source-confirmed in `app/api/[...path]/route.ts:20` and `lib/provider.ts:139`. Hosting controls and abusive traffic behavior were unverified. | Enforce streaming/body limits at ingress and per-principal quotas before provider calls. Monitor cost and apply bounded concurrency and 429 responses. |
| S-03 | P2 | **Mastery follows the browser across classes.** Submit a wrong answer in Practice and switch class. Starting mastery changed from 20% to 15% and the fresh class inherited 15%. The classroom expectation was a separate learner baseline. This is documented demo behavior. `stored` in `app/practice/page.tsx:25` reads a shared browser value, and the API accepts the client-provided prior. [Class-switch results](follow-up.json) | If mastery is used for educational decisions, use a learner-scoped server record updated from validated attempts. Treat demo mastery as an illustrative local estimate. |
| S-04 | P2 | **Two distinct advisory entries under the Prisma CLI dependency tree.** `npm audit --omit=dev --json` reported four high-severity affected packages including parent dependencies, with zero critical. The registry identified advisories in `deepmerge-ts` and `effect`. Runtime reachability was unverified. [Advisory output](npm-audit.json) | Determine use in the build/deploy environment, update through a supported Prisma release or verified compatible dependency range, and rerun the production build and persistence checks. |
| R-01 | P2 | **Upstream failures look like user errors and lose Retry.** Using the loopback mock, cause an invalid provider response, AI timeout, or database 503 during normal use. Expected a 5xx and recovery UI. The app returned 400 for all three. The browser displayed “Please retry” without a Retry control for 400. See the route's `catch` at line 138 and `useApi` in `app/shared.tsx:279`. [Screenshot](../playwright/retrial-after-a-400-upstream-style-failure-offers-retry.png) | Use meaningful 4xx/5xx types, set a total operation deadline and offer the Retry control only when the write path is safe to retry. |
| R-02 | P2 | **Malformed successful API body can crash practice.** Run the browser case that substitutes a 200 response with an unexpected JSON shape. Expected a recoverable message. Actual `includes` on an undefined field and no Retry. `useApi` trusts the response body and `app/practice/page.tsx` consumes it as a task. [Screenshot](../playwright/unexpected-json-shape-in-practice-leaves-a-recovery-path.png) | Validate response schemas at the client boundary and route protocol failures through the recovery UI. |
| R-03 | P2 | **Repeated diagnosis counts as a fresh submission.** Check the same unchanged synthetic worksheet twice in one audit class. Expected a network retry or accidental resubmission to be counted once. Actual aggregate was two with distinct events. See `record` in `lib/db.ts:34` and the diagnosis route. Intentional new attempts may need independent IDs. [API results](api-results.json) | Add a short-lived submission ID with a uniqueness constraint. Keep deliberate new attempts distinct. |
| R-04 | P2 for hosted classrooms | **Reports can be ephemeral when hosted storage is unconfigured.** The source selects seeded process-local storage on Vercel when backend settings are missing. It can reset and differ between instances. Local SQLite restart validation passed. Source-confirmed in `lib/db.ts:4` and documented in the README. | Fail configuration checks for private classes without durable storage. Explicitly label and isolate the synthetic demo fallback. |
| U-01 | P3 | **Final-answer toolbar inserts unsupported syntax.** In practice insert ± and submit an answer using the control. The editor previews it, then the server rejects it as invalid numeric input. The toolbar also exposes inequality symbols while the same field expects a single number. See `app/practice/Editor.tsx:6` and `lib/math.ts:87`. [Screenshot](../playwright/preview-scratchpad-symbols-agree-with-the-validator.png) | Show only parseable symbols for the active field or state the limited syntax before submission. Keep scratch notation and answer constraints consistent. |
| M-05 | P1 | **Practice renders a different expression from the one evaluated.** Type `3^2/4`, `3/2^2` and `1.5/2` separately in Your answer. Expected the preview to represent 2.25, 0.75 and 0.75 respectively. The regex in `preview` at `app/practice/Editor.tsx:18` puts the fraction inside the exponent, attaches the square to the whole fraction, or leaves the decimal point outside the numerator. See `numeric` in `lib/math.ts:87`. [Exponent](../playwright/preview-3-2-4.png) · [Square](../playwright/preview-3-2-2.png) · [Decimal](../playwright/preview-1-5-2.png) | Render and evaluate one parsed expression tree. Add round-trip grouping cases and visually verify the outputs. |
| M-06 | P2 | **Corrections can earn credit without advancing the work.** Type a single line `5+3=9`, then enter `5+3=5+3` as the fix. The app declares the step corrected. A second case adds zero to the prior equation and also passes. The equations are true or equivalent, but fail the audit's learning-progress criterion. `DemoProvider.verify` in `lib/provider.ts:54` compares text and equivalence, and the handler at `app/page.tsx:705` awards initial mastery credit. [Browser evidence](../playwright/self-equality.png) | Detect restatements and ask for an actual simplification or explanation before assigning progress credit. Preserve alternative solution methods. |
| S-05 | P2 | **Camera remains active after choosing a sample.** Open Use camera on desktop, grant permission, then select Distribution. The browser's synthetic video track remained live and camera controls remained above the sample editor. Expected release on choosing another input mode. See `capture`, `stop`, and sample selection in `app/page.tsx:87`. No photo submission was observed in this test. [Screenshot](../playwright/switching-away-from-a-demo-worksheet-while-the-camera-is-open-stops-capture.png) | Stop active tracks when the input mode changes or the component unmounts. Handle late permission responses so they cannot reopen an abandoned stream. |
| U-02 | P3 | **Refresh clears an unfinished attempt.** Open Practice, enable the scratchpad, enter work and an answer, then reload. The answer was blank and the pad closed. Session totals did restore in a separate test. The audit expectation was draft recovery. The current product promises counters only. See `app/practice/Editor.tsx` state and the mount effect in `app/practice/page.tsx:154`. [Draft check](follow-up.json) | Warn on losing an unfinished attempt or offer opt-in, short-lived tab recovery of the same task and draft. Avoid retaining student math on shared devices by default. |

## Browser coverage and evidence

Playwright exercised all 48 skill queue buttons, all 14 filters, all ten toolbar insertions, both practice selectors, the mastery tooltip, scratchpad, every prepared sample, all six blind-review cases, and the whiteboard's pen, eraser, undo, clear and scan controls. The runs covered print invocation with a stub, print CSS, workbook PDF generation, copy success and denied-clipboard fallback, teacher downloads, class changes, tour exit and Reasoning Lab replay. The native OS print dialog, actual camera devices, external links, every combination of state and language, and all native video-player controls remain unverified. The route-width and keyboard checks do not constitute a full accessibility audit. Fixed elements may appear displaced in stitched full-page captures. See [final workflow results](browser-audit.json) and [follow-up checks](follow-up.json).

## Security and privacy coverage

| Area | Audit result |
|---|---|
| Authorization / unauthorized reads and writes | Reviewed the app and hosted SQL and identified absent user/role checks. Executed only normal requests in audit-owned synthetic classes. Direct unauthorized database actions, role bypasses, and hosted grants were outside runtime coverage. |
| Input bounds and oversized image | Client rejected a 10 MB + 1 byte file before scanning. The API rejected oversized base64, blank math, and an empty class label. The normal upload and rotation flow worked. Image format validation verifies the data URL shape at the API boundary. |
| XSS | Source review covered the shared math renderer. KaTeX receives `trust: false`, size and expansion limits, and text fallback rendered by React. No XSS payload or runtime exploit was tested. |
| Prompt injection | Source review confirmed role-separated input, response shape/range validation, and allowlisted question and hints. Unit assertions check the guidance allowlist and mock tests check ordinary valid and malformed provider outputs. These controls do not independently establish that the selected step, label, or transcription is accurate. Adversarial prompt testing was outside runtime coverage. |
| API keys | A synthetic server-side credential marker appeared in the mock model request header and was absent from page HTML and 11 loaded first-party JS file responses. Build/deployment secret stores and real credentials were outside scope. |
| Student privacy | Demo uploads produced no scan request. A read-only schema check of the synthetic audit database found only event ID, skill, class code, time and resolution state in Diagnosis. The connected flow sends images or work text to the provider. Provider retention, deployment logs, shared-browser separation, and school authorization remain relevant before classroom use. |
| Analytics and mastery integrity | Ordinary repeated submissions altered counts, and source confirms the prior and session state are client controlled. No exploit reproduction, state forgery, rate-limit evasion, or security stress load was performed. |

## Reliability and performance

- **Navigation.** Across 21 loopback route loads in the final supplemental run, median time to first byte was 11 ms and median DOMContentLoaded was 72 ms. Median elapsed time to the selected page readiness check was 364 ms, p95 was 1,138 ms and the slowest was 1,317 ms. Readiness included the practice field or teacher export control on those routes and otherwise a visible page heading. Measurements combine cold and warm requests across viewport sizes and do not represent Web Vitals.

- **Successful local traffic.** For 12 ordinary practice generations p50 was 10.4 ms and p95 was 12.6 ms. For 12 ordinary aggregate reads p50 was 12.1 ms and p95 was 16.0 ms. Eight concurrent diagnoses recorded correctly with p50 109.6 ms and p95 151.5 ms. The concurrent p95 is the sample maximum. Browser navigation and UI-ready measurements are in the browser log. These are Windows loopback measurements during the audit and do not establish production latency or throughput.
- **Recovery.** Offline practice submission offered Retry and resumed when the network returned. Session counts survived page refresh. Blocked browser storage triggered the temporary-progress notice. The database and model mock failure results document the 400 handling defect. The simulated provider timeout returned in about 11.04 seconds. A normal remote diagnosis that finds an error makes three sequential upstream requests.
- **Persistence.** SQLite retained the verified correction after restart. The seeded application ran normal concurrent operations without observed write loss at the tested load. Durable Supabase behavior, distributed rate limiting, multi-instance failover, device-specific camera permissions, and production response-time percentiles remain unmeasured.

## Scores and competition assessment

| Dimension | Score | Reason |
|---|---:|---|
| Mathematical accuracy | 6/10 | Strong first-error detection on the supported bank. False acceptance of nonlinear and undefined work and rejection of valid fractional notation are material tutoring failures. |
| AI reliability | 4/10 | The implementation can defer and produces allowlisted hints. Its trained-label coverage was 24/72 correct on shifted forms. Live model quality and OCR accuracy are unknown. |
| Security | 3/10 | Server-only credential handling, bounded fields, and demo isolation helped. Classroom authorization, paid-model quotas, and integrity controls are absent at the application boundary. |
| Accessibility | 7/10 | Keyboard skip link, visible accessibility controls, language persistence, and responsive route checks passed. The film has burned-in English captions and a transcript. Full screen-reader, touch-device, contrast-ratio, and WCAG assessment remain open. |
| Usability | 7/10 | Main homework, practice, teacher, and demo flows worked. Unsupported notation, retry omissions, misleading toolbar controls, and shared-browser progress can confuse learners. |
| Performance | 7/10 | Local navigation and small-batch API reads and writes were responsive. Connected-mode sequential calls and a full 11-second timeout affect perceived latency, and production load was unmeasured. |
| Overall competition readiness | 6/10 | A credible synthetic demo and explanation of method. Safe classroom deployment and evidence of learning improvement remain future work. |

For the Student Standard Track, the walkthrough demonstrates an educational use case and the method behind it. The competition's scoring guide also weighs research accuracy, student safety and data security, and communicating practical implementation. Include independent results along with the app's development benchmark, identify the latter as synthetic, and avoid claims about student improvement or OCR accuracy. The repository contains a proposal workbook and film, while the final team proposal PDF, original-work timeline, permission forms, registration, and citations were outside this audit. ORISE requires a compliant proposal PDF and an accessible video link for the track. [Official judging guide](https://orise.orau.gov/si-challenge/resources/scoring-guides.html) · [Official requirements](https://orise.orau.gov/si-challenge/complete-the-challenge/requirements.html) · [Timeline](https://orise.orau.gov/si-challenge/about/timeline.html)

## Prioritized remediation plan

The Student Standard Track deadline is **December 23, 2026 at 2 p.m. Pacific**. Registration closed December 18. Team registration was unverified. For a registered team, the most time-sensitive work is documenting demo boundaries, correcting the preview and uncertainty claims, and validating the submission PDF and public video access. ORISE specifies a single PDF of up to 30 MB, at most ten content pages plus a title page, type of at least 12 points, and a password-free video link on the title page. The team should disclose the tools used to develop and evaluate the project. [Official timeline](https://orise.orau.gov/si-challenge/about/timeline.html) · [Student requirements](https://orise.orau.gov/si-challenge/complete-the-challenge/requirements.html)

1. **Protect classroom data before enabling private classes.** Add authenticated class membership and teacher-scoped reporting, restrict hosted database privileges, separate synthetic data, enforce ingress and provider request budgets, and verify least-privilege controls in a staging environment. Resolve P1 findings S-01 and S-02.
2. **Make the math preview, checker and feedback agree.** Use the same parsed expression for preview and evaluation, implement affine reduction and domain checks, and reject unsupported forms. Add exact rational comparison. Preserve deferrals through teacher reports and practice selection immediately. Test that a deferred result stays unclassified and that a restatement prompts a new attempt. Resolve M-01 through M-06 and AI-02.
3. **Make failures recoverable.** Implement typed error responses, response validation, retry-safe diagnosis writes, and a single request deadline. Run malformed-response, network, process restart, duplicate write, and data durability cases in CI.
4. **Improve confidence in diagnosis quality.** Add operation-aware classifier inputs, define expected coverage by class, and display calibrated uncertainty with opportunities for teacher review. Prepare a fresh unseen evaluation set before tuning. Measure model and OCR quality on consented or licensed inputs once a provider is configured. Keep reference labels about mathematical operations distinct from inferences about student intent.
5. **Finish presentation and classroom UX.** Align symbols with the parser, stop camera capture when changing inputs, plan draft and shared-browser behavior, verify physical cameras and mobile touch, and test with screen readers. Report both development and independent synthetic results. Review Prisma advisories, rerun the production build and complete the team submission requirements.

No production functionality was edited during this audit. The workspace additions are the audit utilities, synthetic local test data, logs, and screenshots. Remediation is pending user approval.
