import { redirect } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import { endSession } from "#lib/server/auth.ts";
import { clearSessionCookie } from "#lib/server/signin.ts";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async ({ locals, cookies }) => {
	if (locals.session) await endSession(env.DB, locals.session.tokenHash);
	clearSessionCookie(cookies);
	redirect(303, "/login?reason=signed-out");
};
