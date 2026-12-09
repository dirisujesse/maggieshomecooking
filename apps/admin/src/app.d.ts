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
}

export {};
