# CampusCart

**A full-stack campus marketplace and personal study workspace for CSC337 Advanced Web Technologies.**

The main application is **Next.js + React + TypeScript**. A real **Express API** and **MongoDB/Mongoose database** handle accounts, product inventory, shopping carts, pickup orders, and private notes. A separate Angular companion demonstrates the Angular concepts from the supplied lab manual against the same API.

## Run on Windows

1. Install **Node.js 24 LTS** from https://nodejs.org.
2. Extract this project into its own folder and open that folder in VS Code.
3. Double-click **START-WINDOWS.cmd**, or run the commands below in PowerShell.

```powershell
npm ci
npm run setup
npm run dev
```

Open **http://localhost:3100** after the API and web server report that they are ready. The first startup downloads a real MongoDB executable, so allow internet access and wait for the database. MongoDB then stores data in `.data/mongo`; stopping the app does not delete it. No separate database installation, Docker, Atlas account, or paid service is needed for this local option.

The same npm commands work on macOS and Linux; `./start.sh` is also included. Use the **localhost** URL consistently because the API checks the configured origin. The frontend uses port **3100**, the API **4100**, and the database **27017**.

Stop with **Ctrl+C**. Restart with `npm run dev`. Keep `.env` and `.data` to retain the same accounts and data. `npm run setup` preserves an existing `.env` and creates a random JWT secret only when none exists.

## Demo accounts

| Role          | Email                    | Password           |
| ------------- | ------------------------ | ------------------ |
| Student       | student@campuscart.local | CampusStudent!2026 |
| Administrator | admin@campuscart.local   | CampusAdmin!2026   |

The sign-in page can fill either account for you; click **Sign in** after filling. Demo users and 12 products are inserted automatically when `SEED_DEMO=true`. Existing products, stock, orders, passwords, and notes are preserved. Known demo accounts are intended for local coursework; the API refuses demo seeding in production mode.

## What is complete

- Responsive marketplace, product details, keyword/category/price/stock filters, sorting, and pagination.
- Registration, login, logout, bcrypt password hashing, expiring JWT sessions in HttpOnly cookies, and administrator authorization.
- Database-backed per-user cart, quantity changes, item removal, campus pickup checkout, and order history.
- Transactional checkout, server-calculated prices, idempotent order creation, stock checks, and cancellation with stock restoration.
- Administrator inventory create/read/update/remove, stock management, order fulfillment, and CSV export.
- Private study-note create/read/update/delete, completion status, search, filtering, and text export.
- Database-derived dashboard, light/dark mode, accessible form labels, focus-managed dialogs, error/empty/loading states, and mobile navigation.
- Actual Angular companion with components, binding, Input/Output, structural and attribute directives, and dependency-injected shared state.
- Node HTTP/URL example, filesystem notes CLI, TypeScript inventory class, tests, API reference, Docker files, and a lab-by-lab concept map.

Orders use **pay at pickup**. No online payment is processed. This is a campus coursework application; it does not send emails or SMS, connect to university systems, or provide courier shipping. Product illustrations and stock are sample coursework data. The Angular learning cart is deliberately independent from the persisted Next.js cart and does not place orders.

## Useful pages

| Page               | URL                                                          |
| ------------------ | ------------------------------------------------------------ |
| Marketplace        | http://localhost:3100                                        |
| Sign in / register | http://localhost:3100/login · http://localhost:3100/register |
| Cart / orders      | http://localhost:3100/cart · http://localhost:3100/orders    |
| Private notes      | http://localhost:3100/notes                                  |
| Dashboard          | http://localhost:3100/dashboard                              |
| Admin inventory    | http://localhost:3100/admin                                  |
| Lab coverage       | http://localhost:3100/labs                                   |
| Angular companion  | http://localhost:3100/angular-lab/index.html                 |
| API health         | http://localhost:4100/api/health                             |
| API static page    | http://localhost:4100                                        |
| OpenAPI schema     | http://localhost:3100/api/openapi.json                       |

## Project layout

