# CampusCart — Windows Test Report

**Result: PASS**  
Completed: 19 December 2026, 22:57 PKT (Asia/Karachi).

CampusCart is installed and running at **http://localhost:3100**. The desktop CampusCart shortcut and its launcher files are present.

## Results

| Check | Result |
| --- | --- |
| Clean dependency installation from lockfile | PASS |
| Production build: shared package, Angular, Express API, Next.js | PASS |
| TypeScript checks: API, Next.js, Angular | PASS |
| Automated unit, API, filesystem and persistence tests | 20 passed; 0 failed; 0 skipped |
| Chrome browser workflow groups | 12 passed |
| Browser runtime errors | 0 |
| npm dependency audit | 0 known vulnerabilities at test time |
| Application source/configuration comparison | 59 files matched the installed project |
| Final installed homepage and Angular companion | HTTP 200 |
| Final installed API health | ok |
| Installed catalog after testing | 12 products; unchanged from baseline |
| Temporary browser-test server cleanup | Ports 3200 and 4201 released |

Environment: Windows 11, Node.js 24.15.0, MongoDB 8.2.4, installed Google Chrome, production Next.js build.

## Automated tests

- health, structured 404, request logging headers, malformed JSON
- catalog filtering, sorting, pagination, populated seller and stock virtual
- registration cannot assign admin role and invalid login is rejected
- HttpOnly cookie, no password disclosure, protected routes, role checks and origin guard
- admin product CRUD and server validation
- cart rejects invalid stock and duplicate concurrent edits remain one line
- checkout uses database prices, clears cart, decrements stock and is idempotent
- order ownership, cancellation restores stock only once, illegal transition rejected
- concurrent checkout cannot oversell the last item
- failed multi-item checkout rolls back every stock change
- private note CRUD, isolation and export
- admin order fulfillment transitions and dashboard population
- logout revokes the server session and copied old cookies no longer work
- demo seeding preserves renamed products, edited stock and deleted notes
- core HTTP/URL server handles greeting, validated math, search and 404
- currency totals use integer cents
- typed inventory rejects duplicates and invalid quantities and returns copies
- CSV quotes values and neutralizes spreadsheet formulas
- filesystem notes create, read, append, duplicate refusal, path confinement and delete
- WiredTiger data survives a database stop and restart without cleanup

## Chrome browser workflows

1. Desktop catalog, filters, search, sorting and persistent theme.
2. Student login, add to cart, quantity update and pickup checkout.
3. Notes create, edit, complete, delete; dashboard and student role restrictions.
4. Private notes text download and admin inventory CSV download.
5. Admin login, inventory create/edit/remove and order fulfillment.
6. Real Angular catalog, ngModel search, Input/Output cart, DI and status directives.
7. 390px mobile layout, navigation and complete 13-lab guide.
8. New student registration and automatic sign-in.
9. Empty product search and nonexistent product error state.
10. Invalid login feedback, password visibility and successful retry.
11. API gateway origin protection, bounded body, private export and HttpOnly session.
12. API outage gateway response, visible error, recovery retry, session and data persistence.

Downloads were checked by filename and actual downloaded content. The recovery workflow stopped only the isolated test API, checked the gateway's 502 response and visible retry state, restarted that API, and confirmed that the same session and saved note still worked.

## Isolation and final verification

Tests ran from a separate QA copy at `C:\ProgramData\SentinelX\workspace\CampusCart-QA-20261219`, with temporary test databases. Checkout, inventory mutations, registrations, and note edits used test data.

The installed application remained on ports 3100/4100 with its database on 27117. Its catalog matched the pre-test baseline. The existing MongoDB service on 27017 retained its original process, as did the installed CampusCart database. No existing database was reset, reseeded, or deleted, and TrackSense files were not changed.

The first expanded browser run stopped because a test selector matched both the login validation alert and Next.js's route announcer. The selector was scoped to the login form; the full rerun passed. No application source change was required.

MongoDB tests used the installed 8.2.4 binary with separate temporary data directories. The test library printed a version-selection notice because its default requested version is 7.0.24; all database tests passed against 8.2.4.

## Saved results on the PC

- Installed project: `C:\ProgramData\SentinelX\workspace\CampusCart`.
- Final receipt: `windows-final-test-receipt.json` in the installed project and QA directory.
- This report: `WINDOWS_TEST_REPORT.md` in the installed project.
- Detailed build, typecheck, audit, automated-test and browser logs remain in the QA directory.
- Final browser result: `test-results\browser-checks.json` in the QA directory.

The completed checks cover the project's implemented local workflows. CampusCart uses pay-at-pickup orders; live payment processing and external email/SMS services are outside those workflows.
