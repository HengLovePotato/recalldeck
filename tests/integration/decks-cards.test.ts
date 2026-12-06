import { describe, expect, it } from 'vitest';
import { call, createCard, createDeck, MISSING_ID, signup, useCleanDatabase } from './helpers';

useCleanDatabase();

describe('decks', () => {
	it('creates, lists, updates and deletes a deck', async () => {
		const { token } = await signup();
		const created = await call('POST', '/decks', {
			token,
			body: { name: '  Japanese N5 kanji ', description: 'JLPT prep', color: 'rose', newPerDay: 15 }
		});
		expect(created.status).toBe(201);
		expect(created.body).toMatchObject({
			name: 'Japanese N5 kanji',
			color: 'rose',
			newPerDay: 15,
			reviewsPerDay: 200
		});

		const list = await call('GET', '/decks', { token });
		expect(list.body).toHaveLength(1);
		expect(list.body[0].counts).toEqual({
			total: 0,
			new: 0,
			learning: 0,
			review: 0,
			suspended: 0,
			dueToday: { new: 0, learning: 0, review: 0 }
		});

		const updated = await call('PATCH', `/decks/${created.body.id}`, {
			token,
			body: { reviewsPerDay: 50 }
		});
		expect(updated.status).toBe(200);
		expect(updated.body.reviewsPerDay).toBe(50);

		expect((await call('DELETE', `/decks/${created.body.id}`, { token })).status).toBe(204);
		expect((await call('GET', `/decks/${created.body.id}`, { token })).status).toBe(404);
	});

	it('rejects duplicate names per user but allows the same name for different users', async () => {
		const a = await signup();
		const b = await signup();
		await createDeck(a.token, { name: 'Biology' });
		expect(
			(await call('POST', '/decks', { token: a.token, body: { name: 'Biology' } })).status
		).toBe(409);
		expect(
			(await call('POST', '/decks', { token: b.token, body: { name: 'Biology' } })).status
		).toBe(201);
	});

	it('validates limits and names', async () => {
		const { token } = await signup();
		const res = await call('POST', '/decks', {
			token,
			body: { name: '', newPerDay: -1, reviewsPerDay: 99999, color: 'neon' }
		});
		expect(res.status).toBe(400);
		const paths = res.body.error.details.map((d: { path: string }) => d.path);
		expect(paths).toEqual(expect.arrayContaining(['name', 'newPerDay', 'reviewsPerDay', 'color']));
	});

	it("hides other users' decks behind 404s", async () => {
		const owner = await signup();
		const intruder = await signup();
		const deck = await createDeck(owner.token);
		for (const [method, path, body] of [
			['GET', `/decks/${deck.id}`, undefined],
			['PATCH', `/decks/${deck.id}`, { name: 'Mine now' }],
			['DELETE', `/decks/${deck.id}`, undefined],
			['GET', `/decks/${deck.id}/cards`, undefined],
			['POST', `/decks/${deck.id}/cards`, { front: 'a', back: 'b' }],
			['GET', `/decks/${deck.id}/study`, undefined]
		] as const) {
			const res = await call(method, path, { token: intruder.token, body });
			expect(res.status, `${method} ${path}`).toBe(404);
		}
		expect((await call('GET', '/decks', { token: intruder.token })).body).toEqual([]);
	});

	it('treats malformed and unknown ids as not found', async () => {
		const { token } = await signup();
		expect((await call('GET', '/decks/not-a-uuid', { token })).status).toBe(404);
		expect((await call('GET', `/decks/${MISSING_ID}`, { token })).status).toBe(404);
	});
});

