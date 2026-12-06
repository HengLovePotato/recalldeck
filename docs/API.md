# REST API

Base path: **`/api/v1`** on the same origin as the web app. The machine-readable contract is
[`openapi.yaml`](openapi.yaml) (OpenAPI 3.1), generated from the route definitions with
`npm run openapi:export`. A running server also serves it at `/api/v1/openapi.json` — load that URL
into Swagger UI, Insomnia, Bruno or Postman to explore interactively.

## Authentication

Call `POST /auth/login` (or `/auth/signup`). The response contains a `token`, and the same token is
set as the `rd_session` cookie. Scripts send it as a bearer token:

```bash
TOKEN=$(curl -s http://localhost:3000/api/v1/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"demo@recalldeck.app","password":"recalldeck-demo"}' | jq -r .token)

curl -s http://localhost:3000/api/v1/decks -H "authorization: Bearer $TOKEN" | jq '.[].name'
```

Browsers use the cookie automatically. Cookie-authenticated **writes** must be same-origin; requests
with a foreign `Origin` header are rejected with `403`.

## Conventions

- Request and response bodies are JSON (`content-type: application/json`); dates are ISO 8601 UTC.
- Missing or non-JSON bodies on endpoints that expect one return `400` / `415`.
- Resources that don't exist **or belong to someone else** return `404` (never `403`), so IDs can't be
  probed.
- Responses carry `cache-control: no-store`.

### Errors

```json
{
	"error": {
		"code": "validation_error",
		"message": "Password must be at least 10 characters",
		"details": [{ "path": "password", "message": "Password must be at least 10 characters" }]
	}
}
```

| Status | `code`             | When                                                                      |
| ------ | ------------------ | ------------------------------------------------------------------------- |
| 400    | `validation_error` | Invalid body, query or path; malformed JSON                               |
| 401    | `unauthorized`     | Missing/expired token, wrong email or password                            |
| 403    | `forbidden`        | Cross-site cookie-authenticated write                                     |
| 404    | `not_found`        | Unknown route or resource not owned by you                                |
| 409    | `conflict`         | Email already registered, duplicate deck name, reviewing a suspended card |
| 415    | `validation_error` | Wrong content type                                                        |
| 429    | `rate_limited`     | Too many sign-in/sign-up attempts (`Retry-After` header set)              |
| 500    | `internal_error`   | Unexpected server error (details are logged, not returned)                |

## Endpoints

| Method   | Path                      | Auth | Description                                                                                                              |
| -------- | ------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------ |
| `POST`   | `/auth/signup`            | –    | Create an account; returns `{ user, token, expiresAt }`                                                                  |
| `POST`   | `/auth/login`             | –    | Sign in; returns `{ user, token, expiresAt }`                                                                            |
| `POST`   | `/auth/logout`            | ✓    | End this session (`204`)                                                                                                 |
| `GET`    | `/auth/me`                | ✓    | Current user                                                                                                             |
| `PATCH`  | `/auth/me`                | ✓    | Update `displayName`, `timezone`, `dailyGoal`                                                                            |
| `POST`   | `/auth/password`          | ✓    | Change password; other sessions are signed out (`204`)                                                                   |
| `GET`    | `/decks`                  | ✓    | Decks with card counts and what's due today                                                                              |
| `POST`   | `/decks`                  | ✓    | Create a deck (`name`, `description`, `color`, `newPerDay`, `reviewsPerDay`)                                             |
| `GET`    | `/decks/{deckId}`         | ✓    | One deck with counts                                                                                                     |
| `PATCH`  | `/decks/{deckId}`         | ✓    | Update deck fields                                                                                                       |
| `DELETE` | `/decks/{deckId}`         | ✓    | Delete deck, cards and history (`204`)                                                                                   |
| `GET`    | `/decks/{deckId}/cards`   | ✓    | List cards: `q`, `state` (`new`, `learning`, `review`, `relearning`, `suspended`, `due`), `tag`, `limit` ≤ 200, `offset` |
| `POST`   | `/decks/{deckId}/cards`   | ✓    | Add a card (`front`, `back`, `tags[]`)                                                                                   |
| `GET`    | `/decks/{deckId}/tags`    | ✓    | Distinct tags in the deck                                                                                                |
| `POST`   | `/decks/{deckId}/import`  | ✓    | Import CSV text `{ csv }` → `{ imported, duplicates, errors[] }`                                                         |
| `GET`    | `/decks/{deckId}/export`  | ✓    | Download the deck as CSV (`text/csv`)                                                                                    |
| `GET`    | `/decks/{deckId}/study`   | ✓    | Next card, interval labels for each answer, remaining counts                                                             |
| `GET`    | `/cards/{cardId}`         | ✓    | One card with its schedule                                                                                               |
| `PATCH`  | `/cards/{cardId}`         | ✓    | Edit `front`, `back`, `tags`, or set `suspended`                                                                         |
| `DELETE` | `/cards/{cardId}`         | ✓    | Delete a card (`204`)                                                                                                    |
| `POST`   | `/cards/{cardId}/reset`   | ✓    | Forget progress; card becomes new                                                                                        |
| `POST`   | `/cards/{cardId}/review`  | ✓    | Answer: `{ rating: 1-4, durationMs? }` → `{ card, log, study }`                                                          |
| `GET`    | `/cards/{cardId}/reviews` | ✓    | Review history (newest first, max 100)                                                                                   |
| `GET`    | `/stats`                  | ✓    | `days` (7–365, default 30), optional `deckId`                                                                            |
| `GET`    | `/health`                 | –    | `{ status, database, version }`; `503` if the DB is down                                                                 |
| `GET`    | `/openapi.json`           | –    | This API's OpenAPI 3.1 document                                                                                          |

## Examples

### Study loop

```bash
DECK=$(curl -s localhost:3000/api/v1/decks -H "authorization: Bearer $TOKEN" | jq -r '.[0].id')

curl -s localhost:3000/api/v1/decks/$DECK/study -H "authorization: Bearer $TOKEN"
# {
#   "deck": { "id": "…", "name": "AWS Solutions Architect — core services", … },
#   "counts": { "new": 3, "learning": 0, "review": 2 },
#   "card": { "id": "…", "front": "RDS Multi-AZ vs read replicas", "back": "…",
#             "state": "review", "tags": ["rds","databases"],
#             "intervals": { "1": "10m", "2": "17d", "3": "1.2mo", "4": "1.6mo" } },
#   "nextLearningDueAt": null,
#   "reviewedToday": 0
# }

curl -s -X POST localhost:3000/api/v1/cards/<cardId>/review \
  -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' \
  -d '{"rating":3,"durationMs":5400}'
```

### Bulk import

```bash
jq -Rs '{csv: .}' my-cards.csv | curl -s -X POST localhost:3000/api/v1/decks/$DECK/import \
  -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' -d @-
# { "imported": 48, "duplicates": 2, "errors": [{ "line": 17, "message": "Both front and back are required" }] }
```

CSV format: `front,back,tags` — a header row is optional, tags are space-separated, fields may be
quoted (RFC 4180), and cards whose front already exists in the deck (case-insensitive) are skipped.
Imports are limited to 2,000 cards and 2 MB per request.

## Versioning

The API is versioned in the path. Additive changes (new fields, new endpoints) stay in `v1`;
breaking changes will ship as `/api/v2` alongside `v1` for at least one minor release, and are
called out in the [changelog](../CHANGELOG.md).
