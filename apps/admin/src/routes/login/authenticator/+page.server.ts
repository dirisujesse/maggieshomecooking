import { error, fail, redirect } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import { completeTotp, cookieMaxAge, SESSION_COOKIE } from "#lib/server/auth.ts";
import { clearSessionCookie, safeNext, setSessionCookie } from "#lib/server/signin.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.session?.pendingTotp) redirect(303, "/login");
	return { email: locals.session.email, next: safeNext(url.searchParams.get("next")) };
};

export const actions: Actions = {
	default: async ({ request, locals, cookies }) => {
		const session = locals.session;
		if (!session?.pendingTotp) error(401, "Start again with a new email code.");
		const form = await request.formData();
		const code = form.get("code");
		const next = safeNext(form.get("next"));
		const result = await completeTotp(env.DB, session, typeof code === "string" ? code : "");
		if (result === "ok") {
			// The cookie was only good for the authenticator step; now it lasts as long as the session.
			const token = cookies.get(SESSION_COOKIE);
			if (token) setSessionCookie(cookies, token, cookieMaxAge(session.createdAt));
			redirect(303, next);
		}
		if (result === "locked") {
			clearSessionCookie(cookies);
			redirect(303, "/login?reason=locked");
		}
		return fail(400, { error: "That code isn’t right. Use the code showing in your app now." });
	},
};