describe('cards', () => {
	it('creates, edits, suspends, resets and deletes a card', async () => {
		const { token } = await signup();
		const deck = await createDeck(token);
		const card = await createCard(token, deck.id, {
			front: 'el perro',
			back: 'the dog',
			tags: ['Animals', '#a1', 'animals']
		});
		expect(card).toMatchObject({
			state: 'new',
			suspended: false,
			tags: ['animals', 'a1'],
			reps: 0
		});

		const edited = await call('PATCH', `/cards/${card.id}`, {
			token,
			body: { back: 'the dog (m.)', suspended: true }
		});
		expect(edited.body).toMatchObject({ back: 'the dog (m.)', suspended: true });

		const counts = (await call('GET', `/decks/${deck.id}`, { token })).body.counts;
		expect(counts).toMatchObject({ total: 1, new: 0, suspended: 1 });

		const reset = await call('POST', `/cards/${card.id}/reset`, { token });
		expect(reset.status).toBe(200);
		expect(reset.body.state).toBe('new');

		expect((await call('DELETE', `/cards/${card.id}`, { token })).status).toBe(204);
		expect((await call('GET', `/cards/${card.id}`, { token })).status).toBe(404);
	});

	it('requires both sides and limits field length', async () => {
		const { token } = await signup();
		const deck = await createDeck(token);
		const res = await call('POST', `/decks/${deck.id}/cards`, {
			token,
			body: { front: '   ', back: 'x'.repeat(4001) }
		});
		expect(res.status).toBe(400);
		expect(res.body.error.details.map((d: { path: string }) => d.path)).toEqual(['front', 'back']);
	});

	it('searches by text, tag and state with pagination', async () => {
		const { token } = await signup();
		const deck = await createDeck(token);
		await createCard(token, deck.id, { front: 'la manzana', back: 'the apple', tags: ['food'] });
		await createCard(token, deck.id, { front: 'el pan', back: 'the bread', tags: ['food'] });
		const s = await createCard(token, deck.id, {
			front: 'el tren',
			back: 'the train',
			tags: ['travel']
		});
		await call('PATCH', `/cards/${s.id}`, { token, body: { suspended: true } });

		const byText = await call('GET', `/decks/${deck.id}/cards?q=APPLE`, { token });
		expect(byText.body.items.map((c: { front: string }) => c.front)).toEqual(['la manzana']);

		const byTag = await call('GET', `/decks/${deck.id}/cards?tag=food`, { token });
		expect(byTag.body.total).toBe(2);

		const suspended = await call('GET', `/decks/${deck.id}/cards?state=suspended`, { token });
		expect(suspended.body.items).toHaveLength(1);

		const page = await call('GET', `/decks/${deck.id}/cards?limit=2&offset=2`, { token });
		expect(page.body).toMatchObject({ total: 3, limit: 2, offset: 2 });
		expect(page.body.items).toHaveLength(1);

		const wildcard = await call('GET', `/decks/${deck.id}/cards?q=%25`, { token });
		expect(wildcard.body.total).toBe(0);

		const tags = await call('GET', `/decks/${deck.id}/tags`, { token });
		expect(tags.body).toEqual(['food', 'travel']);
	});

	it('imports CSV, skipping duplicates and reporting bad rows, then exports it back', async () => {
		const { token } = await signup();
		const deck = await createDeck(token, { name: 'Capitals of Europe' });
		await createCard(token, deck.id, { front: 'France', back: 'Paris' });
		const csv =
			'front,back,tags\nfrance,Paris,dup\nGermany,Berlin,europe\n"Italy, Republic of",Rome,europe south\nSpain\nGermany,Berlin again\n';
		const res = await call('POST', `/decks/${deck.id}/import`, { token, body: { csv } });
		expect(res.status).toBe(200);
		expect(res.body).toEqual({
			imported: 2,
			duplicates: 2,
			errors: [{ line: 5, message: 'Both front and back are required' }]
		});

		const exported = await call('GET', `/decks/${deck.id}/export`, { token });
		expect(exported.status).toBe(200);
		expect(exported.headers.get('content-type')).toContain('text/csv');
		expect(exported.headers.get('content-disposition')).toContain('capitals-of-europe.csv');
		expect(exported.body).toContain('"Italy, Republic of",Rome,europe south');
		expect(exported.body.split('\r\n')[0]).toBe('front,back,tags');
	});

	it("does not reveal other users' cards", async () => {
		const owner = await signup();
		const intruder = await signup();
		const deck = await createDeck(owner.token);
		const card = await createCard(owner.token, deck.id);
		expect((await call('GET', `/cards/${card.id}`, { token: intruder.token })).status).toBe(404);
		expect(
			(await call('PATCH', `/cards/${card.id}`, { token: intruder.token, body: { front: 'x' } }))
				.status
		).toBe(404);
		expect(
			(
				await call('POST', `/cards/${card.id}/review`, {
					token: intruder.token,
					body: { rating: 3 }
				})
			).status
		).toBe(404);
		expect((await call('DELETE', `/cards/${card.id}`, { token: intruder.token })).status).toBe(404);
	});
});
