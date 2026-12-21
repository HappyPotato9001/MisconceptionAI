# Release-candidate remediation verification

This work addresses RC-01 through RC-07 from the independent audit of `c78fd57`. The implementation is on `codex/rc-audit-fixes`. The production application and tests were built at `7fc4352`, using a clean staging directory, synthetic credentials, separate SQLite databases, and a network-isolated PostgreSQL 17.11 instance.

## Before and after

| Executed check | `c78fd57` | With fixes |
| --- | ---: | ---: |
| Original worksheet benchmark | 279/280 | 279/280 |
| Independent worksheet benchmark | 285/300 | **300/300** |
| Existing 150-case classifier evaluation, standalone | 89/150 | **113/150** |
| Existing 150-case classifier evaluation, worksheet | 74/150 | **92/150** |
| New 170-case holdout, standalone | 115/170 | **140/170** |
| New 170-case holdout, worksheet | 80/170 | **95/170** |
| Repository unit tests | 23/23 | **26/26** |
| Repository Playwright scripts | 9/9 | **10/10** |
| Repository local integration checks | 16/16 | **17/17** |
| Repository math holdout and notation checks | 54/54 | **54/54** |
| Earlier 34-case classifier holdout | 31/34, 3 deferred | **33/34**, 1 deferred |
| Independent HTTP scenarios | 15/16 | **16/16** |
| Independent Chromium scenarios | 13/15 | **15/15** |

The original worksheet score preserves its original key. M261 expects the checker to reject `x=|3|`. Both releases support constant absolute value, so M261 remains the only literal mismatch. All 15 previously failing no-solution cases now pass. The 300-case deck still rejects all 90 undefined, unsupported or malformed sequences. [Benchmark rows and confusion matrices](benchmarks.json), [benchmark summary](benchmarks.log), [unit results](unit.log), [notation and math holdout](math-holdout.log), [earlier classifier holdout](classifier-holdout.log).

### Classifier details

Each cell shows baseline → updated. Precision, recall and F1 are macro averages across the 17 categories. Selective accuracy uses only specific predictions. Overall accuracy uses every pair.

| Deck and mode | Accuracy | Precision | Recall | F1 | Deferred | Selective accuracy |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 150-case regression, standalone | 59.3% → 75.3% | 83.4% → 94.1% | 58.8% → 74.8% | 64.5% → 80.3% | 30.7% → 24.7% | 85.6% → 100.0% |
| 150-case regression, worksheet | 49.3% → 61.3% | 65.8% → 70.6% | 48.8% → 60.8% | 52.5% → 63.5% | 6.0% → 4.0% | 83.1% → 100.0% |
| 170-case fresh holdout, standalone | 67.6% → 82.4% | 86.3% → 94.1% | 67.6% → 82.4% | 73.3% → 86.3% | 29.4% → 17.6% | 95.8% → 100.0% |
| 170-case fresh holdout, worksheet | 47.1% → 55.9% | 62.7% → 64.7% | 47.1% → 55.9% | 51.8% → 58.8% | 8.8% → 2.9% | 94.1% → 100.0% |

The fresh holdout has ten labeled synthetic pairs per category. The SHA-256 manifest was written before the classifier rules changed. The evaluation checked that the frozen pairs differed from the 150-case deck and the archived pairs listed in the benchmark runner. The 150-case results are regression evidence. There was one synthetic labeler, and examples within a family share structures. A later source review identified an equation containing a neutral term that could still trigger a one-sided diagnosis. The fix used a separate unit case and left the scores on both frozen decks unchanged.

The worksheet rejected 60 fresh pairs as unsupported and detected a false opening equality in 10 more, before seeing the intended transition. Of the 100 eligible fresh pairs, the updated worksheet gave 95 correct specific diagnoses and deferred on five. This coverage gap remains visible in the all-pairs denominator. The standalone classifier can recognize some contextual and nonlinear patterns that the arithmetic and affine worksheet parser cannot grade. No subset establishes real-student or live-provider accuracy. [Frozen holdout](../../tests/fixtures/rc-fixes-holdout.json), [freeze manifest](../../tests/fixtures/rc-fixes-holdout-manifest.json), [runner](../../tests/tools/rc-benchmarks.mjs).

## Defect evidence

