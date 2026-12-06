# Architecture Decision Records

Significant decisions are recorded here in the [MADR](https://adr.github.io/madr/) format
(Markdown Any Decision Records). Each record states the context, the options considered and why
one was chosen, so later changes can revisit the reasoning instead of guessing it.

| ADR                                                    | Title                                                                  | Status   | Date       |
| ------------------------------------------------------ | ---------------------------------------------------------------------- | -------- | ---------- |
| [0001](0001-record-architecture-decisions.md)          | Record architecture decisions                                          | Accepted | 2026-12-07 |
| [0002](0002-sveltekit-with-hono-api-in-one-process.md) | SvelteKit with a Hono REST API in one process                          | Accepted | 2026-12-07 |
| [0003](0003-cookie-sessions-with-hashed-tokens.md)     | Server-side sessions with hashed tokens instead of JWTs                | Accepted | 2026-12-07 |
| [0004](0004-sm2-scheduler-as-pure-domain-module.md)    | SM-2 style scheduler as a pure domain module with time-zone study days | Accepted | 2026-12-07 |

## Writing a new ADR

1. Copy the most recent ADR and give it the next number: `NNNN-short-title.md`.
2. Fill in context, drivers, options, outcome and consequences. Keep it to a page or two.
3. Add it to the table above and link it from the pull request.
4. Never rewrite an accepted ADR — supersede it with a new one and update the old status to
   `Superseded by ADR-NNNN`.
