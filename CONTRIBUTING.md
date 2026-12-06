# Contributing to RecallDeck

Thanks for helping! This guide covers setup, the workflow and what a good pull request looks like.

## Setup

1. Install Node 22.17+ and PostgreSQL 16 (or run `docker compose up -d db`).
2. Follow [Local development](README.md#local-development) to create the databases, migrate and seed.
3. Install Chromium for component and e2e tests: `npx playwright install chromium`
   (or set `CHROME_PATH` to an existing Chrome).

## Workflow

1. Open or pick an issue and say you're working on it.
2. Branch from `main`: `feat/short-description`, `fix/…`, `docs/…`.
3. Make the change with tests. Keep business rules in `src/lib/server/services` or, if they need no
   I/O, in `src/lib/server/domain` with unit tests.
4. Run the checks:

   ```bash
   npm run lint && npm run format:check && npm run typecheck
   npm test
   npm run test:e2e        # when UI or flows change (seed the DB first)
   ```

5. Update docs: README/`docs/` for behaviour, `npm run openapi:export` for API changes, an
   [ADR](docs/adr/README.md) for architectural decisions, and `CHANGELOG.md` under **Unreleased**.
6. Open a pull request using the template.

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):

```
feat(study): show time spent per session
fix(stats): count reviews in the user's time zone
docs(api): document the export endpoint
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`.
Breaking changes use `!` (`feat(api)!: …`) and a `BREAKING CHANGE:` footer.

## Database changes

Edit `src/lib/server/db/schema.ts`, run `npm run db:generate`, review the SQL in `drizzle/`, and
commit both. CI fails if the schema and migrations disagree. Prefer additive, backwards-compatible
migrations.

## Code style

- TypeScript strict; no `any` in application code.
- Prettier formats everything (tabs, single quotes, 100 columns); ESLint must pass with no warnings.
- Svelte 5 runes (`$state`, `$derived`, `$props`). Internal links go through `resolve()` from
  `$app/paths`.
- Accessible by default: labelled inputs, keyboard support, visible focus, text alternatives for charts.

## Reporting bugs and requesting features

Use the issue templates. For security problems, follow [SECURITY.md](SECURITY.md) instead of opening
a public issue.

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE) and
that you'll follow the [Code of Conduct](CODE_OF_CONDUCT.md).
