import { createRoute, z } from '@hono/zod-openapi';
import * as cardsSvc from '../../services/card.service';
import * as study from '../../services/study.service';
import { cardUpdateSchema, reviewInputSchema } from '../../../validation';
import { authed, createRouter, errorResponses, json } from '../context';
import { cardDto, reviewLogDto, studyStateDto } from '../dto';
import {
	CardSchema,
	ErrorSchema,
	IdParam,
	ReviewLogSchema,
	ReviewResultSchema,
	StudyStateSchema
} from '../schemas';

const router = createRouter();
const cardParam = IdParam('cardId');
const deckParam = IdParam('deckId');

router.openapi(
	createRoute(
		authed({
			method: 'get',
			path: '/cards/{cardId}',
			tags: ['Cards'],
			summary: 'Get a card',
			request: { params: cardParam },
			responses: {
				200: json(CardSchema, 'Card'),
				401: errorResponses[401],
				404: errorResponses[404]
			}
		})
	),
	async (c) =>
		c.json(cardDto(await cardsSvc.getCard(c.get('user').id, c.req.valid('param').cardId)), 200)
);

router.openapi(
	createRoute(
		authed({
			method: 'patch',
			path: '/cards/{cardId}',
			tags: ['Cards'],
			summary: 'Edit a card, or suspend / unsuspend it',
			request: {
				params: cardParam,
				body: { required: true, content: { 'application/json': { schema: cardUpdateSchema } } }
			},
			responses: {
				200: json(CardSchema, 'Updated card'),
				400: errorResponses[400],
				401: errorResponses[401],
				404: errorResponses[404]
			}
		})
	),
	async (c) =>
		c.json(
			cardDto(
				await cardsSvc.updateCard(
					c.get('user').id,
					c.req.valid('param').cardId,
					c.req.valid('json')
				)
			),
			200
		)
);

router.openapi(
	createRoute(
		authed({
			method: 'delete',
			path: '/cards/{cardId}',
			tags: ['Cards'],
			summary: 'Delete a card and its review history',
			request: { params: cardParam },
			responses: {
				204: { description: 'Deleted' },
				401: errorResponses[401],
				404: errorResponses[404]
			}
		})
	),
	async (c) => {
		await cardsSvc.deleteCard(c.get('user').id, c.req.valid('param').cardId);
		return c.body(null, 204);
	}
);

router.openapi(
	createRoute(
		authed({
			method: 'post',
			path: '/cards/{cardId}/reset',
			tags: ['Cards'],
			summary: 'Forget progress and make the card new again',
			request: { params: cardParam },
			responses: {
				200: json(CardSchema, 'Reset card'),
				401: errorResponses[401],
				404: errorResponses[404]
			}
		})
	),
	async (c) =>
		c.json(cardDto(await cardsSvc.resetCard(c.get('user').id, c.req.valid('param').cardId)), 200)
);

router.openapi(
	createRoute(
		authed({
			method: 'get',
			path: '/cards/{cardId}/reviews',
			tags: ['Study'],
			summary: 'Review history of a card (newest first, max 100)',
			request: { params: cardParam },
			responses: {
				200: json(z.array(ReviewLogSchema), 'Review log'),
				401: errorResponses[401],
				404: errorResponses[404]
			}
		})
	),
	async (c) =>
		c.json(
			(await cardsSvc.cardHistory(c.get('user').id, c.req.valid('param').cardId)).map(reviewLogDto),
			200
		)
);

router.openapi(
	createRoute(
		authed({
			method: 'get',
			path: '/decks/{deckId}/study',
			tags: ['Study'],
			summary: 'Next card to study and remaining counts for today',
			request: { params: deckParam },
			responses: {
				200: json(StudyStateSchema, 'Study state'),
				401: errorResponses[401],
				404: errorResponses[404]
			}
		})
	),
	async (c) =>
		c.json(
			studyStateDto(await study.getStudyState(c.get('user').id, c.req.valid('param').deckId)),
			200
		)
);

router.openapi(
	createRoute(
		authed({
			method: 'post',
			path: '/cards/{cardId}/review',
			tags: ['Study'],
			summary: 'Answer a card: 1 Again, 2 Hard, 3 Good, 4 Easy',
			description:
				'Applies the scheduler, logs the review and returns the next study state for the deck.',
			request: {
				params: cardParam,
				body: { required: true, content: { 'application/json': { schema: reviewInputSchema } } }
			},
			responses: {
				200: json(ReviewResultSchema, 'Updated card, review log and next study state'),
				400: errorResponses[400],
				401: errorResponses[401],
				404: errorResponses[404],
				409: json(ErrorSchema, 'Card is suspended')
			}
		})
	),
	async (c) => {
		const userId = c.get('user').id;
		const result = await study.reviewCard(userId, c.req.valid('param').cardId, c.req.valid('json'));
		const next = await study.getStudyState(userId, result.card.deckId);
		return c.json(
			{ card: cardDto(result.card), log: reviewLogDto(result.log), study: studyStateDto(next) },
			200
		);
	}
);

export default router;
