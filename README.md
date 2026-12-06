<p align="center">
  <img src="docs/logo.svg" alt="" width="72" height="72" />
</p>

<h1 align="center">RecallDeck</h1>

<p align="center">
  <strong>Spaced-repetition flashcards that schedule themselves — build decks, study what's due today, and watch retention and streaks grow.</strong>
</p>

<p align="center">
  <a href="https://github.com/YOUR-USERNAME/recalldeck/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/YOUR-USERNAME/recalldeck/actions/workflows/ci.yml/badge.svg" /></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue.svg" /></a>
  <img alt="SvelteKit 3" src="https://img.shields.io/badge/SvelteKit-3-FF3E00?logo=svelte&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white" />
  <img alt="Hono" src="https://img.shields.io/badge/API-Hono%20%2B%20OpenAPI-E36002?logo=hono&logoColor=white" />
  <img alt="Drizzle ORM" src="https://img.shields.io/badge/ORM-Drizzle-C5F74F?logo=drizzle&logoColor=black" />
  <img alt="PostgreSQL 16" src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white" />
</p>

![Dashboard showing cards due per deck, a 14-day streak, the daily goal and a 7-day forecast](docs/screenshots/dashboard.png)

## Why

Most of what we read or study is gone within days. Spaced repetition fixes that by bringing each
fact back right before you'd forget it — but only if the tool makes the daily habit easy. RecallDeck
is a small, self-hostable flashcard app that:

- tells you exactly **what's due today**, deck by deck, in **your** time zone;
- shows the **next interval on every answer button**, so the scheduler never feels like a black box;
- keeps you coming back with **streaks, a daily goal and honest retention stats**;
- lets you bring cards in and out as **CSV**, and automate anything through a documented **REST API**.

## Features

- **Decks & cards** — create, edit, tag, search, filter by state/tag, suspend, reset and delete cards;
  per-deck colour, _new cards per day_ and _maximum reviews per day_.
- **Study session** — learning steps (1 m → 10 m), SM-2 style review intervals with ease factors,
  relearning after lapses, ±5 % interval fuzz, learn-ahead for short steps; keyboard driven
  (<kbd>Space</kbd>, <kbd>1</kbd>–<kbd>4</kbd>) and comfortable on a phone.
- **Daily queue** — due learning cards first, then reviews due before _your_ midnight, then the oldest
  new cards — all within the deck's daily limits.
- **Stats** — current and longest streak, reviews per day (remembered vs. forgot), true retention,
  7-day forecast, card maturity (new / learning / young / mature / suspended), per deck or overall.
- **CSV import/export** — RFC 4180 parsing, header detection, duplicate skipping, per-line error report.
- **Accounts** — email + password (scrypt), `HttpOnly` session cookie or bearer token, sliding
  sessions, password change signs out other devices, rate-limited sign-in.
- **REST API** — 25 endpoints under `/api/v1`, validated with zod, documented by a generated
  [OpenAPI 3.1 document](docs/openapi.yaml).
- **Security** — ownership checks that answer 404 for other users' data, CSP and security headers,
  same-origin checks on cookie-authenticated API writes, row locks when answering cards.

## Screenshots

| Study session                                                                                                       | Deck detail                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| ![Study session showing a revealed card and four answer buttons with interval previews](docs/screenshots/study.png) | ![Deck page with due counts, searchable card list, add-card form and CSV import](docs/screenshots/deck.png) |
| **Stats**                                                                                                           | **Decks**                                                                                                   |
| ![Stats page with streak, retention, reviews-per-day chart, forecast and card maturity](docs/screenshots/stats.png) | ![Deck overview cards with counts and Study buttons](docs/screenshots/decks.png)                            |

<p align="center">
  <img src="docs/screenshots/mobile-study.png" alt="Study session on a phone" width="260" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-dashboard.png" alt="Dashboard on a phone" width="260" />
</p>

## Tech stack

