import { createRoute, z } from '@hono/zod-openapi';
import * as decks from '../../services/deck.service';
import * as cardsSvc from '../../services/card.service';
import {
	cardInputSchema,
	cardListQuerySchema,
	deckInputSchema,
	deckUpdateSchema,
	importSchema
} from '../../../validation';
import { authed, createRouter, errorResponses, json } from '../context';
import { cardDto, deckDto, deckWithCountsDto } from '../dto';
import {
	CardPageSchema,
	CardSchema,
	DeckSchema,
	DeckWithCountsSchema,
	ErrorSchema,
	IdParam,
	ImportResultSchema
} from '../schemas';

const router = createRouter();
const deckParam = IdParam('deckId');

router.openapi(
	createRoute(
		authed({
			method: 'get',
			path: '/decks',
			tags: ['Decks'],
			summary: 'List your decks with card counts and what is due today',
			responses: { 200: json(z.array(DeckWithCountsSchema), 'Decks'), 401: errorResponses[401] }
		})
	),
	async (c) => c.json((await decks.listDecks(c.get('user').id)).map(deckWithCountsDto), 200)
);

router.openapi(
	createRoute(
		authed({
			method: 'post',
			path: '/decks',
			tags: ['Decks'],
			summary: 'Create a deck',
			request: {
				body: { required: true, content: { 'application/json': { schema: deckInputSchema } } }
			},
			responses: {
				201: json(DeckSchema, 'Created deck'),
				400: errorResponses[400],
				401: errorResponses[401],
				409: json(ErrorSchema, 'Deck name already used')
			}
		})
	),
	async (c) => c.json(deckDto(await decks.createDeck(c.get('user').id, c.req.valid('json'))), 201)
);

router.openapi(
	createRoute(
		authed({
			method: 'get',
			path: '/decks/{deckId}',
			tags: ['Decks'],
			summary: 'Get a deck with counts',
			request: { params: deckParam },
			responses: {
				200: json(DeckWithCountsSchema, 'Deck'),
				401: errorResponses[401],
				404: errorResponses[404]
			}
		})
	),
	async (c) =>
		c.json(
			deckWithCountsDto(await decks.getDeck(c.get('user').id, c.req.valid('param').deckId)),
			200
		)
);

router.openapi(
	createRoute(
		authed({
			method: 'patch',
			path: '/decks/{deckId}',
			tags: ['Decks'],
			summary: 'Rename a deck or change its daily limits',
			request: {
				params: deckParam,
				body: { required: true, content: { 'application/json': { schema: deckUpdateSchema } } }
			},
			responses: {
				200: json(DeckSchema, 'Updated deck'),
				400: errorResponses[400],
				401: errorResponses[401],
				404: errorResponses[404],
				409: json(ErrorSchema, 'Deck name already used')
			}
		})
	),
	async (c) =>
		c.json(
			deckDto(
				await decks.updateDeck(c.get('user').id, c.req.valid('param').deckId, c.req.valid('json'))
			),
			200
		)
);

router.openapi(
	createRoute(
		authed({
			method: 'delete',
			path: '/decks/{deckId}',
			tags: ['Decks'],
			summary: 'Delete a deck and all its cards and history',
			request: { params: deckParam },
			responses: {
				204: { description: 'Deleted' },
				401: errorResponses[401],
				404: errorResponses[404]
			}
		})
	),
	async (c) => {
		await decks.deleteDeck(c.get('user').id, c.req.valid('param').deckId);
		return c.body(null, 204);
	}
);

router.openapi(
	createRoute(
		authed({
			method: 'get',
			path: '/decks/{deckId}/cards',
			tags: ['Cards'],
			summary: 'List and search cards in a deck',
			request: { params: deckParam, query: cardListQuerySchema },
			responses: {
				200: json(CardPageSchema, 'A page of cards'),
				401: errorResponses[401],
				404: errorResponses[404]
			}
		})
	),
	async (c) => {
		const page = await cardsSvc.listCards(
			c.get('user').id,
			c.req.valid('param').deckId,
			c.req.valid('query')
		);
		return c.json({ ...page, items: page.items.map(cardDto) }, 200);
	}
);

router.openapi(
	createRoute(
		authed({
			method: 'post',
			path: '/decks/{deckId}/cards',
			tags: ['Cards'],
			summary: 'Add a card to a deck',
			request: {
				params: deckParam,
				body: { required: true, content: { 'application/json': { schema: cardInputSchema } } }
			},
			responses: {
				201: json(CardSchema, 'Created card'),
				400: errorResponses[400],
				401: errorResponses[401],
				404: errorResponses[404]
			}
		})
	),
	async (c) =>
		c.json(
			cardDto(
				await cardsSvc.createCard(
					c.get('user').id,
					c.req.valid('param').deckId,
					c.req.valid('json')
				)
			),
			201
		)
);

router.openapi(
	createRoute(
		authed({
			method: 'get',
			path: '/decks/{deckId}/tags',
			tags: ['Cards'],
			summary: 'Distinct tags used in a deck',
			request: { params: deckParam },
			responses: {
				200: json(z.array(z.string()), 'Tags'),
				401: errorResponses[401],
				404: errorResponses[404]
			}
		})
	),
	async (c) => c.json(await cardsSvc.listTags(c.get('user').id, c.req.valid('param').deckId), 200)
);

router.openapi(
	createRoute(
		authed({
			method: 'post',
			path: '/decks/{deckId}/import',
			tags: ['Cards'],
			summary: 'Import cards from CSV text (front, back, tags)',
			description:
				'Header row optional. Tags are separated by spaces. Cards whose front already exists in the deck are skipped.',
			request: {
				params: deckParam,
				body: { required: true, content: { 'application/json': { schema: importSchema } } }
			},
			responses: {
				200: json(ImportResultSchema, 'Import summary'),
				400: errorResponses[400],
				401: errorResponses[401],
				404: errorResponses[404]
			}
		})
	),
	async (c) =>
		c.json(
			await cardsSvc.importCards(
				c.get('user').id,
				c.req.valid('param').deckId,
				c.req.valid('json')
			),
			200
		)
);

router.openapi(
	createRoute(
		authed({
			method: 'get',
			path: '/decks/{deckId}/export',
			tags: ['Cards'],
			summary: 'Download a deck as CSV',
			request: { params: deckParam },
			responses: {
				200: { description: 'CSV file', content: { 'text/csv': { schema: z.string() } } },
				401: errorResponses[401],
				404: errorResponses[404]
			}
		})
	),
	async (c) => {
		const { filename, csv } = await cardsSvc.exportCards(
			c.get('user').id,
			c.req.valid('param').deckId
		);
		return c.body(csv, 200, {
			'content-type': 'text/csv; charset=utf-8',
			'content-disposition': `attachment; filename="${filename}"`
		});
	}
);

export default router;
