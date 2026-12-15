import { env } from "cloudflare:workers";
import { dev } from "$app/env";
import { error, json, redirect } from "@sveltejs/kit";
import type { Handle, HandleServerError } from "@sveltejs/kit/hooks";
import { authConfig, getSession, SESSION_COOKIE } from "#lib/server/auth.ts";
import { canOpen, ROLE_LABEL, roleFor } from "#lib/roles.ts";

/** Pages anyone can open. */
const isSignInPage = (path: string) => path === "/login";
/** The authenticator step, for people who got the emailed code right. */
const isAuthenticatorPage = (path: string) => path === "/login/authenticator";

export const handle: Handle = async ({ event, resolve }) => {
	const path = event.url.pathname;
	const token = event.cookies.get(SESSION_COOKIE);
	const lookup = token ? await getSession(env.DB, authConfig(env), token) : null;
	const session = lookup?.session ?? null;
	// Told on the sign-in page, so being signed out doesn't look like a fault.
	const ended = lookup && !lookup.session && lookup.reason === "expired";
	if (token && !session) event.cookies.delete(SESSION_COOKIE, { path: "/", httpOnly: true, secure: !dev, sameSite: "lax" });
	event.locals.session = session;
	event.locals.user = session && !session.pendingTotp ? session.user : null;

	if (session && !session.pendingTotp) {
		if (isSignInPage(path) || isAuthenticatorPage(path)) redirect(303, "/");
		// Each part of the dashboard has a lowest role; pages and their form actions both stop here.
		if (!canOpen(session.user.role, path)) {
			const needed = ROLE_LABEL[roleFor(path)].toLowerCase();
			const message = `This part of the studio is for ${needed}s${needed === "admin" ? "" : " and admins"}. Ask a studio admin if you need it.`;
			if (path.startsWith("/api/")) return json({ message }, { status: 403 });
			error(403, message);
		}
	} else if (session?.pendingTotp) {
		if (!isAuthenticatorPage(path) && path !== "/logout") redirect(303, "/login/authenticator");
	} else if (!isSignInPage(path)) {
		if (path.startsWith("/api/")) return json({ message: "Sign in again to do that." }, { status: 401 });
		// After signing in, go back to the page that was asked for (not to a form post).
		const back = event.request.method === "GET" && path !== "/" && path !== "/logout";
		const query = new URLSearchParams();
		if (back) query.set("next", path + event.url.search);
		if (ended) query.set("reason", "expired");
		redirect(303, `/login${query.size ? `?${query}` : ""}`);
	}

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
	// Only signed-in studio staff see the dashboard, so the real message helps more than a generic one.
	return { message: error instanceof Error ? error.message : "Something went wrong." };
};
