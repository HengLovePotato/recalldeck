---
status: accepted
date: 2026-12-07
---

# ADR-0002: SvelteKit with a Hono REST API in one process

## Context and problem statement

RecallDeck needs server-rendered pages with forms that work before JavaScript loads, a fast
interactive study screen, and a documented JSON API that other clients (scripts, a future mobile
app) can call. How should the web UI and the API be structured and deployed?

## Decision drivers

- One TypeScript codebase and one deployable for a small team.
- The API must be a real, versioned, documented contract — not just internal endpoints.
- Business rules (scheduling, limits, ownership checks) must exist exactly once.
- Integration tests should exercise the API without starting a browser or an HTTP server.

## Considered options

1. **SvelteKit for UI + Hono API mounted at `/api/v1` in the same Node process**, both calling a
   shared service layer.
2. SvelteKit `+server.ts` endpoints only (no separate API framework).
3. Separate services: SvelteKit front end and a standalone API server (e.g. Fastify or NestJS),
   deployed as two containers.

## Decision outcome

Chosen option: **1**. A catch-all route (`src/routes/api/v1/[...path]/+server.ts`) forwards requests
to a Hono app built with `@hono/zod-openapi`. SvelteKit load functions and form actions call the same
services directly, so pages don't pay for an HTTP round-trip to their own server.

- Request schemas in `src/lib/validation.ts` are shared by the API, the form actions and the browser.
- The OpenAPI 3.1 document is generated from the route definitions (`/api/v1/openapi.json`,
  exported to `docs/openapi.yaml`).
- Tests call `createApi().request(...)` against a real PostgreSQL database — no server needed.

### Consequences

- Good: one build, one container, one place for business rules.
- Good: the API is typed, validated and documented from a single source.
- Good: the study screen uses the public API, which keeps the API honest ("dogfooding").
- Neutral: Docker Compose runs three services — `db`, a one-shot `migrate` job and `app` — instead of
  separate `api` and `web` containers. The app container serves both; this is a deliberate trade-off.
- Bad: the API can't be scaled independently of page rendering. If that ever matters, the Hono app
  can be started on its own with `@hono/node-server` because it doesn't depend on SvelteKit.

## Pros and cons of the other options

- **2 – SvelteKit endpoints only:** least code, but no generated OpenAPI document and validation/error
  handling would be hand-rolled per endpoint.
- **3 – Separate API service:** clean separation and independent scaling, but doubles deployment and
  configuration work for no current benefit, and pages would fetch their own data over HTTP.
