import type { AdminUser, Session } from "#lib/server/auth.ts";

declare global {
	namespace App {
		interface Locals {
			/** The signed-in person; null on the sign-in pages. */
			user: AdminUser | null;
			/** The browser's session, including one still waiting for the authenticator code. */
			session: Session | null;
		}
		interface Error {
			message: string;
		}
	}
	namespace Cloudflare {
		interface Env {
			/** Optional secrets, set in the Worker's settings. */
			YOUTUBE_API_KEY?: string;
			YOUTUBE_CHANNEL_ID?: string;
		}
	}
}

export {};
