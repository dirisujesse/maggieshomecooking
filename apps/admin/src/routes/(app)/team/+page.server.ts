import { fail } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import { authConfig, listUsers, normalizeEmail, resetTotp, setBlocked, signOutEverywhere } from "#lib/server/auth.ts";
import { superUser } from "#lib/server/user.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
	const me = superUser(locals);
	const config = authConfig(env);
	return { me: me.email, domain: config.domain, users: await listUsers(env.DB, config) };
};

/** The person an action is for. Nobody manages themselves here; that's on their own security page. */
async function target(request: Request, locals: App.Locals) {
	const me = superUser(locals);
	const value = (await request.formData()).get("email");
	const email = typeof value === "string" ? normalizeEmail(value) : "";
	const users = await listUsers(env.DB, authConfig(env));
	const user = users.find((u) => u.email === email);
	if (!user) return { error: fail(404, { error: "That person hasn’t signed in to the studio." }) };
	if (user.email === me.email) return { error: fail(400, { error: "Manage your own sign-in on the Sign-in & security page." }) };
	return { user };
}

export const actions: Actions = {
	block: async ({ request, locals }) => {
		const { user, error } = await target(request, locals);
		if (error) return error;
		if (user.isSuper) return fail(400, { error: "Studio admins are set in the dashboard’s settings and can’t be blocked here." });
		await setBlocked(env.DB, authConfig(env), user.email, true);
		return { message: `${user.email} can’t sign in any more, and has been signed out.` };
	},
	unblock: async ({ request, locals }) => {
		const { user, error } = await target(request, locals);
		if (error) return error;
		await setBlocked(env.DB, authConfig(env), user.email, false);
		return { message: `${user.email} can sign in again.` };
	},
	resetTotp: async ({ request, locals }) => {
		const { user, error } = await target(request, locals);
		if (error) return error;
		await resetTotp(env.DB, user.email);
		await signOutEverywhere(env.DB, user.email);
		return { message: `Authenticator app reset for ${user.email}. They can sign in with an emailed code and set it up again.` };
	},
	signOut: async ({ request, locals }) => {
		const { user, error } = await target(request, locals);
		if (error) return error;
		await signOutEverywhere(env.DB, user.email);
		return { message: `${user.email} has been signed out everywhere.` };
	},
};