| Folder                     | Purpose                                                                                 |
| -------------------------- | --------------------------------------------------------------------------------------- |
| `apps/web/app`             | Next.js App Router pages and the same-origin API gateway                                |
| `apps/web/components`      | Reusable React screens, forms, providers, cards, and dialogs                            |
| `apps/web/public/products` | Local original SVG product illustrations                                                |
| `apps/api/src`             | Express server, configuration, Mongoose models, middleware, and seed logic              |
| `apps/api/src/routes`      | Auth, catalog, cart, orders, notes, and dashboard REST routes                           |
| `apps/angular-lab/src`     | Real Angular companion application                                                      |
| `packages/shared/src`      | Domain types, money calculations, type guards, and generic inventory class              |
| `scripts`                  | Setup, persistent local MongoDB, filesystem CLI, core HTTP example, and packaging       |
| `tests`                    | API/domain integration tests and real-browser workflow tests                            |
| `docs`                     | Lab coverage, API requests, architecture, demo steps, troubleshooting, and verification |

## Commands

| Command                                                       | Purpose                                                                      |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `npm ci`                                                      | Install the exact versions from the lockfile                                 |
| `npm run setup`                                               | Generate local configuration and build the shared package                    |
| `npm run dev`                                                 | Start persistent MongoDB, Express, and Next.js together                      |
| `npm run dev:external`                                        | Start Express and Next.js using an existing configured MongoDB replica set   |
| `npm run db`                                                  | Run only the persistent local MongoDB process                                |
| `npm run build`                                               | Build shared types, Angular, the API, and the production Next.js application |
| `npm start`                                                   | Start the compiled API and web app; run the database separately              |
| `npm run typecheck`                                           | Check API, Next.js, and Angular TypeScript                                   |
| `npm test`                                                    | Run isolated MongoDB integration and domain tests                            |
| `npx playwright install chromium`                             | Install the browser for optional browser tests                               |
| `npm run test:e2e`                                            | Exercise production builds in Chromium with an isolated test database        |
| `npm run basic-server`                                        | Node core HTTP/URL example on port 4200                                      |
| `npm run inventory-demo`                                      | Demonstrate the generic TypeScript inventory class                           |
| `npm run notes -- create revision "Revise React hooks"`       | Create a CLI text note                                                       |
| `npm run notes -- view revision`                              | Read the CLI note                                                            |
| `npm run notes -- append revision "Review useEffect cleanup"` | Append to an existing note                                                   |
| `npm run notes -- delete revision`                            | Delete that CLI note                                                         |

For `npm start`, use a second terminal with `npm run db`, or configure `MONGO_URI` for another replica set. The development launcher handles the database for you. On restricted networks, use the existing-database or Docker option in [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md).

## Docker option

With Docker Desktop running and `.env` generated by `npm run setup`:

```powershell
docker compose up --build
```

Open http://localhost:3100. MongoDB is private to the Compose network. The API and web ports are bound to your local machine. To stop while preserving named volumes:

```powershell
docker compose down
```

The included Compose file is for local demonstrations. See the deployment notes before using a public host. A working Docker engine was unavailable in the build environment, so the container route is supplied but was not runtime-tested.

## Documentation

Start with [docs/DEMO.md](docs/DEMO.md), then [docs/LAB_COVERAGE.md](docs/LAB_COVERAGE.md). For implementation details see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/API.md](docs/API.md), and [docs/VERIFICATION.md](docs/VERIFICATION.md). The root PDF guide is a readable companion; the source remains authoritative.

The lab manual's 13 teaching labs are represented. Labs 08 and 15 are exams. Next.js replaces CRA/Vite scaffolding and provides the main routing. Angular is a genuine separate companion, not the main frontend. This integrates the lab concepts into one project rather than copying every standalone classroom exercise.

## Final Windows verification (19 December 2026)

The installed project passed a fresh production build, TypeScript checks, 20 automated tests and 12 Chrome workflow groups with zero browser runtime errors. The npm audit found zero known vulnerabilities at verification time. See [docs/WINDOWS_TEST_REPORT.md](docs/WINDOWS_TEST_REPORT.md). The latest coursework report is [CampusCart_Final_Project_Report.pdf](CampusCart_Final_Project_Report.pdf).

The demonstrated Windows installation uses a separate MongoDB instance on port 27117 to preserve an existing service on 27017. Configure `MONGO_PORT` and the matching `MONGO_URI` in your own `.env`; `MONGO_BINARY_PATH` and `MONGO_BINARY_VERSION` optionally select an installed MongoDB binary. `Start-CampusCart.cmd` starts an already-built installation after dependency installation, setup and `npm run build`. The `.env` and `.data` directories are excluded from Git.
