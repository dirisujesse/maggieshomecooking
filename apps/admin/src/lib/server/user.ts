import { error } from "@sveltejs/kit";
import { atLeast, roleWithArticle, type Role } from "../roles.ts";
import type { AdminUser } from "./auth.ts";

/** The signed-in person. The hook sends everyone else to the sign-in page, so this only guards mistakes. */
export function currentUser(locals: App.Locals): AdminUser {
	if (!locals.user) error(401, "Sign in again to do that.");
	return locals.user;
}

/** The signed-in person, if their role is at least `role`. */
export function requireRole(locals: App.Locals, role: Role): AdminUser {
	const user = currentUser(locals);
	if (!atLeast(user.role, role)) error(403, `You need to be ${roleWithArticle(role)} to do that.`);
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
