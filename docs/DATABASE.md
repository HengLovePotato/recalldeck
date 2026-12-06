# Database

RecallDeck stores everything in PostgreSQL 16. The schema is defined in TypeScript with Drizzle ORM
(`src/lib/server/db/schema.ts`) and versioned as plain SQL migrations in `drizzle/`.

## Entity-relationship diagram

```mermaid
erDiagram
    users ||--o{ sessions : "signs in with"
    users ||--o{ decks : owns
    decks ||--o{ cards : contains
    cards ||--o{ review_logs : "is reviewed in"
    decks ||--o{ review_logs : "scopes (denormalised)"
    users ||--o{ review_logs : "answers (denormalised)"

    users {
        uuid id PK
        text email UK "lower-case"
        text display_name
        text password_hash "scrypt"
        text timezone "IANA, default UTC"
        int daily_goal "1-1000"
        timestamptz created_at
        timestamptz updated_at
    }
    sessions {
        text id PK "sha256(token)"
        uuid user_id FK
        timestamptz expires_at
        text user_agent
        timestamptz created_at
    }
    decks {
        uuid id PK
        uuid user_id FK
        text name "unique per user"
        text description
        text color
        int new_per_day "0-500"
        int reviews_per_day "0-5000"
        timestamptz created_at
        timestamptz updated_at
    }
    cards {
        uuid id PK
        uuid deck_id FK
        text front
        text back
        text_array tags
        card_state state "new|learning|review|relearning"
        bool suspended
        timestamptz due_at
        int interval_days
        int ease_factor "permille, >= 1300"
        int step_index
        int reps
        int lapses
        timestamptz last_reviewed_at
    }
    review_logs {
        uuid id PK
        uuid card_id FK
        uuid deck_id FK
        uuid user_id FK
        smallint rating "1-4"
        card_state state_before
        card_state state_after
        int interval_before
        int interval_after
        int ease_before
        int ease_after
        int duration_ms
        timestamptz reviewed_at
    }
```

<sub>Source: [diagrams/erd.mmd](diagrams/erd.mmd) · rendered: [SVG](diagrams/erd.svg)</sub>

## Tables

### `users`

| Column                     | Type          | Notes                                                                         |
| -------------------------- | ------------- | ----------------------------------------------------------------------------- |
| `id`                       | `uuid` PK     | `gen_random_uuid()`                                                           |
| `email`                    | `text`        | Stored lower-case; unique (`users_email_key`), `CHECK (email = lower(email))` |
| `display_name`             | `text`        | 1–60 chars (validated in the app)                                             |
| `password_hash`            | `text`        | `scrypt$N$r$p$salt$hash`                                                      |
| `timezone`                 | `text`        | IANA name, default `UTC`; defines the user's study day                        |
| `daily_goal`               | `integer`     | Reviews per day shown on the dashboard, `CHECK 1–1000`, default 50            |
| `created_at`, `updated_at` | `timestamptz` | `updated_at` is set on every update by Drizzle                                |

### `sessions`

| Column       | Type                   | Notes                                                                  |
| ------------ | ---------------------- | ---------------------------------------------------------------------- |
| `id`         | `text` PK              | SHA-256 hex of the bearer/cookie token — the raw token is never stored |
| `user_id`    | `uuid` FK → `users.id` | `ON DELETE CASCADE`                                                    |
| `expires_at` | `timestamptz`          | Sliding expiry (`SESSION_TTL_DAYS`)                                    |
| `user_agent` | `text` null            | First 200 chars, for a future "devices" screen                         |
| `created_at` | `timestamptz`          |                                                                        |

### `decks`

| Column                     | Type                   | Notes                                             |
| -------------------------- | ---------------------- | ------------------------------------------------- |
| `id`                       | `uuid` PK              |                                                   |
| `user_id`                  | `uuid` FK → `users.id` | `ON DELETE CASCADE`                               |
| `name`                     | `text`                 | Unique per user (`decks_user_id_name_key`)        |
| `description`              | `text`                 | Default `''`, ≤ 500 chars                         |
| `color`                    | `text`                 | One of `indigo, teal, amber, rose, violet, slate` |
| `new_per_day`              | `integer`              | `CHECK 0–500`, default 20                         |
| `reviews_per_day`          | `integer`              | `CHECK 0–5000`, default 200                       |
| `created_at`, `updated_at` | `timestamptz`          |                                                   |

### `cards`

