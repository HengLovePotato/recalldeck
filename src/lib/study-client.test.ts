import { describe, expect, it, vi } from 'vitest';
import { ApiError, fetchStudyState, submitReview } from './study-client';

const respond = (body: unknown, status = 200) =>
	vi.fn<typeof fetch>(() => Promise.resolve(new Response(JSON.stringify(body), { status })));

function bodyOf(init: RequestInit | undefined): { rating: number; durationMs: number } {
	return JSON.parse(init?.body as string) as { rating: number; durationMs: number };
}

describe('study client', () => {
	it('posts the rating with a clamped, rounded duration', async () => {
		const fetcher = respond({ study: { card: null } });
		await submitReview('card-1', 3, 1234.6, fetcher);
		const [url, init] = fetcher.mock.calls[0];
		expect(url).toBe('/api/v1/cards/card-1/review');
		expect(init?.method).toBe('POST');
		expect(bodyOf(init)).toEqual({ rating: 3, durationMs: 1235 });
		expect(new Headers(init?.headers).get('content-type')).toBe('application/json');

		await submitReview('card-1', 1, 9_999_999, fetcher);
		expect(bodyOf(fetcher.mock.calls[1][1]).durationMs).toBe(3_600_000);
	});

	it('fetches the study state for a deck', async () => {
		const fetcher = respond({ counts: { new: 1, learning: 0, review: 0 } });
		const state = await fetchStudyState('deck-9', fetcher);
		expect(fetcher.mock.calls[0][0]).toBe('/api/v1/decks/deck-9/study');
		expect(state.counts.new).toBe(1);
	});

	it('throws ApiError with the server message on failure', async () => {
		const fetcher = respond(
			{ error: { code: 'conflict', message: 'Suspended cards cannot be reviewed' } },
			409
		);
		const err = await submitReview('x', 3, 0, fetcher).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ApiError);
		expect(err).toMatchObject({ status: 409, message: 'Suspended cards cannot be reviewed' });
	});
});
