# Architecture

This document explains how RecallDeck is put together and why. It follows the
[C4 model](https://c4model.com/) from the outside in: context → containers → components, then the key
flows and cross-cutting concerns. Decisions referenced here are recorded in [ADRs](adr/README.md).

## Goals and non-goals

**Goals**

- Make daily study effortless: open the app, see what's due, answer with one key press.
- Schedule reviews with a well-understood algorithm whose next intervals are visible before answering.
- Respect the learner's time zone for "today", daily limits and streaks.
- Offer a documented REST API that the web UI itself uses for studying.
- Be easy to run (one `docker compose up`) and easy to test (pure domain logic, real-database tests).

**Non-goals (for 0.1)**

- Rich media cards (images, audio, cloze deletions).
- Offline mode / native apps.
- Shared or public decks, multi-tenant organisations.
- Horizontal scaling across many app instances (see [known limitations](#known-limitations)).

## System context (C4 level 1)

```mermaid
flowchart TB
    learner["<b>Learner</b><br/>[Person]<br/>Studies flashcards a few minutes a day<br/>on desktop or phone"]
    dev["<b>Developer / script</b><br/>[Person]<br/>Automates imports or builds<br/>other clients"]
    rd["<b>RecallDeck</b><br/>[Software System]<br/>Stores decks and cards, schedules reviews with<br/>an SM-2 style algorithm, tracks streaks and stats"]
    sheets["<b>Spreadsheet / other flashcard app</b><br/>[External System]<br/>Source and destination of CSV files"]

    learner -- "Signs in, studies, manages decks<br/>[HTTPS, browser]" --> rd
    dev -- "Calls the REST API<br/>[HTTPS, JSON, bearer token]" --> rd
    learner -. "Exports / imports CSV" .-> sheets
    sheets -. "CSV front,back,tags" .-> rd

    classDef person fill:#3546a8,stroke:#2a3890,color:#ffffff
    classDef system fill:#4f5bd5,stroke:#2a3890,color:#ffffff
    classDef external fill:#8a93a6,stroke:#5a6376,color:#ffffff
    class learner,dev person
    class rd system
    class sheets external
```

<sub>Source: [diagrams/c4-context.mmd](diagrams/c4-context.mmd) · rendered: [SVG](diagrams/c4-context.svg)</sub>

A **learner** uses RecallDeck in a browser on desktop or phone. A **developer or script** can use the
REST API with a bearer token, for example to bulk-import cards. Cards move in and out as **CSV**, which
keeps learners free to use spreadsheets or other flashcard apps.

## Containers (C4 level 2)

```mermaid
flowchart TB
    learner["<b>Learner</b><br/>[Person]"]
    dev["<b>API client</b><br/>[Person / script]"]

    subgraph rd["RecallDeck [Software System]"]
        direction TB
        spa["<b>Web UI</b><br/>[Svelte 5 components, hydrated in the browser]<br/>Pages, forms with progressive enhancement,<br/>study session with keyboard shortcuts"]
        app["<b>SvelteKit server</b><br/>[Node 22, adapter-node]<br/>SSR pages, form actions, session hook,<br/>mounts the REST API at /api/v1"]
        api["<b>REST API</b><br/>[Hono + zod-openapi, same process]<br/>JSON endpoints, validation,<br/>OpenAPI 3.1 document"]
        core["<b>Domain & services</b><br/>[TypeScript modules]<br/>Scheduler, queue, streaks, CSV,<br/>Drizzle queries in transactions"]
        db[("<b>Database</b><br/>[PostgreSQL 16]<br/>users, sessions, decks,<br/>cards, review_logs")]
    end

    learner -- "HTTPS" --> spa
    spa -- "page loads & form posts<br/>[HTTPS, cookie session]" --> app
    spa -- "answers during study<br/>[fetch, JSON]" --> api
    dev -- "JSON over HTTPS<br/>[bearer token]" --> api
    app -- "forwards /api/v1/*" --> api
    app -- "calls" --> core
    api -- "calls" --> core
    core -- "SQL [node-postgres pool]" --> db

    classDef person fill:#3546a8,stroke:#2a3890,color:#ffffff
    classDef container fill:#e9ecfb,stroke:#3546a8,color:#1d2433
    classDef store fill:#ffffff,stroke:#067647,color:#1d2433
    class learner,dev person
    class spa,app,api,core container
    class db store
```

<sub>Source: [diagrams/c4-container.mmd](diagrams/c4-container.mmd) · rendered: [SVG](diagrams/c4-container.svg)</sub>

| Container         | Technology                                     | Responsibility                                                                                     |
| ----------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Web UI            | Svelte 5 components (runes), Tailwind CSS 4    | Pages and forms that work without JS and are enhanced with it; the interactive study screen.       |
| SvelteKit server  | SvelteKit 3, `@sveltejs/adapter-node`, Node 22 | SSR, `load` functions, form actions, session hook, security headers and CSP; forwards `/api/v1/*`. |
| REST API          | Hono 4 + `@hono/zod-openapi` (same process)    | JSON endpoints, validation, error format, OpenAPI 3.1 document.                                    |
| Domain & services | TypeScript modules, Drizzle ORM                | Business rules, transactions, queries.                                                             |
| Database          | PostgreSQL 16                                  | Durable state with constraints and indexes.                                                        |

Why one process for UI and API? See [ADR-0002](adr/0002-sveltekit-with-hono-api-in-one-process.md).

## Components (C4 level 3)

```mermaid
block-beta
  columns 1
  block:entry
    columns 4
    hooks["hooks.server.ts<br/>cookie → locals.user,<br/>route guard, headers"]
    pages["+page.server.ts<br/>load functions,<br/>form actions"]
    routes["api/routes/*<br/>Hono + zod-openapi<br/>REST handlers"]
    valid["validation.ts<br/>zod schemas<br/>(shared with UI)"]
  end
  down1<["calls with userId + raw input"]>(down)
  block:services
    columns 5
    auth["auth.service<br/>accounts, sessions,<br/>rate limit"]
    deck["deck.service<br/>CRUD, ownership,<br/>today's counts"]
    card["card.service<br/>CRUD, search,<br/>CSV import/export"]
    study["study.service<br/>study state, review<br/>(row lock)"]
    stats["stats.service<br/>daily, retention,<br/>forecast, maturity"]
  end
  down2<["pure function calls · SQL via Drizzle"]>(down)
  block:bottom
    columns 6
    sched["scheduler.ts<br/>SM-2 + steps"]
    queue["queue.ts<br/>priority, limits"]
    streak["streak.ts"]
    time["time.ts<br/>IANA days"]
    csv["csv.ts"]
    db[("PostgreSQL<br/>Drizzle + pg pool")]
  end

  classDef box fill:#e9ecfb,stroke:#3546a8,color:#1d2433
  classDef pure fill:#fdf1dc,stroke:#d97a06,color:#1d2433
  classDef store fill:#ffffff,stroke:#067647,color:#1d2433
  class hooks,pages,routes,valid,auth,deck,card,study,stats box
  class sched,queue,streak,time,csv pure
  class db store
```

<sub>Source: [diagrams/c4-component.mmd](diagrams/c4-component.mmd) · rendered: [SVG](diagrams/c4-component.svg)</sub>

```
src/
├── hooks.server.ts            session cookie → locals.user, route guard, security headers
├── lib/
│   ├── validation.ts          zod request schemas shared by API, forms and browser
│   ├── format.ts              display helpers (relative dates, percentages)
│   ├── study-client.ts        browser client for the study endpoints
│   ├── components/            Svelte components (Flashcard, RatingButtons, BarChart, …)
│   └── server/
│       ├── config.ts          validated environment configuration
│       ├── errors.ts          AppError hierarchy → HTTP status + error codes
│       ├── forms.ts           form-action helpers (field errors, safe redirects)
│       ├── auth/              scrypt hashing, token hashing, rate limiter
│       ├── db/                Drizzle schema + lazily created pg pool
│       ├── domain/            pure logic: scheduler, queue, streak, time, csv
│       ├── services/          auth, deck, card, study, stats (all DB access lives here)
│       └── api/               Hono app, route modules, DTO mappers, response schemas
└── routes/                    pages: /, /login, /signup, /dashboard, /decks, /decks/[deckId],
                               /decks/[deckId]/cards/[cardId], /study/[deckId], /stats, /settings,
                               and api/v1/[...path] (→ Hono)
```

**Layering rules**

1. Routes and API handlers never touch the database directly; they call services.
2. Services receive the authenticated `userId` and raw input, validate with the shared zod schemas,
   enforce ownership and run queries/transactions.
3. Domain modules are pure: no I/O, no `Date.now()` — time and randomness are passed in.

## Frontend structure

- **Server-first pages.** Every page has a `+page.server.ts` `load` that calls services and returns
  plain JSON-safe data. Mutations use **form actions** with `use:enhance`, so forms work without
  JavaScript and re-render with field errors on failure.
- **Interactive study screen.** `/study/[deckId]` loads the first card server-side, then talks to the
  REST API (`POST /api/v1/cards/{id}/review`) and swaps in the next card returned by the response.
  Keyboard: <kbd>Space</kbd> reveals, <kbd>1</kbd>–<kbd>4</kbd> answer.
- **Components** are small and presentational: `Flashcard`, `RatingButtons`, `DueCounts`,
  `StateBadge`, `StreakBadge`, `ProgressBar`, `BarChart` (SVG at real pixel width with a hidden data
  table for screen readers), `DeckFields`.
- **Styling** uses Tailwind 4 with design tokens declared in `src/routes/layout.css` (`@theme`): a warm
  paper background, indigo ink for actions, amber for streaks and serif card faces.
- **Accessibility:** skip link, labelled forms with `aria-invalid`/`aria-describedby`, `role=status`
  messages, visible focus rings, `prefers-reduced-motion` respected, charts with text alternatives.

## Key flows

### Sign-in and session validation

```mermaid
sequenceDiagram
    autonumber
    actor L as Learner
    participant B as Browser
    participant K as SvelteKit (form action)
    participant A as auth.service
    participant DB as PostgreSQL

    L->>B: Enter email + password, submit
    B->>K: POST /login (form, same-origin)
    K->>A: login(values, ip, user-agent)
    A->>A: zod validation, rate limit (IP + email)
    A->>DB: SELECT user WHERE email = lower(email)
    A->>A: scrypt verify (dummy hash if no user)
    alt wrong email or password
        A-->>K: UnauthorizedError
        K-->>B: 401 + form error (no redirect)
    else success
        A->>A: token = 32 random bytes
        A->>DB: INSERT session(id = sha256(token), expires_at)
        A-->>K: user, token, expiresAt
        K-->>B: 303 → /dashboard, Set-Cookie rd_session (HttpOnly, SameSite=Lax)
    end
    Note over B,K: Every later request
    B->>K: GET /dashboard (cookie)
    K->>A: validateSession(token) in hooks.server.ts
    A->>DB: SELECT session ⨝ user WHERE id = sha256(token) AND not expired
    A->>DB: extend expires_at if less than half the TTL is left
    A-->>K: locals.user
    K-->>B: rendered page
```

<sub>Source: [diagrams/sequence-auth.mmd](diagrams/sequence-auth.mmd) · rendered: [SVG](diagrams/sequence-auth.svg)</sub>

### Studying a card (core flow)

```mermaid
sequenceDiagram
    autonumber
    actor L as Learner
    participant UI as Study page (browser)
    participant API as REST API (Hono)
    participant S as study.service
    participant Q as queue.ts / scheduler.ts
    participant DB as PostgreSQL

    UI->>API: GET /api/v1/decks/{id}/study
    API->>S: getStudyState(user, deck, now)
    S->>DB: deck, today's answers, due learning/review cards, oldest new cards
    S->>Q: buildQueue(candidates, limits, now, endOfDay)
    Q-->>S: next card + counts
    S->>Q: previewIntervals(next card)
    S-->>UI: card, counts, interval labels per answer (10m · 8d · 16d · 21d)
    L->>UI: Space (reveal), then 3 (Good)
    UI->>API: POST /api/v1/cards/{cardId}/review with rating 3 and durationMs
    API->>S: reviewCard(user, card, input, now)
    S->>DB: BEGIN, then SELECT card ⨝ deck WHERE owner FOR UPDATE
    S->>Q: schedule(card, 3, now)
    Q-->>S: state, due_at, interval, ease
    S->>DB: UPDATE cards, INSERT review_logs, COMMIT
    API->>S: getStudyState(user, deck)
    API-->>UI: card, log and the next study state
    UI-->>L: next card (or "All done for today")
```

<sub>Source: [diagrams/sequence-review.mmd](diagrams/sequence-review.mmd) · rendered: [SVG](diagrams/sequence-review.svg)</sub>

### Card lifecycle

```mermaid
stateDiagram-v2
    direction LR
    [*] --> New: created
    New --> Learning: Again, Hard, Good
    New --> Review: Easy · 4d
    Learning --> Learning: next / repeat step
    Learning --> Review: graduate · 1d
    Review --> Review: Hard, Good, Easy · gap grows
    Review --> Relearning: Again · lapse
    Relearning --> Relearning: Again, Hard · 10m
    Relearning --> Review: Good, Easy
```

<sub>Source: [diagrams/card-state.mmd](diagrams/card-state.mmd) · rendered: [SVG](diagrams/card-state.svg)</sub>

`suspended` is a flag rather than a state: suspended cards keep their schedule but the queue skips
them. "Reset progress" returns any card to `new` (its review history is kept).

## Data flow

**Level 0 (context):**

```mermaid
flowchart LR
    learner["Learner<br/>(external entity)"]
    client["API client / script<br/>(external entity)"]
    system(("0<br/>RecallDeck"))
    learner -- "credentials, decks, cards,<br/>CSV files, answers" --> system
    system -- "due cards, interval previews,<br/>streaks & statistics, CSV export" --> learner
    client -- "bearer token, JSON requests" --> system
    system -- "JSON resources, OpenAPI document" --> client

    classDef ext fill:#f6f4ef,stroke:#5a6376,color:#1d2433
    classDef proc fill:#e9ecfb,stroke:#3546a8,color:#1d2433
    class learner,client ext
    class system proc
```

<sub>Source: [diagrams/dfd-level0.mmd](diagrams/dfd-level0.mmd) · rendered: [SVG](diagrams/dfd-level0.svg)</sub>

**Level 1:**

```mermaid
flowchart LR
    learner["Learner<br/>(external entity)"]

    p1(("1.0<br/>Authenticate"))
    p2(("2.0<br/>Manage decks<br/>& cards"))
    p3(("3.0<br/>Build study<br/>queue"))
    p4(("4.0<br/>Schedule<br/>answer"))
    p5(("5.0<br/>Compute<br/>statistics"))

    d1[("D1 users / sessions")]
    d2[("D2 decks")]
    d3[("D3 cards")]
    d4[("D4 review_logs")]

    learner <-- "credentials ⇄ session cookie" --> p1
    learner <-- "edits, CSV ⇄ lists, CSV export" --> p2
    learner <-- "open deck ⇄ next card + labels" --> p3
    learner <-- "rating, duration ⇄ next state" --> p4
    learner <-- "range ⇄ streak, retention, forecast" --> p5

    p1 <-- "user, hashed token" --> d1
    p2 <-- "deck rows" --> d2
    p2 <-- "cards" --> d3
    p3 <-- "daily limits" --> d2
    p3 <-- "due & new cards" --> d3
    p3 <-- "today's answers" --> d4
    p4 <-- "locked schedule ⇄ new schedule" --> d3
    p4 <-- "log entry" --> d4
    p5 <-- "answers by local day" --> d4

    classDef ext fill:#f6f4ef,stroke:#5a6376,color:#1d2433
    classDef proc fill:#e9ecfb,stroke:#3546a8,color:#1d2433
    classDef store fill:#ffffff,stroke:#067647,color:#1d2433
    class learner ext
    class p1,p2,p3,p4,p5 proc
    class d1,d2,d3,d4 store
```

<sub>Source: [diagrams/dfd-level1.mmd](diagrams/dfd-level1.mmd) · rendered: [SVG](diagrams/dfd-level1.svg)</sub>

The only derived data that's stored is the card's schedule (state, interval, ease, due date). Daily
counts, streaks, retention and forecasts are computed from `cards` and `review_logs` at read time, in
the user's time zone, so they never drift out of sync. See [DATABASE.md](DATABASE.md) for the schema.

## Cross-cutting concerns

| Concern              | Approach                                                                                                                                                                                                                               |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Authentication**   | Opaque session tokens, SHA-256 hashed at rest, `HttpOnly` + `SameSite=Lax` cookie or bearer header; sliding expiry ([ADR-0003](adr/0003-cookie-sessions-with-hashed-tokens.md)).                                                       |
| **Authorisation**    | Every service loads decks/cards joined on `user_id`; anything not owned is reported as **404** so IDs can't be probed.                                                                                                                 |
| **Validation**       | zod schemas in `src/lib/validation.ts`; failures become `400 validation_error` with per-field `details`. Database `CHECK` constraints back up the important ranges.                                                                    |
| **Errors**           | `AppError` subclasses map to `{ "error": { "code", "message", "details?" } }` in the API and to `fail()` / error pages in SvelteKit. Unknown errors are logged and returned as `500 internal_error` without internals.                 |
| **Concurrency**      | Reviews lock the card row (`SELECT … FOR UPDATE`) inside a transaction; deck names are unique per user via an index.                                                                                                                   |
| **Time**             | All timestamps are `timestamptz`. Day boundaries use the user's IANA time zone (`Intl`), DST-safe.                                                                                                                                     |
| **Security headers** | Content-Security-Policy via SvelteKit (`script-src 'self'` plus per-response nonces/hashes), `frame-ancestors 'none'`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`. API responses are `Cache-Control: no-store`. |
| **CSRF**             | SvelteKit origin check for forms; same-origin check for cookie-authenticated API writes; JSON content type required.                                                                                                                   |
| **Rate limiting**    | In-memory fixed window on sign-in/sign-up (`AUTH_RATE_LIMIT` per 15 min).                                                                                                                                                              |
| **Configuration**    | `src/lib/server/config.ts` validates environment variables with zod and reads them lazily, so builds don't need a database.                                                                                                            |
| **Observability**    | `/api/v1/health` checks the database; container `HEALTHCHECK` uses it. Unhandled API errors are logged to stderr.                                                                                                                      |
| **Testing**          | Pure domain unit tests, browser component tests (Vitest browser mode), API integration tests on PostgreSQL, Playwright end-to-end against the production build.                                                                        |

## Deployment

```mermaid
flowchart TB
    user["Browser<br/>(desktop / phone)"]
    subgraph host["Docker host — docker compose"]
        direction TB
        subgraph appc["container: app"]
            node["node build<br/>SvelteKit + Hono API<br/>:3000 · non-root user<br/>HEALTHCHECK /api/v1/health"]
        end
        subgraph migc["container: migrate (one-shot)"]
            mig["tsx scripts/migrate.ts<br/>tsx scripts/seed.ts"]
        end
        subgraph dbc["container: db"]
            pg[("PostgreSQL 16<br/>:5432")]
        end
        vol[("volume: db-data")]
    end
    proxy["TLS reverse proxy<br/>(optional in production:<br/>Caddy / nginx / platform LB)"]

    user -- "HTTPS" --> proxy
    proxy -- "HTTP :3000<br/>ORIGIN=https://your.domain" --> node
    user -. "local dev: http://localhost:3000" .-> node
    node -- "DATABASE_URL" --> pg
    mig -- "migrations + demo seed,<br/>then exits 0" --> pg
    pg --- vol

    classDef c fill:#e9ecfb,stroke:#3546a8,color:#1d2433
    classDef s fill:#ffffff,stroke:#067647,color:#1d2433
    class node,mig,proxy c
    class pg,vol s
```

<sub>Source: [diagrams/deployment.mmd](diagrams/deployment.mmd) · rendered: [SVG](diagrams/deployment.svg)</sub>

- The `Dockerfile` has four stages: `deps` → `build` (SvelteKit build + `npm prune --omit=dev`) →
  `runtime` (Node 22 Alpine, non-root `node` user, health check) and a `tools` stage used by the
  one-shot `migrate` service to apply migrations and seed demo data.
- Behind HTTPS, set `ORIGIN=https://your.domain` and `COOKIE_SECURE=true` (or `auto` with
  `NODE_ENV=production`). Terminate TLS at a reverse proxy or the platform's load balancer.
- Any platform that runs a Node 22 container and offers PostgreSQL 16 works (Fly.io, Render,
  Railway, a VM with Docker Compose…). Run `npm run db:migrate` as a release step.

## Known limitations

- **Single instance assumptions:** the auth rate limiter is in memory per process.
- **Docker images weren't built in the environment where 0.1.0 was made** (Docker Hub was unreachable
  there); the CI `docker` job builds them on every push, and the production build itself was run
  and tested with `node build`.
- **No email flows:** there's no password reset by email or email verification yet.
- **Plain-text cards:** no Markdown, images, audio or cloze cards.
- **Stats are computed on read.** Fine for thousands of reviews per user; very large histories would
  benefit from daily roll-up tables.
- **SM-2, not FSRS:** see [ADR-0004](adr/0004-sm2-scheduler-as-pure-domain-module.md).