| Finding | Implementation and regression |
| --- | --- |
| RC-01 | The step reader keeps equation-solving context as a variable disappears. It compares exact solution sets for unique solutions, identities, and contradictions. A standalone false numeric equality still flags a math error. The 15 no-solution cases now match their keys. [Tests](../../tests/steps.test.ts) |
| RC-02 | Correction verification compares the repaired line with the last valid line. It rejects repeated forms, cancelling wrappers, and equivalent equation changes with no reduction in work. Tests accept legitimate expansion, isolation, and balancing steps. The progress heuristic targets supported linear work and may reject an equally complex intermediate step. [Tests](../../tests/steps.test.ts) |
| RC-03 | Duplicate submissions refresh the category atomically in SQLite and PostgreSQL. They keep the event ID and resolution. Both directions were verified with the connected provider stub and the PostgreSQL function. Deferred repeats leave the ranking and warm-up on the next report request. Confirmed repeats restore them without a duplicate event. [SQLite evidence](repeat-verdict-evidence.json), [SQL regression](../../tests/hosted-update.sql), [PostgreSQL run](postgres.log) |
| RC-04 | An uncertain diagnosis displays the neutral follow-up and links to a skill chooser. No skill or task is inferred from deferral, and correction credit does not update a specific skill estimate. Selecting a skill explicitly restores any existing draft. [Observed values](uncertain-practice-evidence.json), [chooser screenshot](screenshots/uncertain-practice-chooser.png) |
| RC-05 | The one-sided rule requires evidence of performing or omitting an inverse operation. Arithmetic inside an equation can get sign, decimal, or generic arithmetic feedback, and an unexplained change can defer. Both reported examples now receive the expected pattern in the classifier and worksheet. [Unit regression](../../tests/remediation.test.ts), [case results](benchmarks.json) |
| RC-06 | The English and Spanish Impact and teacher pages explain classroom credentials, role-gated reports, pseudonymous storage, and connected AI processing. [Browser regression](../../tests/rc-practice.mjs) |
| RC-07 | Each tab and classroom scope stores the active task and draft by skill. Explicit skill switches synchronize the deep-link parameter, preserving other drafts and restoring the active one on refresh. The app migrates the previous single-task draft format. [Browser regression](../../tests/rc-practice.mjs), [observed values](deep-link-draft-evidence.json) |

## Rollout and remaining limits

Reapply the checked-in `prisma/hosted.sql` in hosted staging and then production before enabling the fixes for hosted classes. The migration changes the existing function in place and keeps grants and older records. It does not reclassify old rows retroactively. A subsequent diagnosis refreshes the deduplicated event. The baseline commit is still available. Revert the implementation commits in reverse order if required. Keep the old anonymous RPC grants revoked during rollback. [Hosted migration](../../prisma/hosted.sql).

Hosted REST integration, live handwriting, live provider accuracy and real student outcomes remain unverified. The camera and vision tests use a synthetic camera or mocked response. Browser checks cover Chromium emulation and selected accessibility controls. Drafts use per-tab storage and are subject to its existing two-hour limit. The grader supports exact arithmetic and single-variable linear equations and continues to decline unsupported steps.

The first build exposed a missing TypeScript return type in the recursive pattern matcher. The build passed after adding it. The first repository browser run included two data utilities through its top-level test discovery. The utilities now live in `tests/tools/`, and the frozen generator still prevents writes over an existing deck. [Production build log](build.log), [repository integration results](existing-browser/regressions.json), [repository Playwright results](existing-browser/existing-browser.json), [independent HTTP and Chromium results](release-checks.json).

## Competition readiness

**8/10 for the prepared competition demonstration, up from 7/10.** Demonstrate the prepared transcription, verified correction, practice, and teacher warm-up. The Judge workflow and bundled walkthrough were exercised in Chromium. The strongest new evidence is the repaired worksheet behavior and the consistency between uncertain feedback and the teacher report. The synthetic holdout measures visible operations in a limited set of transitions. A hosted classroom rollout still needs the database function update and validation with the configured services. [Judge warm-up screenshot](screenshots/judge-class-warmup.png).

## Reproduce the benchmarks

Run `node tests/tools/rc-benchmarks.mjs` with Node 24 and the project dependencies installed. The script reads the frozen inputs in `output/rc-audit` and `tests/fixtures`. It uses the archived `c78fd57` tree at `output/rc-audit/snapshot` by default. Pass a different path to that archive as the first argument if needed. The original freeze remains available independently.
