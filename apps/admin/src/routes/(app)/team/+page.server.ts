import { fail } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import { teamInvite } from "@maggies/core/email";
import {
	authConfig,
	cancelInvite,
	inviteUser,
	listUsers,
	normalizeEmail,
	resetTotp,
	setBlocked,
	setRole,
	signOutEverywhere,
} from "#lib/server/auth.ts";
import { send } from "#lib/server/mail.ts";
import { nameFromEmail, requireRole } from "#lib/server/user.ts";
import { isRole, ROLE_HELP, ROLE_LABEL, roleWithArticle, type Role } from "#lib/roles.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
	const me = requireRole(locals, "admin");
	const config = authConfig(env);
	return { me: me.email, users: await listUsers(env.DB, config) };
};

const field = (form: FormData, name: string) => {
	const value = form.get(name);
	return typeof value === "string" ? value : "";
};

/** The person an action is for. Nobody manages themselves here; that's on their own security page. */
async function target(form: FormData, locals: App.Locals) {
	const me = requireRole(locals, "admin");
	const email = normalizeEmail(field(form, "email"));
	const users = await listUsers(env.DB, authConfig(env));
	const user = users.find((u) => u.email === email);
	if (!user) return { error: fail(404, { error: "That person isn’t on the team." }) };
	if (user.email === me.email) return { error: fail(400, { error: "Manage your own sign-in on the Sign-in & security page." }) };
	return { me, user };
}

/** Emails an invitation; the sign-in link goes to this dashboard. */
async function sendInvite(origin: string, inviter: string, email: string, role: Role) {
	return send({
		to: email,
		...teamInvite({ inviter: nameFromEmail(inviter), roleLabel: ROLE_LABEL[role], roleHelp: ROLE_HELP[role], studioUrl: origin, email }),
	});
}

export const actions: Actions = {
	invite: async ({ request, locals, url }) => {
		const me = requireRole(locals, "admin");
		const form = await request.formData();
		const email = normalizeEmail(field(form, "email")).slice(0, 200);
		const role = field(form, "role");
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, { error: "Enter the email address to invite.", email, role });
		if (!isRole(role)) return fail(400, { error: "Choose what they can use.", email, role });
		if (email === me.email) return fail(400, { error: "You’re already on the team.", email, role });
		const result = await inviteUser(env.DB, authConfig(env), { email, role, invitedBy: me.email });
		if (!result.ok) return fail(400, { error: result.error, email, role });
		const sent = await sendInvite(url.origin, me.email, email, role);
		const what = `${email} can sign in as ${roleWithArticle(role)}`;
		return sent.sent
			? { message: `Invitation sent. ${what}.` }
			: { message: `${what}, but the invitation email didn’t send (${sent.reason}). Tell them to sign in at ${url.origin}.` };
	},
	resend: async ({ request, locals, url }) => {
		const { me, user, error } = await target(await request.formData(), locals);
		if (error) return error;
		await inviteUser(env.DB, authConfig(env), { email: user.email, role: user.role, invitedBy: me.email });
		const sent = await sendInvite(url.origin, me.email, user.email, user.role);
		if (!sent.sent) return fail(503, { error: `The invitation didn’t send (${sent.reason}). Try again in a minute.` });
		return { message: `Invitation sent to ${user.email} again.` };
	},
	cancel: async ({ request, locals }) => {
		const { user, error } = await target(await request.formData(), locals);
		if (error) return error;
		if (!(await cancelInvite(env.DB, user.email))) return fail(400, { error: `${user.email} has already signed in. Block them instead.` });
		return { message: `Invitation for ${user.email} cancelled.` };
	},
	role: async ({ request, locals }) => {
		const form = await request.formData();
		const { user, error } = await target(form, locals);
		if (error) return error;
		const role = field(form, "role");
		if (!isRole(role)) return fail(400, { error: "Choose a role." });
		if (user.isSuper) return fail(400, { error: "Studio admins are set in the dashboard’s settings and are always admins." });
		await setRole(env.DB, authConfig(env), user.email, role);
		return { message: `${user.email} is now ${roleWithArticle(role)}.` };
	},
	block: async ({ request, locals }) => {
		const { user, error } = await target(await request.formData(), locals);
		if (error) return error;
		if (user.isSuper) return fail(400, { error: "Studio admins are set in the dashboard’s settings and can’t be blocked here." });
		await setBlocked(env.DB, authConfig(env), user.email, true);
		return { message: `${user.email} can’t sign in any more, and has been signed out.` };
	},
	unblock: async ({ request, locals }) => {
		const { user, error } = await target(await request.formData(), locals);
		if (error) return error;
		await setBlocked(env.DB, authConfig(env), user.email, false);
		return { message: `${user.email} can sign in again.` };
	},
	resetTotp: async ({ request, locals }) => {
		const { user, error } = await target(await request.formData(), locals);
		if (error) return error;
		await resetTotp(env.DB, user.email);
		await signOutEverywhere(env.DB, user.email);
		return { message: `Authenticator app reset for ${user.email}. They can sign in with an emailed code and set it up again.` };
	},
	signOut: async ({ request, locals }) => {
		const { user, error } = await target(await request.formData(), locals);
		if (error) return error;
		await signOutEverywhere(env.DB, user.email);
		return { message: `${user.email} has been signed out everywhere.` };
	},
};
