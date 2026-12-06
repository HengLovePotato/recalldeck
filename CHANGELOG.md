# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and this
project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-07

### Added

- Accounts with email + password (scrypt), server-side sessions with hashed tokens, sliding expiry,
  `HttpOnly` cookie or bearer token, rate-limited sign-in/sign-up, profile settings (name, time zone,
  daily goal) and password change that signs out other sessions.
- Decks with colour and daily limits (new cards per day, maximum reviews per day).
- Cards with tags: create, edit, search, filter by state or tag, suspend, reset and delete.
- CSV import (RFC 4180, header detection, duplicate skipping, per-line errors) and CSV export.
- SM-2 style scheduler with learning and relearning steps, ease factors, interval fuzz and interval
  previews on every answer button.
- Daily study queue in the user's time zone with learn-ahead; keyboard-driven study screen.
- Dashboard with due cards per deck, streak, daily goal and 7-day forecast.
- Stats: streaks, reviews per day, true retention, forecast and card maturity, per deck or overall.
- REST API at `/api/v1` built with Hono and zod-openapi, with a generated OpenAPI 3.1 document.
- PostgreSQL schema and migrations with Drizzle; seed script that simulates a month of study history
  for two demo accounts.
- Unit, browser component, API integration (PostgreSQL) and Playwright end-to-end tests.
- Dockerfile, Docker Compose stack, GitHub Actions CI, Dependabot, issue and PR templates.
- Documentation: README, architecture (C4), database, API, ADRs, tutorial, how-to guides,
  explanation of the scheduler, and Mermaid diagrams.

[Unreleased]: https://github.com/YOUR-USERNAME/recalldeck/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/YOUR-USERNAME/recalldeck/releases/tag/v0.1.0
