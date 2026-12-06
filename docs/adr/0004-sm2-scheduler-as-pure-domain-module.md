---
status: accepted
date: 2026-12-07
---

# ADR-0004: SM-2 style scheduler as a pure domain module with time-zone study days

## Context and problem statement

The heart of RecallDeck is deciding when each card is shown again and what to study today. Which
algorithm should we use, where should it live, and what does "today" mean for users around the world?

## Decision drivers

- Predictable, explainable behaviour (users see the next interval on every answer button).
- Exhaustively testable without a database or a clock.
- Correct day boundaries in the user's time zone, including DST changes.
- Room to swap in a different algorithm later.

## Considered options

1. **SM-2 with learning/relearning steps (the model popularised by Anki), implemented as pure
   functions** in `src/lib/server/domain/`.
2. FSRS (Free Spaced Repetition Scheduler), a newer model fitted to review history.
3. Simple Leitner boxes.

## Decision outcome

Chosen option: **1**.

- `scheduler.ts` — `schedule(card, rating, now, options)` returns the next state, interval, ease and
  due date. Learning steps 1 m → 10 m; graduating interval 1 day; Easy 4 days; ease starts at 2.5,
  floor 1.3; Hard ×1.2 (ease −0.15); Good × ease (with half credit for overdue days); Easy × ease ×
  1.3 (ease +0.15); Again → relearning (10 m), lapse +1, ease −0.20, interval halved. Intervals of
  three days or more get ±5 % fuzz from an injected random source.
- `queue.ts` — `buildQueue()` orders due learning cards first, then reviews due before the end of the
  user's day (up to the deck's daily review limit), then the oldest new cards (up to the daily new
  limit), and "learns ahead" up to 20 minutes when nothing else is left.
- `time.ts` — day keys and day boundaries computed with `Intl` in the user's IANA time zone.
  `streak.ts` builds on it.
- Services pass `now` and the random source in, so integration tests can simulate several days, and
  the seed script replays a month of realistic history through the same code.
- Answers are applied inside a transaction that locks the card row (`SELECT … FOR UPDATE`) so two
  tabs can't apply the scheduler to the same starting state.

### Consequences

- Good: the algorithm is covered by fast, deterministic unit tests (no DB, no timers).
- Good: interval previews on the buttons come from the same function as the real answer.
- Good: the scheduler is replaceable behind the same `Schedule` shape (FSRS is on the roadmap).
- Bad: SM-2 doesn't personalise to a learner's memory the way FSRS can.

## Pros and cons of the other options

- **FSRS:** better retention per review, but needs parameter fitting and is harder to explain on a
  first version; planned as an opt-in later.
- **Leitner boxes:** trivially simple, but coarse fixed intervals and no notion of ease.
