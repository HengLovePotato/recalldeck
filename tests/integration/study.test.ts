import { describe, expect, it } from 'vitest';
import { getStudyState, reviewCard } from '../../src/lib/server/services/study.service';
import { getStats } from '../../src/lib/server/services/stats.service';
import { call, createCard, createDeck, signup, useCleanDatabase } from './helpers';

useCleanDatabase();

describe('study queue over the API', () => {
	it('serves new cards in creation order with interval previews', async () => {
		const { token } = await signup();
		const deck = await createDeck(token);
		const first = await createCard(token, deck.id, { front: 'uno', back: 'one' });
		await createCard(token, deck.id, { front: 'dos', back: 'two' });

		const res = await call('GET', `/decks/${deck.id}/study`, { token });
		expect(res.status).toBe(200);
		expect(res.body.counts).toEqual({ new: 2, learning: 0, review: 0 });
		expect(res.body.card).toMatchObject({ id: first.id, front: 'uno', back: 'one', state: 'new' });
		expect(res.body.card.intervals).toEqual({ '1': '1m', '2': '6m', '3': '10m', '4': '4d' });
	});

	it('moves a card through learning to review and logs every answer', async () => {
		const { token } = await signup();
		const deck = await createDeck(token);
		const card = await createCard(token, deck.id);

		const good = await call('POST', `/cards/${card.id}/review`, {
			token,
			body: { rating: 3, durationMs: 4200 }
		});
		expect(good.status).toBe(200);
		expect(good.body.card).toMatchObject({ state: 'learning', reps: 1 });
		expect(good.body.log).toMatchObject({
			rating: 3,
			stateBefore: 'new',
			stateAfter: 'learning',
			durationMs: 4200
		});
		expect(good.body.study.counts).toEqual({ new: 0, learning: 1, review: 0 });
		expect(good.body.study.reviewedToday).toBe(1);

		const easy = await call('POST', `/cards/${card.id}/review`, { token, body: { rating: 4 } });
		expect(easy.body.card).toMatchObject({ state: 'review', intervalDays: 4 });
		expect(easy.body.study.card).toBeNull();

		const history = await call('GET', `/cards/${card.id}/reviews`, { token });
		expect(history.body.map((l: { rating: number }) => l.rating)).toEqual([4, 3]);
	});

	it('validates ratings and refuses to review suspended cards', async () => {
		const { token } = await signup();
		const deck = await createDeck(token);
		const card = await createCard(token, deck.id);
		expect(
			(await call('POST', `/cards/${card.id}/review`, { token, body: { rating: 5 } })).status
		).toBe(400);
		expect((await call('POST', `/cards/${card.id}/review`, { token, body: {} })).status).toBe(400);
		await call('PATCH', `/cards/${card.id}`, { token, body: { suspended: true } });
		const res = await call('POST', `/cards/${card.id}/review`, { token, body: { rating: 3 } });
		expect(res.status).toBe(409);
		expect((await call('GET', `/decks/${deck.id}/study`, { token })).body.card).toBeNull();
	});

	it('enforces the daily new-card limit', async () => {
		const { token } = await signup();
		const deck = await createDeck(token, { newPerDay: 2 });
		const cards = [];
		for (let i = 0; i < 4; i++) cards.push(await createCard(token, deck.id));

		expect((await call('GET', `/decks/${deck.id}/study`, { token })).body.counts.new).toBe(2);
		await call('POST', `/cards/${cards[0].id}/review`, { token, body: { rating: 4 } });
		await call('POST', `/cards/${cards[1].id}/review`, { token, body: { rating: 4 } });
		const after = await call('GET', `/decks/${deck.id}/study`, { token });
		expect(after.body.counts).toEqual({ new: 0, learning: 0, review: 0 });
		expect(after.body.card).toBeNull();
	});

	it('serialises concurrent answers to the same card', async () => {
		const { token } = await signup();
		const deck = await createDeck(token);
		const card = await createCard(token, deck.id);
		const results = await Promise.all([
			call('POST', `/cards/${card.id}/review`, { token, body: { rating: 3 } }),
			call('POST', `/cards/${card.id}/review`, { token, body: { rating: 3 } })
		]);
		expect(results.map((r) => r.status)).toEqual([200, 200]);
		const final = await call('GET', `/cards/${card.id}`, { token });
		expect(final.body.reps).toBe(2);
		expect(final.body.state).toBe('review');
	});
});