| Layer         | Choice                                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------- |
| Web framework | [SvelteKit 3](https://svelte.dev/docs/kit) with Svelte 5 runes, `adapter-node`                                |
| Styling       | Tailwind CSS 4 with design tokens (`@theme`)                                                                  |
| REST API      | [Hono 4](https://hono.dev/) + `@hono/zod-openapi`, mounted at `/api/v1` in the same process                   |
| Validation    | zod 4 schemas shared by API, form actions and browser                                                         |
| Database      | PostgreSQL 16 via [Drizzle ORM](https://orm.drizzle.team/) + `node-postgres`; SQL migrations with drizzle-kit |
| Auth          | Server-side sessions (SHA-256 hashed tokens), Node `crypto.scrypt` passwords                                  |
| Testing       | Vitest 5 (unit, browser-mode component tests, API integration on PostgreSQL), Playwright e2e                  |
| Tooling       | TypeScript (strict), ESLint 10 + typescript-eslint, Prettier, svelte-check                                    |
| Ops           | Multi-stage Dockerfile, Docker Compose, GitHub Actions, Dependabot                                            |

## Architecture

SvelteKit renders pages and handles forms; a Hono app mounted at `/api/v1` serves the JSON API. Both
call one service layer, which owns all database access, and a pure domain layer (scheduler, queue,
streaks, time zones, CSV) with no I/O. More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

```mermaid
flowchart LR
    browser["Browser<br/>Svelte 5 UI"] -- "pages & form actions" --> kit["SvelteKit server<br/>(adapter-node)"]
    browser -- "study answers (fetch JSON)" --> api["Hono REST API<br/>/api/v1 · OpenAPI 3.1"]
    script["Scripts / other clients"] -- "bearer token" --> api
    kit -- "forwards /api/v1/*" --> api
    kit --> svc["Services<br/>auth · deck · card · study · stats"]
    api --> svc
    svc --> dom["Pure domain<br/>scheduler · queue · streak · time · csv"]
    svc --> db[("PostgreSQL 16")]
```

## Quick start

### With Docker (one command)

```bash
git clone https://github.com/YOUR-USERNAME/recalldeck.git
cd recalldeck
docker compose up --build
```

Open <http://localhost:3000>. The `migrate` service applies migrations and seeds the demo accounts
before the app starts.

### Local development

Requirements: Node 22.17+, PostgreSQL 16.

```bash
cp .env.example .env                 # adjust DATABASE_URL if needed
createuser -P recalldeck             # password: recalldeck (or use your own and edit .env)
createdb -O recalldeck recalldeck
createdb -O recalldeck recalldeck_test
npm install
npm run db:migrate
npm run db:seed
npm run dev                          # http://localhost:5173
```

Or start only the database with Docker: `docker compose up -d db`.

## Demo accounts

| Email                 | Password          | What's inside                                                                                                                      |
| --------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `demo@recalldeck.app` | `recalldeck-demo` | Aisha (Asia/Kuala_Lumpur): Spanish A2, AWS Solutions Architect, human anatomy and music theory decks with a month of study history |
| `leo@recalldeck.app`  | `recalldeck-demo` | Leo (Europe/Lisbon): a Portuguese travel deck started five days ago                                                                |

The history is generated by running the real scheduler day by day, so streaks, retention and the
forecast look like a genuine learner's. Re-run `npm run db:seed` any time to reset them.

## Configuration

| Variable            | Default                                                           | Description                                                                          |
| ------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `DATABASE_URL`      | `postgres://recalldeck:recalldeck@localhost:5432/recalldeck`      | PostgreSQL connection string for the app, migrations and seed                        |
| `TEST_DATABASE_URL` | `postgres://recalldeck:recalldeck@localhost:5432/recalldeck_test` | Database wiped and rebuilt by the integration tests (name must contain `test`)       |
| `SESSION_TTL_DAYS`  | `30`                                                              | Session lifetime; renewed when less than half remains                                |
| `COOKIE_SECURE`     | `auto`                                                            | `true`, `false` or `auto` (= true when `NODE_ENV=production`)                        |
| `AUTH_RATE_LIMIT`   | `10`                                                              | Sign-in / sign-up attempts per IP (+ email) per 15 minutes                           |
| `ORIGIN`            | –                                                                 | Public URL of the site; required by adapter-node behind a proxy for form CSRF checks |
| `PORT` / `HOST`     | `3000` / `0.0.0.0`                                                | Listen address of `node build`                                                       |
| `BODY_SIZE_LIMIT`   | `512K` (adapter-node)                                             | Set to `3M` so 2 MB CSV uploads fit (done in Docker and `.env.example`)              |
| `CHROME_PATH`       | –                                                                 | Tests only: use a system Chrome instead of Playwright's bundled Chromium             |

In development, a `.env` file is loaded automatically. No secrets are needed: there are no signing
keys because sessions are stored server-side.

## Scripts

| Script                                                        | What it does                                                          |
| ------------------------------------------------------------- | --------------------------------------------------------------------- |
| `npm run dev`                                                 | Vite dev server with hot reload                                       |
| `npm run build` / `npm start`                                 | Production build (adapter-node) / run it with `node build`            |
| `npm run preview`                                             | Preview the production build                                          |
| `npm run lint` / `npm run format` / `npm run format:check`    | ESLint / Prettier write / Prettier check                              |
| `npm run typecheck`                                           | `svelte-check` with warnings as errors                                |
| `npm test`                                                    | All Vitest projects: unit, component (browser) and integration        |
| `npm run test:unit`                                           | Unit + component tests only (no database)                             |
| `npm run test:integration`                                    | API integration tests against `TEST_DATABASE_URL`                     |
| `npm run test:coverage`                                       | Unit + integration tests with V8 coverage of `src/lib/server`         |
| `npm run test:e2e`                                            | Playwright against the production build (migrate + seed the DB first) |
| `npm run db:generate`                                         | Generate a SQL migration from schema changes                          |
| `npm run db:migrate` / `npm run db:seed` / `npm run db:reset` | Apply migrations / (re)seed demo data / drop + migrate + seed         |
| `npm run openapi:export`                                      | Write `docs/openapi.yaml` from the route definitions                  |

## Project structure

```
recalldeck/
├── src/
│   ├── hooks.server.ts          # session → locals.user, route guard, security headers
│   ├── lib/
│   │   ├── components/          # Flashcard, RatingButtons, BarChart, DueCounts, … (+ *.svelte.test.ts)
│   │   ├── server/
│   │   │   ├── api/             # Hono app, routes, DTOs, OpenAPI response schemas
│   │   │   ├── auth/            # scrypt, token hashing, rate limiter
│   │   │   ├── db/              # Drizzle schema and pool
│   │   │   ├── domain/          # scheduler, queue, streak, time, csv (pure, unit-tested)
│   │   │   └── services/        # auth, deck, card, study, stats
│   │   ├── format.ts            # display helpers
│   │   ├── study-client.ts      # browser client for the study API
│   │   └── validation.ts        # shared zod schemas
│   └── routes/                  # pages + api/v1/[...path] → Hono
├── drizzle/                     # SQL migrations
├── scripts/                     # migrate, seed, export-openapi, render-diagrams
├── tests/integration/           # API tests against PostgreSQL
├── e2e/                         # Playwright end-to-end tests
├── docs/                        # architecture, API, database, ADRs, diagrams, guides, screenshots
├── Dockerfile · docker-compose.yml
└── .github/                     # CI, Dependabot, issue and PR templates
```

## Testing

| Suite       | Tool                                                     | Count | What it covers                                                                                                                                                                     |
| ----------- | -------------------------------------------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit        | Vitest (node)                                            | 59    | Scheduler transitions and intervals, queue ordering and limits, DST-safe day maths, streaks, CSV parsing, formatting, the study API client                                         |
| Component   | Vitest browser mode (Chromium) + `vitest-browser-svelte` | 16    | Rating buttons, flashcard reveal, due counts, badges, progress bar, accessible charts                                                                                              |
| Integration | Vitest + real PostgreSQL                                 | 33    | Every API area: auth & sessions, CSRF guard, validation, ownership 404s, CRUD, CSV import/export, study queue limits, concurrent answers, multi-day scheduling and time-zone stats |
| End-to-end  | Playwright (desktop + Pixel 7)                           | 4     | Sign-up → deck → add/import → study by keyboard → stats → sign-out; demo data; 404 page; mobile layout. Fails on any console error                                                 |

```bash
npm test                         # unit + component + integration
npm run db:seed && npm run test:e2e
```

Component and e2e tests need Chromium: run `npx playwright install chromium` once, or set
`CHROME_PATH=/path/to/chrome`. CI runs lint, format, typecheck, migrations, all tests, the build, e2e
and the Docker build on every push.

## Deployment

The `runtime` image is a Node 22 Alpine image running `node build` as a non-root user with a
health check on `/api/v1/health`. Run `npm run db:migrate` (or the compose `migrate` service) before
starting a new version. Behind HTTPS set `ORIGIN` to the public URL and `COOKIE_SECURE=true`.
Step-by-step: [docs/how-to/deploy-with-docker.md](docs/how-to/deploy-with-docker.md).

> **Verification note:** in the environment where 0.1.0 was built, Docker Hub was unreachable, so the
> images themselves weren't built there. The production server (`npm run build && node build`) was
> built and exercised end to end with Playwright; the CI `docker` job builds the images.

## Roadmap

- [ ] FSRS scheduler as an opt-in alternative to SM-2
- [ ] Markdown and images on cards; cloze deletions
- [ ] Password reset and email verification
- [ ] Dark mode
- [ ] Shared/public decks and deck copying
- [ ] Undo last answer
- [ ] PWA with offline study and background sync
- [ ] Redis-backed rate limiting for multi-instance deployments

## Contributing

Contributions are welcome — please read [CONTRIBUTING.md](CONTRIBUTING.md) and the
[Code of Conduct](CODE_OF_CONDUCT.md). Security issues: see [SECURITY.md](SECURITY.md).
Docs live in [docs/](docs/README.md); notable changes are tracked in the [CHANGELOG](CHANGELOG.md).

## License

[MIT](LICENSE)
