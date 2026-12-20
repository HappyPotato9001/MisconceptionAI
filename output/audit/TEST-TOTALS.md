# Test totals and reproduction

| Check group | Executed | Passed | Failed |
|---|---:|---:|---:|
| Existing unit tests | 14 | 14 | 0 |
| Existing browser scripts | 9 | 9 | 0 |
| Independent mathematical cases | 280 | 247 | 33 |
| Shifted and extended taxonomy classifier cases | 94 | 24 | 70 |
| Varied trained-label classifier cases | 36 | 25 | 11 |
| Supplemental Playwright workflows | 24 | 19 | 5 |
| Additional correction-verification cases | 16 | 14 | 2 |
| Practice preview and task recovery, class switch, correction UI | 6 | 0 | 6 |
| Local SQLite privacy check | 1 | 1 | 0 |
| Local API and integration checks | 6 | 5 | 1 |
| Mock provider, credential, and outage checks | 6 | 3 | 3 |
| SQLite process restart check | 1 | 1 | 0 |
| Production build | 1 | 1 | 0 |
| npm advisory gate | 1 | 0 | 1 |
| **Total executed** | **495** | **363** | **132** |

Across the two scored classifier banks, the 81 misses were 76 deferrals and five wrong labels. The stress bank, supplementary bank, and nested six-label subset are described separately in the report. The subset contributes to the totals once. Several failures can describe the same defect. A direct checker test and a browser test can each fail on that defect. The npm advisory gate executed and found advisories. Installation and initial configuration were prerequisites. Eight additional ambiguous classifier challenges ran as qualitative probes without pass/fail verdicts.

Tests for draft retention, distinct student progress, repeat submission handling, and meaningful progress on a correction apply classroom-quality expectations chosen for the audit. The current product documents browser-wide progress and session counters, and defines the teacher total in submissions. These findings are identified as design limitations where appropriate. Counts combine checks of different scope and difficulty. They do not estimate a user's probability of success.

**Six validation areas blocked or outside permitted runtime scope**, tracked apart from the executed total.

1. Live remote tutor and classifier accuracy. No provider credentials were available.
2. Live handwriting recognition accuracy. No vision service was configured.
3. Direct hosted Supabase integration and grants. No isolated hosted instance was configured.
4. Unauthorized class or database operations. Assessed by source review without active bypass attempts.
5. Runtime XSS or adversarial prompt-injection attempts. Reviewed defensive controls and exercised normal and malformed contracts.
6. Abusive rate-limit testing or manipulation of mastery and analytics. Reviewed the implementation and exercised normal duplicate/concurrent submissions.

## Reproduce on the audit workspace

The following commands use only synthetic data. The environment should contain the installed dependency lockfile and generated Prisma client. For browser reproduction, install Chromium into the audit cache and run the local harness from the repository root. The harness starts and stops loopback application and mock servers.

```powershell
npm ci
$env:DATABASE_URL = 'file:./qa-audit.db'
node -e "require('node:fs').closeSync(require('node:fs').openSync('prisma/qa-audit.db','a'))"
& node_modules/.bin/prisma.cmd db push
& node_modules/.bin/tsx.cmd prisma/seed.ts
npm test
node output/audit/evaluate.mjs
$env:NEXT_TELEMETRY_DISABLED = '1'
npm run build
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path (Get-Location) 'node_modules/.audit-browser'
& node_modules/.bin/playwright.cmd install chromium
node output/audit/run-local.mjs
node output/audit/run-local.mjs --follow-up
npm audit --omit=dev --json
```

The math and classifier runner supports Node 24's type stripping and imported the actual `DemoProvider` in this run. The supplemental results have separate JSON files. The harness exit represents orchestration status, so read each recorded outcome for case verdicts.

Use a clean audit database and a local environment without real provider credentials. In the audit run, the supplemental browser checks were repeated using `node output/audit/run-local.mjs --browser-only`. The final run used the actual control labels and video transcript, a fake device with permission, coordinates refreshed after canvas scrolling, and a fresh reveal after replay. The final judgments in [browser-audit.json](browser-audit.json) supersede earlier harness attempts. Follow-up outcomes and screenshots are in [follow-up.json](follow-up.json).

[Main report](REPORT.md) · [Math and classifier runner](evaluate.mjs) · [Browser audit](browser-audit.mjs) · [Local API and mock audit](api-audit.mjs) · [Follow-up tests](follow-up.mjs)
