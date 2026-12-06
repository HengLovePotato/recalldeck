---
status: accepted
date: 2026-12-07
---

# ADR-0003: Server-side sessions with hashed tokens instead of JWTs

## Context and problem statement

Users sign in on the web and may also call the REST API from scripts. How should authentication
state be represented, stored and revoked?

## Decision drivers

- Signing out — and "sign out everywhere else" after a password change — must take effect
  immediately.
- Tokens must never be readable by page JavaScript (XSS resistance) in the browser.
- A database leak shouldn't hand out usable credentials.
- Avoid adding auth libraries that pin us to a framework version.

## Considered options

1. **Opaque random tokens stored server-side as SHA-256 hashes**, sent as an `HttpOnly` cookie in the
   browser or as `Authorization: Bearer` from scripts.
2. Stateless JWT access tokens + refresh tokens.
3. A third-party auth library or hosted identity provider.

## Decision outcome

Chosen option: **1**.

- Tokens are 32 random bytes (base64url). Only `sha256(token)` is stored in `sessions.id`.
- Cookie `rd_session`: `HttpOnly`, `SameSite=Lax`, `Secure` in production, `Path=/`.
- Sessions slide: when less than half of `SESSION_TTL_DAYS` remains, the expiry is extended.
- Passwords use Node's built-in **scrypt** (N=16384, r=8, p=1, 16-byte salt), compared with
  `timingSafeEqual`. Logins for unknown emails still run a hash so timing doesn't reveal accounts.
- Sign-in and sign-up are rate-limited per IP (+ email for sign-in) in memory.
- Cookie-authenticated API writes must be same-origin (`Origin` / `Sec-Fetch-Site` check) on top of
  SameSite cookies and the JSON content-type requirement; SvelteKit's built-in CSRF check covers forms.

### Consequences

- Good: logout and password changes revoke access instantly; no token blacklist needed.
- Good: no secrets to rotate (there is no signing key).
- Bad: one indexed primary-key lookup per authenticated request. Acceptable at this scale; a cache
  could be added later.
- Bad: the rate limiter is per process. Behind several instances it should move to Redis or the
  reverse proxy (tracked in the roadmap).

## Pros and cons of the other options

- **JWTs:** no lookup per request, but revocation needs a deny-list or short lifetimes plus refresh
  token rotation — more moving parts than the problem needs.
- **Auth library / IdP:** faster to add social login, but adds a dependency surface and, for hosted
  providers, an external service for a self-hostable app.
