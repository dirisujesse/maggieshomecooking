import { fail, redirect } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import { dev } from "$app/env";
import { signInCode } from "@maggies/core/email";
import { authConfig, checkCode, CODE_MINUTES, discardCode, emailAllowed, normalizeEmail, requestCode, startSession } from "#lib/server/auth.ts";
import { send } from "#lib/server/mail.ts";
import { safeNext, setSessionCookie } from "#lib/server/signin.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url }) => {
	const config = authConfig(env);
	return {
		domain: config.domain,
		next: safeNext(url.searchParams.get("next")),
		notice:
			url.searchParams.get("reason") === "locked"
				? "Too many wrong authenticator codes. Start again with a new email code."
				: url.searchParams.get("reason") === "signed-out"
					? "You’re signed out."
					: null,
	};
};

const field = (form: FormData, name: string) => {
	const value = form.get(name);
	return typeof value === "string" ? value : "";
};

export const actions: Actions = {
	/** Emails a six-digit code. */
	send: async ({ request }) => {
		const form = await request.formData();
		const email = normalizeEmail(field(form, "email")).slice(0, 200);
		const next = safeNext(field(form, "next"));
		const config = authConfig(env);
		if (!emailAllowed(email, config)) {
			const error = config.domain
				? `Use your @${config.domain} email address.`
				: "Sign-in isn’t set up yet: the studio’s email domain is missing from its settings.";
			return fail(400, { step: "email", email, next, error });
		}

		const result = await requestCode(env.DB, email);
		if (!result.ok) {
			return fail(429, { step: result.codeAlreadySent ? "code" : "email", email, next, error: result.error });
		}
		if (dev) console.log(`[studio] sign-in code for ${email}: ${result.code}`);
		const sent = await send({ to: email, ...signInCode(result.code, CODE_MINUTES) });
		if (!sent.sent) {
			await discardCode(env.DB, email);
			return fail(503, { step: "email", email, next, error: `We couldn’t email the code (${sent.reason}). Try again in a minute.` });
		}
		return { step: "code", email, next, sent: true };
	},

	/** Checks the code and signs in, or moves on to the authenticator step. */
	verify: async ({ request, cookies }) => {
		const form = await request.formData();
		const email = normalizeEmail(field(form, "email")).slice(0, 200);
		const next = safeNext(field(form, "next"));
		const config = authConfig(env);
		if (!emailAllowed(email, config)) return fail(400, { step: "email", email, next, error: "Start again with your email address." });

		const check = await checkCode(env.DB, email, field(form, "code"));
		if (check === "wrong") return fail(400, { step: "code", email, next, error: "That code isn’t right. Use the newest email we sent." });
		if (check === "expired") {
			return fail(400, { step: "code", email, next, expired: true, error: "That code has expired or was tried too many times. Ask for a new one." });
		}

		const session = await startSession(env.DB, email, request.headers.get("user-agent"));
		setSessionCookie(cookies, session.token, session.maxAge);
		if (session.pendingTotp) redirect(303, `/login/authenticator${next === "/" ? "" : `?next=${encodeURIComponent(next)}`}`);
		redirect(303, next);
	},
};
