# MisconceptionAI QA remediation

**Demo readiness is 7.5/10, up from 6/10 in the original audit.** Exact math checks, corrected previews, a working judge flow, and separate handling of uncertain diagnoses improve the quality of the demonstration. Live OCR accuracy and learning outcomes remain unmeasured. For private classroom deployment, S-01 and S-02 are verified locally and through the hosted adapter mock. Their hosted grants, persistence, and quotas still need staging verification.

## Architecture and rollback

- The step checker parses one syntax tree and compares exact rational constants, affine coefficients, and equation roots. It rejects unsupported syntax and undefined intermediate operations. Preview renders that same syntax tree. Practice numeric answers keep the existing tolerance and support numeric roots and π.
- The classifier looks for evidence of an operation in adjacent steps and uses the prior similarity model for remaining arithmetic patterns. Ambiguity invokes follow-up questions and an unclassified disposition. Reports, exports, warm-ups, and mastery use that disposition independently of the generic hint.
- Private roles come from a server-provisioned roster. Signed browser sessions bind the classroom and member, and privileged database functions accept calls from the backend role. Login and report operations are same-origin. Durable quotas are checked before model calls. A keyed diagnosis fingerprint binds the correction to the member and verified work. An identical checked prefix counts once per member per UTC day. Demo reporting uses synthetic data and gives no access to private records.
- Successful API responses are checked at the client boundary. Recoverable upstream failures offer Retry. Practice stores a two-hour tab draft and classroom-scoped mastery. Camera capture releases tracks on a change of source or departure. The UI locks overlapping submissions, and the database deduplicates repeated diagnoses.
- The SQLite changes are additive. Existing unauthenticated rows remain available for archival purposes and are excluded from private reports. The Supabase migration uses new tables and revokes the old RPC privileges. Back up data before applying schema changes. Roll back individual app commits with Git. Keep the old RPC grants revoked during a rollback. The local audited source baseline is commit `08e125e`.

See the [setup and deployment notes](../../README.md) and the [original audit](../audit/REPORT.md).

## Measurement

The original math and classifier banks were rerun with their original labels. Raw results and confusion matrices are available in [the original-case rerun](evaluation-summary.json) and [the varied-form rerun](varied-classifier.json). The [new classifier set](holdout.json) and [new math and preview set](math-holdout.json) are synthetic. The new labels were assigned from the visible operation by the audit author. They were not reviewed by a second educator. No set estimates classroom learning gains, live provider accuracy, or real OCR accuracy.

The single changed expectation in the original math bank is `x=|3|`. That constant absolute value is now supported exactly. It remains a mismatch against the original label, which expected the syntax to be rejected.

| Metric | Audited baseline | After remediation |
|---|---:|---:|
| Math agreement with original reference | 247/280 (88.2%) | 279/280 (99.6%) |
| First-error detection on supported incorrect work | 115/117 (98.3%) | 117/117 (100%) |
| Accepted valid steps | 104/118 (88.1%) | 118/118 (100%) |
| Original unsupported rows rejected | 28/45 (62.2%) | 44/45 (97.8%) |
| Stress-set classifier accuracy | 24/94 (25.5%) | 91/94 (96.8%) |
| Stress-set deferrals | 67/94 (71.3%) | 3/94 (3.2%) |
| Stress-set macro F1 | 11.3% | 92.2% |
| Trained-label stress subset | 24/72 (33.3%) | 72/72 (100%) |
| Varied classifier accuracy | 25/36 (69.4%) | 35/36 (97.2%) |
| Varied-set macro F1 | 77.5% | 97.2% |
| Varied-set deferrals | 9/36 (25.0%) | 0/36 (0%) |

The new classifier set scored 31/34 (91.2%) with three deferrals, no wrong labels among issued predictions, and 92.2% macro F1. The worksheet checker could flag 23 of those 34 examples. The other 11 required notation outside its supported verification grammar. The new math set passed 48/48 step sequences and six rendered-expression round trips.

The development benchmark reached 24/24 specific labels after the operation checks were introduced. That set remains a development check and is separate from the fresh evaluation.

