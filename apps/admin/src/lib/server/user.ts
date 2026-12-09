import { error } from "@sveltejs/kit";
import type { AdminUser } from "./auth.ts";

/** The signed-in person. The hook sends everyone else to the sign-in page, so this only guards mistakes. */
export function currentUser(locals: App.Locals): AdminUser {
	if (!locals.user) error(401, "Sign in again to do that.");
	return locals.user;
}

/** Super users manage who can use the studio. */
export function superUser(locals: App.Locals): AdminUser {
	const user = currentUser(locals);
	if (!user.isSuper) error(403, "Only studio admins can do that.");
	return user;
}

/** "magdalene@maggieshomecooking.com" → "Magdalene". */
export function nameFromEmail(email: string): string {
	const local = email.split("@")[0] ?? email;
	return local
		.split(/[._-]+/)
		.filter(Boolean)
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join(" ");
}
