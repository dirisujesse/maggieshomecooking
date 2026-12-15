import { fail } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import { renderSVG } from "uqr";
import {
	confirmTotp,
	countSessions,
	disableTotp,
	IDLE_HOURS,
	newTotpSecret,
	pendingTotpSecret,
	SESSION_MAX_DAYS,
	signOutEverywhere,
} from "#lib/server/auth.ts";
import { otpauthUrl } from "#lib/server/totp.ts";
import { currentUser } from "#lib/server/user.ts";
import type { Actions, PageServerLoad } from "./$types";

const lagosTime = new Intl.DateTimeFormat("en-GB", {
	timeZone: "Africa/Lagos",
	weekday: "short",
	day: "numeric",
	month: "short",
	hour: "numeric",
	minute: "2-digit",
});

export const load: PageServerLoad = async ({ locals }) => {
	const user = currentUser(locals);
	const secret = user.totpEnabled ? null : await pendingTotpSecret(env.DB, user.email);
	return {
		email: user.email,
		isSuper: user.isSuper,
		totpEnabled: user.totpEnabled,
		setup: secret
			? {
					qrSvg: renderSVG(otpauthUrl(secret, user.email), { border: 1 }),
					// Grouped in fours, for typing into an app by hand.
					secret: secret.match(/.{1,4}/g)!.join(" "),
				}
			: null,
		otherSessions: Math.max(0, (await countSessions(env.DB, user.email)) - 1),
		idleHours: IDLE_HOURS,
		maxDays: SESSION_MAX_DAYS,
		sessionEnds: locals.session ? lagosTime.format(locals.session.createdAt + SESSION_MAX_DAYS * 24 * 60 * 60 * 1000) : null,
	};
};

const code = async (request: Request) => {
	const value = (await request.formData()).get("code");
	return typeof value === "string" ? value : "";
};

export const actions: Actions = {
	enable: async ({ request, locals }) => {
		const user = currentUser(locals);
		if (!(await confirmTotp(env.DB, user.email, await code(request)))) {
			return fail(400, { error: "That code didn’t match. Check the app is set up with the code above, then try the newest code." });
		}
		return { message: "Authenticator app turned on. You’ll be asked for a code from it each time you sign in." };
	},
	restart: async ({ locals }) => {
		await newTotpSecret(env.DB, currentUser(locals).email);
		return { message: "Here’s a new QR code. The old one won’t work any more." };
	},
	disable: async ({ request, locals }) => {
		const user = currentUser(locals);
		if (!(await disableTotp(env.DB, user.email, await code(request)))) {
			return fail(400, { error: "That code didn’t match. Use the code showing in your app now." });
		}
		return { message: "Authenticator app turned off. Signing in now needs only the emailed code." };
	},
	signOutOthers: async ({ locals }) => {
		const user = currentUser(locals);
		await signOutEverywhere(env.DB, user.email, locals.session?.tokenHash);
		return { message: "Signed out everywhere else." };
	},
};
