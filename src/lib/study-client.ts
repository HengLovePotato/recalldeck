/** Browser-side client for the study endpoints of the REST API. */

export type IntervalKey = '1' | '2' | '3' | '4';

export interface StudyCardView {
	id: string;
	front: string;
	back: string;
	tags: string[];
	state: string;
	intervals: Record<IntervalKey, string>;
}

export interface StudyStateView {
	deck: { id: string; name: string; color: string; newPerDay: number; reviewsPerDay: number };
	counts: { new: number; learning: number; review: number };
	card: StudyCardView | null;
	nextLearningDueAt: string | null;
	reviewedToday: number;
}

export class ApiError extends Error {
	constructor(
		readonly status: number,
		message: string
	) {
		super(message);
	}
}

async function request<T>(fetcher: typeof fetch, url: string, init?: RequestInit): Promise<T> {
	const res = await fetcher(url, {
		...init,
		headers: {
			accept: 'application/json',
			...(init?.body ? { 'content-type': 'application/json' } : {})
		},
		credentials: 'same-origin'
	});
	const body: unknown = await res.json().catch(() => null);
	if (!res.ok) {
		const message =
			(body as { error?: { message?: string } } | null)?.error?.message ??
			`Request failed (${res.status})`;
		throw new ApiError(res.status, message);
	}
	return body as T;
}

export function submitReview(
	cardId: string,
	rating: 1 | 2 | 3 | 4,
	durationMs: number,
	fetcher: typeof fetch = fetch
): Promise<{ study: StudyStateView }> {
	return request(fetcher, `/api/v1/cards/${cardId}/review`, {
		method: 'POST',
		body: JSON.stringify({
			rating,
			durationMs: Math.max(0, Math.min(3_600_000, Math.round(durationMs)))
		})
	});
}

export function fetchStudyState(
	deckId: string,
	fetcher: typeof fetch = fetch
): Promise<StudyStateView> {
	return request(fetcher, `/api/v1/decks/${deckId}/study`);
}
