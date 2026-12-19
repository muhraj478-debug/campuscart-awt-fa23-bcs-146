# Verification record

Verified on **19 December 2026** in the supplied Linux build environment using Node.js 24.24.0. Tests use real MongoDB 7.0.24 processes and an actual Chromium browser. Windows launch scripts are provided, but were not executed on Windows.

| Check                             | Result                         | What it establishes                                                                                   |
| --------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Dependency installation           | Passed                         | npm workspaces and the dependency lockfile resolve                                                    |
| TypeScript                        | Passed                         | Express API, Next.js application, shared imports, and Angular source compile                          |
| Production build                  | Passed                         | Shared package, Angular bundle, compiled Express API, and optimized Next.js pages build               |
| API/domain/core/persistence tests | **20 passed, 0 failed**        | Catalog, auth, authorization, validation, concurrency, rollback, notes, CLI, and persistence behavior |
| Browser workflow checks           | **7 passed, 0 runtime errors** | Main user journeys work against the compiled production application                                   |
| Mobile layout                     | Passed at 390 × 844            | Navigation works and the marketplace has no horizontal document overflow                              |
| Production dependency audit       | Passed                         | No known vulnerabilities reported by npm audit --omit=dev at packaging                                |
| Docker runtime                    | Not executed                   | Docker files were provided and reviewed; a Docker engine was unavailable                              |

## Automated test coverage

The 20 Node tests cover health and OpenAPI access; structured errors; catalog search/filter/sort/pagination; references and the inStock virtual; registration/login; rejection of role assignment; HttpOnly cookies; role and origin checks; admin product CRUD; concurrent cart edits; database-price checkout; idempotency; order ownership; cancellation and stock restoration; last-item concurrency; full checkout rollback; note privacy and export; order fulfillment; dashboard and CSV; session revocation; non-destructive seed behavior; raw HTTP/URL routes; monetary totals; TypeScript inventory constraints; CSV formula handling; filesystem notes; and database persistence across a stop/restart.

The seven browser workflows are:

1. Desktop catalog, category/price/search filters, sorting, and a persistent dark/light theme.
2. Student sign-in, add-to-cart, quantity change, pickup selection, and checkout.
3. Notes create/edit/complete/delete, dashboard display, and student restrictions on admin UI.
4. Administrator sign-in, product create/edit/remove, and order fulfillment.
5. Real Angular catalog, two-way search, Input/Output events, shared DI cart, and status directives.
6. Mobile catalog, sidebar navigation, and all 13 lab concept cards.
7. New student registration and automatic sign-in.

## Reproduce

```powershell
npm ci
npm run setup
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Stop the normal development server before running browser checks because the isolated test servers use ports 3100 and 4100. Browser tests create their own database and do not use the ordinary `.data/mongo` application database. Their server logs and result JSON are written to `test-results`.

In this environment, the ordinary Playwright CDN download was blocked. Browser checks used an available serverless Chromium 158 executable with normal browser origin protections enabled; the tests remain compatible with a standard Playwright Chromium install on the user's computer.

## Scope of the result

These checks establish the included local coursework workflows. They are not a claim of independent security certification, cross-browser coverage, load-testing, successful public deployment, or executed Docker/Windows validation. No paid infrastructure was provisioned.