I reviewed all original classifier misses by operation family. Structural checks recovered previously deferred distribution, precedence, balance, and simple arithmetic templates, and stopped confusing the original fraction multiplication cases with addition. The remaining misses are visible in the case files. Combining a number and a variable can match both an unlike-terms and a regrouping rule, so the model defers. Nonlinear square patterns defer when their algebraic form cannot be corroborated by the supported reducer. One varied arithmetic case with a parenthesized negative operand still gets sign-flip guidance based on similarity. The results apply to these synthetic cases and are not a calibration of the model.

## Regression mapping

| Finding | Verification |
|---|---|
| M-01, M-02 | Symbolic unit tests reject nonlinear and undefined inputs. Original and fresh math banks rerun. |
| M-03, M-04 | Exact fractional equations, large-integer differences, and small decimal differences have direct assertions. |
| M-05, U-01 | Preview and backend agree on precedence. Unsupported operators are absent from the toolbar and rejected by the parser. |
| M-06 | Correction tests reject restatement and accept valid alternatives. |
| AI-01 | Operation-specific unit tests and two unchanged classifier banks plus the new holdout. |
| AI-02 | Production API regression checks persisted uncertainty and exclusions from skill counts. |
| S-01 | Unit and production API checks cover student, teacher, and anonymous application permissions. |
| S-02 | Streaming limits and the quota-refusal branch are checked. The mock Supabase and AI services confirm refusal occurs before a paid call. SQLite records ordinary concurrent requests through its durable budget path. |
| S-03, U-02 | Playwright checks refresh recovery and a distinct member's draft. |
| S-04 | npm audit reports zero advisories after both overrides. Prisma schema generation, push, and build use the overridden packages. |
| S-05 | Chromium synthetic camera tracks end after a sample is chosen. |
| R-01, R-02 | Mock upstream failures and malformed success responses exercise the recovery path. |
| R-03 | Repeated submissions with equivalent formatting return the same event ID. |
| R-04 | Local authenticated events survive server restart. The no-storage path rejects private requests. Hosted durability needs a real staging check. |

## Original audit expectations

I replayed the original supplemental browser, follow-up, API, mock, and restart scripts against the new build. Their original assertions produced the counts below. The current suite exercises the changed behaviors with authenticated, synthetic classroom fixtures. [Original rerun results by group](original-audit-rerun.json)

| Original script group | Before | After |
|---|---:|---:|
| Supplemental browser | 19/24 | 19/24 |
| Correction, privacy, and usability follow-up | 15/23 | 21/23 |
| Local API and integration | 5/6 | 2/6 |
| Mock provider, credential, and outage | 3/6 | 1/6 |
| SQLite process restart | 1/1 | 0/1 |

The five supplemental misses were the fixture that still returned HTTP 400 for an upstream outage, an unauthenticated class export, the old class-switch form, an assertion for ten symbols where six supported toolbar symbols remain, and a legacy uncertainty fixture without membership. The follow-up script still expects the old database metadata columns and uses the old unauthenticated switch form. The older API and provider scripts use guest access, the old cloud key name, and a three-call model contract. The restart assertion could not run its data check because the older fixture setup was denied. The current restart test authenticated successfully and checked the previously recorded aggregate.

All 23 unit tests, nine Playwright workflows, and 16 local regression workflows passed. The production build succeeded. The advisory scan reported zero open findings in the current production dependency tree. The Challenge and Review scripts now derive their counts from the in-app evaluation. Unit assertions retain the original development examples and require correct or deferred labels. The [current browser results](existing-browser.json), [regression results](regressions.json), [unit log](unit.log), [production build log](build.log), and [advisory scan](npm-audit.json) record these checks.

Reproduction uses Node 24.14.1. Prepare a dedicated SQLite fixture first, build the app, then run the [loopback test harness](../../tests/local-checks.mjs) with Chromium available to Playwright. It generates synthetic classroom credentials at runtime. The retained benchmark scripts and data are listed in [the original audit](../audit/TEST-TOTALS.md).

## Remaining verification limits

Tests use local SQLite, Chromium, and loopback mocks. The hosted SQL migration, service-role grants, and quotas across real hosted instances require staging verification. Actual cameras, human accessibility testing, independent student evaluation, and deployment load remain outside these runs. Private progress is local and remains an estimate. Some of the 17 classifier patterns require context beyond the worksheet verifier's supported symbolic language. Those cases cannot receive verified correction credit through the worksheet API.