| Column                     | Type                   | Notes                                               |
| -------------------------- | ---------------------- | --------------------------------------------------- |
| `id`                       | `uuid` PK              |                                                     |
| `deck_id`                  | `uuid` FK → `decks.id` | `ON DELETE CASCADE`                                 |
| `front`, `back`            | `text`                 | 1–4000 chars each                                   |
| `tags`                     | `text[]`               | Lower-case, ≤ 20 tags of ≤ 40 chars, default `'{}'` |
| `state`                    | `card_state` enum      | `new`, `learning`, `review`, `relearning`           |
| `suspended`                | `boolean`              | Excluded from the study queue when true             |
| `due_at`                   | `timestamptz`          | When the card is next due                           |
| `interval_days`            | `integer`              | Current review interval, `CHECK >= 0`               |
| `ease_factor`              | `integer`              | Permille (2500 = 2.5×), `CHECK >= 1300`             |
| `step_index`               | `integer`              | Position in the learning/relearning steps           |
| `reps`, `lapses`           | `integer`              | Answers given; times forgotten from review          |
| `last_reviewed_at`         | `timestamptz` null     |                                                     |
| `created_at`, `updated_at` | `timestamptz`          | New cards are introduced in `created_at` order      |

### `review_logs`

One row per answer — the source of truth for statistics and streaks.

| Column                              | Type                   | Notes                                                         |
| ----------------------------------- | ---------------------- | ------------------------------------------------------------- |
| `id`                                | `uuid` PK              |                                                               |
| `card_id`                           | `uuid` FK → `cards.id` | `ON DELETE CASCADE`                                           |
| `deck_id`                           | `uuid` FK → `decks.id` | Denormalised for per-deck daily counts, `ON DELETE CASCADE`   |
| `user_id`                           | `uuid` FK → `users.id` | Denormalised for per-user stats, `ON DELETE CASCADE`          |
| `rating`                            | `smallint`             | `CHECK 1–4` (Again, Hard, Good, Easy)                         |
| `state_before`, `state_after`       | `card_state`           | Lets us count "new cards introduced today" and true retention |
| `interval_before`, `interval_after` | `integer`              | Days                                                          |
| `ease_before`, `ease_after`         | `integer`              | Permille                                                      |
| `duration_ms`                       | `integer` null         | Time to answer, `CHECK 0–3,600,000`                           |
| `reviewed_at`                       | `timestamptz`          |                                                               |

## Constraints and integrity

- All foreign keys cascade on delete, so deleting a user or deck removes its cards and history.
- Ranges that matter for scheduling (`ease_factor >= 1300`, non-negative intervals, ratings 1–4,
  daily limits) are enforced by `CHECK` constraints as well as zod validation.
- Email uniqueness is enforced on the lower-cased column, so `Maya@x.com` and `maya@x.com` collide.
- Ownership is checked in every query by joining through `decks.user_id`.

## Indexes

| Index                             | Columns                  | Used by                           |
| --------------------------------- | ------------------------ | --------------------------------- |
| `users_email_key` (unique)        | `email`                  | sign-in                           |
| `sessions_user_id_idx`            | `user_id`                | "sign out other sessions"         |
| `sessions_expires_at_idx`         | `expires_at`             | purging expired sessions          |
| `decks_user_id_name_key` (unique) | `user_id, name`          | deck list, duplicate names        |
| `cards_deck_state_due_idx`        | `deck_id, state, due_at` | study queue, due counts, forecast |
| `cards_deck_created_idx`          | `deck_id, created_at`    | new-card order, card list         |
| `review_logs_user_reviewed_idx`   | `user_id, reviewed_at`   | stats, streaks                    |
| `review_logs_deck_reviewed_idx`   | `deck_id, reviewed_at`   | today's per-deck limits           |
| `review_logs_card_idx`            | `card_id`                | card history                      |

## Migrations

Migrations live in `drizzle/` and are generated from the schema:

```bash
# 1. edit src/lib/server/db/schema.ts
npm run db:generate          # writes drizzle/NNNN_<name>.sql + snapshot
npm run db:migrate           # applies pending migrations to DATABASE_URL
npm run db:reset             # development only: drop everything, migrate, seed
```

- `scripts/migrate.ts` uses Drizzle's migrator, which records applied migrations in
  `drizzle.__drizzle_migrations`.
- The integration test suite rebuilds its database from the migrations on every run, and CI checks
  that `drizzle-kit generate` produces no new migration (schema and SQL are in sync).
- Write additive migrations where possible (add column with default → backfill → tighten constraint)
  so a running app keeps working during deploys.

## Seed data

`npm run db:seed` (re)creates two demo accounts (password `recalldeck-demo`):

- `demo@recalldeck.app` — Aisha, Asia/Kuala_Lumpur, four decks (Spanish, AWS, anatomy, music theory).
- `leo@recalldeck.app` — Leo, Europe/Lisbon, one Portuguese travel deck.

Study history is produced by running the real queue and scheduler day by day with a seeded random
number generator, so every row is one the app could have written itself.
