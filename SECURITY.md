# Security policy

## Supported versions

| Version | Supported |
| ------- | --------- |
| 0.1.x   | ✅        |

## Reporting a vulnerability

Please **don't open a public issue**. Instead use GitHub's private reporting:
**Security → Advisories → Report a vulnerability** on
`https://github.com/YOUR-USERNAME/recalldeck`.

Include the affected version or commit, steps to reproduce and the impact you expect. You should get
an acknowledgement within a few days; we'll agree on a fix and disclosure timeline with you and credit
you in the release notes if you'd like.

## How RecallDeck protects your data

- Passwords are hashed with scrypt (Node `crypto`), salted per user and compared in constant time.
- Session tokens are 256-bit random values; only their SHA-256 hash is stored. Cookies are `HttpOnly`,
  `SameSite=Lax` and `Secure` in production.
- Changing your password signs out every other session.
- Sign-in and sign-up are rate-limited.
- Every query is scoped to the signed-in user; other users' data returns 404.
- A Content-Security-Policy, `frame-ancestors 'none'`, `nosniff` and a strict referrer policy are sent
  with pages; SvelteKit checks the origin of form posts, and the API rejects cross-site cookie writes.
- Inputs are validated with zod and backed by database constraints.

## Operator checklist

- Serve over HTTPS and set `ORIGIN` to the public URL and `COOKIE_SECURE=true`.
- Use a strong, unique PostgreSQL password and don't expose port 5432 publicly.
- Disable the demo seed on private instances (run only `npm run db:migrate`).
- Keep dependencies current — Dependabot opens weekly update PRs.
- With more than one app instance, move rate limiting to a shared store or your proxy.
