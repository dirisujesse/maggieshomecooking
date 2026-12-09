declare global {
	namespace App {
		interface Locals {
			/** The person Cloudflare Access signed in. */
			user: { email: string };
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
