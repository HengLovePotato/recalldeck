# How RecallDeck schedules your cards

## The idea

You forget new information quickly, but each successful recall makes the memory last longer. Spaced
repetition exploits this: review a card just before you'd forget it, and the gap before the next
review can grow — days, then weeks, then months. You spend time on what you're about to lose, not on
what you already know.

## Four answers

After revealing a card you rate your recall:

| Answer        | Meaning                   | Effect                                                        |
| ------------- | ------------------------- | ------------------------------------------------------------- |
| **Again** (1) | I forgot                  | Card goes back to short steps; a review card counts a _lapse_ |
| **Hard** (2)  | Recalled with real effort | Small step forward, card gets a little "harder"               |
| **Good** (3)  | Recalled normally         | Normal growth                                                 |
| **Easy** (4)  | Trivial                   | Big jump, card gets "easier"                                  |

Every button shows the interval it would schedule, computed by the same function that applies your
answer — no surprises.

## Learning: short steps first

A **new** card isn't trusted with days yet. It goes through _learning steps_ of 1 minute and
10 minutes. Good moves to the next step; after the last one the card **graduates** to a 1-day
interval. Easy graduates immediately with 4 days.

## Reviewing: the interval grows with ease

A graduated card is in **review**. It has an _ease factor_ (starts at 2.5×):

- **Good:** next interval ≈ current interval × ease (plus half credit if you were late).
- **Hard:** interval × 1.2, ease −0.15.
- **Easy:** interval × ease × 1.3, ease +0.15.

Intervals of three days or more get a small random spread (±5 %) so cards added together don't
always come back together.

## Forgetting: relearning

Again on a review card is a **lapse**: ease drops by 0.20 (never below 1.3), the interval is halved,
and the card does a 10-minute **relearning** step before returning to review. Cards you keep
forgetting therefore come back more often until they stick.

## What you see each day

The study queue shows, in order:

1. learning and relearning cards that are due (short steps shouldn't wait),
2. review cards due before **midnight in your time zone**, up to the deck's _maximum reviews per day_,
3. the oldest unseen cards, up to the deck's _new cards per day_.

If only a learning card due in the next 20 minutes is left, it's shown early so you can finish.

## Streaks and retention

- A **streak** is the number of consecutive local days with at least one review. It stays alive
  until the end of today, so you're nudged ("review a card today to keep it going") rather than
  punished at midnight.
- **Retention** on the Stats page counts only answers to cards that were already in review — the
  share that weren't "Again". If it drops lower than you'd like, introduce fewer new cards per
  day; if it's consistently very high, you may be reviewing more often than you need to.

## Lineage

This is the SM-2 algorithm (SuperMemo, 1987) with learning steps, as popularised by Anki. Why we
chose it over FSRS for now is recorded in
[ADR-0004](../adr/0004-sm2-scheduler-as-pure-domain-module.md).
