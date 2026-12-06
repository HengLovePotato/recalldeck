// See https://svelte.dev/docs/kit/types#app.d.ts
import type { PublicUser } from '#lib/server/services/auth.service.ts';

declare global {
	namespace App {
		interface Error {
			message: string;
		}
		interface Locals {
			user: PublicUser | null;
			sessionToken: string | null;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
