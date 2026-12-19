# Setup and troubleshooting

## Requirements

Node.js 24 LTS, npm, a supported 64-bit Windows/macOS/Linux system, and internet for installing dependencies and the first MongoDB binary download. MongoDB 7 requires a supported OS/CPU; unsupported environments should use a compatible local installation or an external replica set. Later local development uses the cached executable. Source installation does not include node_modules or a database dump.

## Database is still downloading

The first `npm run dev` downloads MongoDB 7.0.24. Let it finish. The API waits while the database starts. If a firewall blocks the binary host, use an installed MongoDB replica set or Atlas and set `MONGO_URI` in `.env`, then run `npm run dev:external`. Alternatively use Docker Desktop with the provided Compose file. No fallback to fake in-memory arrays is used.

The local MongoDB script uses a real process with WiredTiger storage at `.data/mongo`, binds to loopback only, and shuts down without deleting the data directory. The package name `mongodb-memory-server-core` refers to the process-management library, not the project's persistence policy.

## Port already in use

CampusCart uses web 3100, API 4100, local MongoDB 27017, and optional core demo 4200. These frontend/backend ports are separate from the usual TrackSense 3000/4000 ports. If a different MongoDB is already on 27017, configure its replica-set URI and use `npm run dev:external`; do not stop or replace another project's database.

To change web/API ports, update the web scripts, `.env` (`PORT` and `CLIENT_ORIGIN`), and the web server's `API_INTERNAL_URL` environment variable. On PowerShell:

```powershell
$env:API_INTERNAL_URL = "http://127.0.0.1:4100"
npm run dev
```

Next.js does not automatically load the monorepo root `.env` for its own process, so pass `API_INTERNAL_URL` in the shell if you change the backend port. Its default already matches 4100.

## Request origin is not allowed

Use exactly http://localhost:3100 when `CLIENT_ORIGIN` is set to that value. Do not mix localhost and 127.0.0.1 in browser addresses. If deploying another origin, update `CLIENT_ORIGIN` to its exact scheme, host, and port. The Next.js gateway preserves the incoming Origin and must not replace it with an assumed trusted origin.

For direct cookie-based API requests, supply `Origin: http://localhost:3100` with POST/PUT/PATCH/DELETE, as in `docs/campuscart.http`. A bare browser download GET needs no Origin. The API also accepts an existing session JWT as an Authorization Bearer token for trusted REST clients; it does not return JWTs in JSON.

## Transactions require a replica set

Checkout and cart updates require MongoDB configured as a replica set. The supplied local script, test runner, and Compose setup initialize one automatically. A standalone MongoDB server is insufficient. Atlas clusters support transactions with an appropriate configuration. Do not disable transactions to bypass this error.

## Demo products or accounts are missing

The API seeds only when `SEED_DEMO=true`. Products use stable seed keys and insert-only operations. Editing or archiving them does not reset their data or recreate them on restart. Demo study notes are inserted only when the demo student is first created. Registration always creates students, never administrators.

## JWT secret error

Run `npm run setup`. If you already created `.env` manually, put a random secret of at least 32 characters in `JWT_SECRET`. Never replace `.env` simply to restart the project; changing the secret signs out current sessions.

## Production build

```powershell
npm run build
```

In one terminal, run `npm run db`. In a second terminal, run `npm start`. This tests optimized web output and compiled API code locally. Leave `.env` at development settings for the known demo accounts. `next start` serves optimized output regardless of the API's development/demo mode.

A public deployment additionally needs HTTPS, `NODE_ENV=production` for the API, `COOKIE_SECURE=true`, `SEED_DEMO=false`, a private/authenticated managed database or secured MongoDB deployment, actual administrator provisioning, backups, and server-side configuration. The API refuses production mode with insecure cookies or demo seeding. The provided Compose file is a local demonstration configuration, not a public production security template.

## Browser tests

Build first, stop the normal server, then run:

```powershell
npx playwright install chromium
npm run test:e2e
```

This uses a fresh test replica set and does not use your normal database. If your network blocks Playwright's browser CDN, use an installed compatible Chromium by setting `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its executable. System-specific Chromium arguments may be supplied as a JSON array through `PLAYWRIGHT_CHROMIUM_ARGS`. The browser runner writes results beneath `test-results`.

## Docker

Generate `.env` first. `docker compose up --build` starts its own private MongoDB and persistent named volumes. `docker compose down` stops the services and retains those volumes. Do not use volume-deletion commands if you want to keep your data.

The API container runs as a non-root user and stores exports/logs in its writable data volume. MongoDB has no host port published. The Docker path was reviewed statically but could not be executed in the build environment.
