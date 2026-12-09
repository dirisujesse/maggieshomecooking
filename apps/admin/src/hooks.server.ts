import { env } from "cloudflare:workers";
import type { Handle, HandleServerError } from "@sveltejs/kit/hooks";
import { checkAccess } from "#lib/server/auth.ts";

export const handle: Handle = async ({ event, resolve }) => {
	const access = await checkAccess(event.request, env);
	if (!access.ok) {
		return new Response(access.message, {
			status: access.status,
			headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
		});
	}
	event.locals.user = { email: access.email };

	const response = await resolve(event);
	response.headers.set("x-frame-options", "DENY");
	response.headers.set("x-content-type-options", "nosniff");
	response.headers.set("referrer-policy", "strict-origin-when-cross-origin");
	response.headers.set("x-robots-tag", "noindex, nofollow");
	if (!response.headers.has("cache-control")) response.headers.set("cache-control", "no-store");
	return response;
};

/** Errors from `error(...)` and SvelteKit keep their own message. Unexpected ones are logged and shown plainly. */
export const handleError: HandleServerError = ({ kind, error }) => {
	if (kind !== "unknown") return;
	console.error(error);
	// Only the signed-in owner sees the dashboard, so the real message helps more than a generic one.
	return { message: error instanceof Error ? error.message : "Something went wrong." };
};