describe('scheduling over several days (service level, injected clock)', () => {
	const day = (n: number, hour = 9) => new Date(Date.UTC(2026, 11, 1 + n, hour));

	it('brings review cards back when due and applies the review limit', async () => {
		const { token, user } = await signup();
		const deck = await createDeck(token, { reviewsPerDay: 1 });
		const a = await createCard(token, deck.id);
		const b = await createCard(token, deck.id);
		await reviewCard(user.id, a.id, { rating: 4 }, day(0), () => 0.5);
		await reviewCard(user.id, b.id, { rating: 4 }, day(0), () => 0.5);

		expect((await getStudyState(user.id, deck.id, day(2))).counts.review).toBe(0);
		const due = await getStudyState(user.id, deck.id, day(4));
		expect(due.counts.review).toBe(1); // two are due, but reviewsPerDay = 1
		expect(due.card?.state).toBe('review');

		await reviewCard(user.id, due.card!.id, { rating: 3 }, day(4), () => 0.5);
		expect((await getStudyState(user.id, deck.id, day(4, 10))).counts.review).toBe(0);
	});

	it('computes streaks, retention, forecast and card maturity in the user time zone', async () => {
		const { token, user } = await signup({ timezone: 'Asia/Kuala_Lumpur' });
		const deck = await createDeck(token);
		const c1 = await createCard(token, deck.id);
		const c2 = await createCard(token, deck.id);
		const fixed = () => 0.5;

		// 2026-12-01 20:00 UTC is already 2026-12-02 in Kuala Lumpur (UTC+8).
		await reviewCard(
			user.id,
			c1.id,
			{ rating: 4, durationMs: 60_000 },
			new Date('2026-12-01T20:00:00Z'),
			fixed
		);
		await reviewCard(user.id, c2.id, { rating: 4 }, new Date('2026-12-03T02:00:00Z'), fixed);
		await reviewCard(user.id, c1.id, { rating: 1 }, new Date('2026-12-06T02:00:00Z'), fixed);
		await reviewCard(user.id, c1.id, { rating: 3 }, new Date('2026-12-06T02:15:00Z'), fixed);
		await reviewCard(user.id, c2.id, { rating: 3 }, new Date('2026-12-07T01:00:00Z'), fixed);

		const now = new Date('2026-12-07T03:00:00Z');
		const stats = await getStats(user.id, { days: 7 }, now);
		expect(stats.timezone).toBe('Asia/Kuala_Lumpur');
		expect(stats.today).toMatchObject({ date: '2026-12-07', reviews: 1 });
		expect(stats.streak).toMatchObject({ current: 2, longest: 2, studiedToday: true });
		expect(stats.days.map((d) => d.reviews)).toEqual([0, 1, 1, 0, 0, 2, 1]);
		expect(stats.days[1]).toMatchObject({ date: '2026-12-02', minutes: 1 });
		// Review-state answers: c1 Again (fail) and c2 Good (pass).
		expect(stats.retention).toEqual({ answered: 2, passed: 1, rate: 0.5 });
		expect(stats.cards).toMatchObject({ new: 0, learning: 0, young: 2, mature: 0, total: 2 });
		expect(stats.forecast).toHaveLength(7);
		expect(stats.forecast.reduce((n, f) => n + f.due, 0)).toBe(1);
		expect(stats.totals.reviews).toBe(5);
	});

	it('scopes stats to one deck and checks ownership', async () => {
		const a = await signup();
		const b = await signup();
		const deck = await createDeck(a.token);
		const res = await call('GET', `/stats?deckId=${deck.id}&days=14`, { token: a.token });
		expect(res.status).toBe(200);
		expect(res.body.days).toHaveLength(14);
		expect((await call('GET', `/stats?deckId=${deck.id}`, { token: b.token })).status).toBe(404);
		expect((await call('GET', '/stats?days=3', { token: a.token })).status).toBe(400);
	});
});
