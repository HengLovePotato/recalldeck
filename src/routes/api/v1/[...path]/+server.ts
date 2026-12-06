import { getApi } from '#lib/server/api/app.ts';
import type { RequestHandler } from './$types';

/** Forward every /api/v1/* request to the Hono REST API. */
const handler: RequestHandler = ({ request, getClientAddress }) =>
	getApi().fetch(request, { clientIp: getClientAddress() });

export const GET = handler;
export const POST = handler;
export const PATCH = handler;
export const PUT = handler;
export const DELETE = handler;
export const OPTIONS = handler;
