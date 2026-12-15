import { dev } from "$app/env";
import type { Cookies } from "@sveltejs/kit";
import { SESSION_COOKIE } from "./auth.ts";

/** Where to go after signing in: only paths on this site, never another site. */
export function safeNext(value: unknown): string {
	const next = typeof value === "string" ? value : "";
	return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") && !next.startsWith("/login") ? next : "/";
}

export function setSessionCookie(cookies: Cookies, token: string, maxAge: number): void {
	cookies.set(SESSION_COOKIE, token, { path: "/", httpOnly: true, secure: !dev, sameSite: "lax", maxAge });
}

export function clearSessionCookie(cookies: Cookies): void {
	cookies.delete(SESSION_COOKIE, { path: "/", httpOnly: true, secure: !dev, sameSite: "lax" });
}
