---
status: accepted
date: 2026-12-07
---

# ADR-0001: Record architecture decisions

## Context and problem statement

RecallDeck is a small codebase that will be read by people who weren't there when it was written —
reviewers, contributors and future maintainers. Without a record, the reasons behind choices such as
"why is the API inside SvelteKit?" or "why not JWTs?" get lost and are re-litigated.

## Decision drivers

- Decisions should be discoverable next to the code, in version control.
- Writing one should take minutes, not hours.
- The format should be familiar to other developers.

## Considered options

1. MADR (Markdown Any Decision Records) files in `docs/adr/`
2. A wiki page
3. No formal record — rely on commit messages and PR descriptions

## Decision outcome

Chosen option: **MADR files in `docs/adr/`**, because they are versioned with the code, reviewed in
pull requests and use a widely known template.

### Consequences

- Good: the reasoning travels with the repository, including forks and offline clones.
- Good: reviewers can ask for an ADR when a change alters architecture.
- Bad: small extra effort per significant decision; mitigated by keeping ADRs short.
