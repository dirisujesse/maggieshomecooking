// Sign-in for the studio: a six-digit code emailed to an address on the studio's domain, then,
// for people who have turned it on, a code from an authenticator app. Sessions live in D1; the
// browser's cookie holds a random token and only the token's hash is stored.

import { newSecret, timingSafeEqual, verifyCode } from "./totp.ts";

export const SESSION_COOKIE = "mh_session";
export const SESSION_DAYS = 30;
const PENDING_MINUTES = 10;
export const CODE_MINUTES = 10;
const MAX_CODE_ATTEMPTS = 5;
const MAX_CODES_PER_HOUR = 5;
const RESEND_SECONDS = 45;
const MAX_TOTP_ATTEMPTS = 5;

export interface AuthConfig {
	domain: string;
	superUsers: Set<string>;
}

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function authConfig(env: { ALLOWED_EMAIL_DOMAIN?: string; SUPER_USERS?: string }): AuthConfig {
	return {
		domain: normalizeEmail(env.ALLOWED_EMAIL_DOMAIN ?? "").replace(/^@/, ""),
		superUsers: new Set(
			(env.SUPER_USERS ?? "")
				.split(",")
				.map(normalizeEmail)
				.filter(Boolean),
		),
	};
}

/** Super users, and addresses on the studio's own domain, can sign in. With no domain set, only super users can. */
export function emailAllowed(email: string, config: AuthConfig): boolean {
	if (config.superUsers.has(email)) return true;
	if (!config.domain) return false;
	const at = email.lastIndexOf("@");
	return at > 0 && /^[^\s@]+@[^\s@]+$/.test(email) && email.slice(at + 1) === config.domain;
}

const iso = (ms: number) => new Date(ms).toISOString();

async function sha256(text: string): Promise<string> {
	const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
	return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const hashToken = (token: string) => sha256(`session:${token}`);
const hashCode = (email: string, code: string) => sha256(`code:${email}:${code}`);

function randomToken(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(32));
	return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** A uniformly random six-digit code. */
function randomCode(): string {
	const buf = new Uint32Array(1);
	const limit = Math.floor(0xffffffff / 1_000_000) * 1_000_000;
	do crypto.getRandomValues(buf);
	while (buf[0]! >= limit);
	return String(buf[0]! % 1_000_000).padStart(6, "0");
}

// ---------------------------------------------------------------------------------------------
// Users

export interface AdminUser {
	email: string;
	isSuper: boolean;
	totpEnabled: boolean;
	blocked: boolean;
	createdAt: string | null;
	lastSignInAt: string | null;
}

type UserRow = {
	email: string;
	totp_secret: string | null;
	totp_enabled_at: string | null;
	totp_last_step: number | null;
	blocked_at: string | null;
	created_at: string;
	last_sign_in_at: string | null;
};

const getUserRow = (db: D1Database, email: string) =>
	db.prepare("SELECT * FROM admin_users WHERE email = ?").bind(email).first<UserRow>();

const toUser = (row: UserRow, config: AuthConfig): AdminUser => ({
	email: row.email,
	isSuper: config.superUsers.has(row.email),
	totpEnabled: Boolean(row.totp_enabled_at),
	blocked: Boolean(row.blocked_at) && !config.superUsers.has(row.email),
	createdAt: row.created_at,
	lastSignInAt: row.last_sign_in_at,
});

/** Everyone who has signed in, plus super users who haven't yet. Super users first. */
export async function listUsers(db: D1Database, config: AuthConfig): Promise<AdminUser[]> {
	const { results } = await db.prepare("SELECT * FROM admin_users ORDER BY email").all<UserRow>();
	const users = results.map((row) => toUser(row, config));
	for (const email of config.superUsers) {
		if (!users.some((u) => u.email === email)) {
			users.push({ email, isSuper: true, totpEnabled: false, blocked: false, createdAt: null, lastSignInAt: null });
		}
	}
	return users.sort((a, b) => Number(b.isSuper) - Number(a.isSuper) || a.email.localeCompare(b.email));
}

/** Super users are named in the config, so they can't be blocked from here. */
export async function setBlocked(db: D1Database, config: AuthConfig, email: string, blocked: boolean): Promise<boolean> {
	if (config.superUsers.has(email)) return false;
	const result = await db
		.prepare("UPDATE admin_users SET blocked_at = ? WHERE email = ?")
		.bind(blocked ? iso(Date.now()) : null, email)
		.run();
	if (blocked) await signOutEverywhere(db, email);
	return result.meta.changes > 0;
}

// ---------------------------------------------------------------------------------------------
// Email codes

export type CodeRequest = { ok: true; code: string } | { ok: false; error: string; codeAlreadySent?: boolean };

export async function requestCode(db: D1Database, email: string): Promise<CodeRequest> {
	const user = await getUserRow(db, email);
	if (user?.blocked_at) return { ok: false, error: "This address can’t sign in to the studio any more. Ask a studio admin." };

	const now = Date.now();
	const recent = await db
		.prepare("SELECT created_at FROM admin_login_codes WHERE email = ? AND created_at > ? ORDER BY created_at DESC")
		.bind(email, iso(now - 60 * 60 * 1000))
		.all<{ created_at: string }>();
	if (recent.results.length >= MAX_CODES_PER_HOUR) {
		return { ok: false, error: "That’s a lot of codes for one hour. Use the last one we sent, or try again later." };
	}
	const last = recent.results[0];
	if (last && now - Date.parse(last.created_at) < RESEND_SECONDS * 1000) {
		return { ok: false, codeAlreadySent: true, error: "We sent a code a moment ago. Check your inbox, or ask again in a minute." };
	}

	const code = randomCode();
	await db.batch([
		// Only the newest code works.
		db.prepare("UPDATE admin_login_codes SET used_at = ? WHERE email = ? AND used_at IS NULL").bind(iso(now), email),
		db
			.prepare("INSERT INTO admin_login_codes (id, email, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)")
			.bind(crypto.randomUUID(), email, await hashCode(email, code), iso(now + CODE_MINUTES * 60 * 1000), iso(now)),
		// Old codes are no use to anyone.
		db.prepare("DELETE FROM admin_login_codes WHERE created_at < ?").bind(iso(now - 24 * 60 * 60 * 1000)),
	]);
	return { ok: true, code };
}

/** Forgets a code that could not be emailed, so it doesn't count against the hourly limit. */
export async function discardCode(db: D1Database, email: string): Promise<void> {
	await db
		.prepare(
			"DELETE FROM admin_login_codes WHERE id = (SELECT id FROM admin_login_codes WHERE email = ? ORDER BY created_at DESC LIMIT 1)",
		)
		.bind(email)
		.run();
}

export type CodeCheck = "ok" | "wrong" | "expired";

export async function checkCode(db: D1Database, email: string, code: string): Promise<CodeCheck> {
	const digits = code.replace(/\s/g, "");
	const row = await db
		.prepare(
			"SELECT id, code_hash, attempts FROM admin_login_codes WHERE email = ? AND used_at IS NULL AND expires_at > ? ORDER BY created_at DESC LIMIT 1",
		)
		.bind(email, iso(Date.now()))
		.first<{ id: string; code_hash: string; attempts: number }>();
	if (!row || row.attempts >= MAX_CODE_ATTEMPTS) return "expired";

	if (/^\d{6}$/.test(digits) && timingSafeEqual(await hashCode(email, digits), row.code_hash)) {
		await db.prepare("UPDATE admin_login_codes SET used_at = ? WHERE id = ?").bind(iso(Date.now()), row.id).run();
		return "ok";
	}
	const attempts = row.attempts + 1;
	await db
		.prepare("UPDATE admin_login_codes SET attempts = ?, used_at = CASE WHEN ? THEN ? ELSE used_at END WHERE id = ?")
		.bind(attempts, attempts >= MAX_CODE_ATTEMPTS ? 1 : 0, iso(Date.now()), row.id)
		.run();
	return attempts >= MAX_CODE_ATTEMPTS ? "expired" : "wrong";
}

// ---------------------------------------------------------------------------------------------
// Sessions

export interface Session {
	tokenHash: string;
	email: string;
	pendingTotp: boolean;
	/** True when the expiry moved forward, so the cookie should be sent again. */
	extended: boolean;
	user: AdminUser;
}

/**
 * Called once the emailed code is right. People with an authenticator app get a session that
 * only opens the authenticator step; everyone else is signed in.
 */
export async function startSession(
	db: D1Database,
	email: string,
	userAgent: string | null,
): Promise<{ token: string; pendingTotp: boolean; maxAge: number }> {
	await db.prepare("INSERT OR IGNORE INTO admin_users (email) VALUES (?)").bind(email).run();
	const user = await getUserRow(db, email);
	const pendingTotp = Boolean(user?.totp_enabled_at);
	const token = randomToken();
	const now = Date.now();
	const maxAge = pendingTotp ? PENDING_MINUTES * 60 : SESSION_DAYS * 24 * 60 * 60;
	const statements = [
		db
			.prepare(
				"INSERT INTO admin_sessions (token_hash, email, pending_totp, user_agent, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
			)
			.bind(await hashToken(token), email, pendingTotp ? 1 : 0, userAgent?.slice(0, 300) ?? null, iso(now), iso(now), iso(now + maxAge * 1000)),
		db.prepare("DELETE FROM admin_sessions WHERE expires_at < ?").bind(iso(now)),
	];
	if (!pendingTotp) statements.push(db.prepare("UPDATE admin_users SET last_sign_in_at = ? WHERE email = ?").bind(iso(now), email));
	await db.batch(statements);
	return { token, pendingTotp, maxAge };
}

export async function getSession(db: D1Database, config: AuthConfig, token: string): Promise<Session | null> {
	const tokenHash = await hashToken(token);
	const row = await db
		.prepare(
			`SELECT s.pending_totp, s.last_seen_at, s.expires_at, u.*
			 FROM admin_sessions s JOIN admin_users u ON u.email = s.email WHERE s.token_hash = ?`,
		)
		.bind(tokenHash)
		.first<UserRow & { pending_totp: number; last_seen_at: string; expires_at: string }>();
	if (!row) return null;
	const now = Date.now();
	const user = toUser(row, config);
	// An address that left the domain list, or was blocked, loses its sessions.
	if (Date.parse(row.expires_at) <= now || user.blocked || !emailAllowed(row.email, config)) {
		await db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").bind(tokenHash).run();
		return null;
	}
	const pendingTotp = row.pending_totp === 1;
	// Signed-in sessions last 30 days from the last visit, checked at most once an hour.
	let extended = false;
	if (!pendingTotp && now - Date.parse(row.last_seen_at) > 60 * 60 * 1000) {
		await db
			.prepare("UPDATE admin_sessions SET last_seen_at = ?, expires_at = ? WHERE token_hash = ?")
			.bind(iso(now), iso(now + SESSION_DAYS * 24 * 60 * 60 * 1000), tokenHash)
			.run();
		extended = true;
	}
	return { tokenHash, email: row.email, pendingTotp, extended, user };
}

export async function endSession(db: D1Database, tokenHash: string): Promise<void> {
	await db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").bind(tokenHash).run();
}

export async function signOutEverywhere(db: D1Database, email: string, keepTokenHash?: string): Promise<void> {
	await db
		.prepare("DELETE FROM admin_sessions WHERE email = ? AND token_hash != ?")
		.bind(email, keepTokenHash ?? "")
		.run();
}

export async function countSessions(db: D1Database, email: string): Promise<number> {
	const row = await db
		.prepare("SELECT COUNT(*) AS n FROM admin_sessions WHERE email = ? AND pending_totp = 0 AND expires_at > ?")
		.bind(email, iso(Date.now()))
		.first<{ n: number }>();
	return row?.n ?? 0;
}

// ---------------------------------------------------------------------------------------------
// Authenticator app

async function acceptTotp(db: D1Database, email: string, code: string, secretOverride?: string): Promise<number | null> {
	const user = await getUserRow(db, email);
	const secret = secretOverride ?? user?.totp_secret;
	if (!user || !secret) return null;
	const step = await verifyCode(secret, code, user.totp_last_step);
	if (step != null) await db.prepare("UPDATE admin_users SET totp_last_step = ? WHERE email = ?").bind(step, email).run();
	return step;
}

export type TotpCheck = "ok" | "wrong" | "locked";

/** The second sign-in step. Too many wrong codes end the half-made session. */
export async function completeTotp(db: D1Database, session: Session, code: string): Promise<TotpCheck> {
	if ((await acceptTotp(db, session.email, code)) != null) {
		const now = Date.now();
		await db.batch([
			db
				.prepare("UPDATE admin_sessions SET pending_totp = 0, attempts = 0, last_seen_at = ?, expires_at = ? WHERE token_hash = ?")
				.bind(iso(now), iso(now + SESSION_DAYS * 24 * 60 * 60 * 1000), session.tokenHash),
			db.prepare("UPDATE admin_users SET last_sign_in_at = ? WHERE email = ?").bind(iso(now), session.email),
		]);
		return "ok";
	}
	const row = await db
		.prepare("UPDATE admin_sessions SET attempts = attempts + 1 WHERE token_hash = ? RETURNING attempts")
		.bind(session.tokenHash)
		.first<{ attempts: number }>();
	if (!row || row.attempts >= MAX_TOTP_ATTEMPTS) {
		await endSession(db, session.tokenHash);
		return "locked";
	}
	return "wrong";
}

/** The secret being set up, made once and kept until it is confirmed or replaced. */
export async function pendingTotpSecret(db: D1Database, email: string): Promise<string | null> {
	const user = await getUserRow(db, email);
	if (!user || user.totp_enabled_at) return null;
	if (user.totp_secret) return user.totp_secret;
	const secret = newSecret();
	await db.prepare("UPDATE admin_users SET totp_secret = ? WHERE email = ?").bind(secret, email).run();
	return secret;
}

export async function newTotpSecret(db: D1Database, email: string): Promise<void> {
	await db
		.prepare("UPDATE admin_users SET totp_secret = ? WHERE email = ? AND totp_enabled_at IS NULL")
		.bind(newSecret(), email)
		.run();
}

export async function confirmTotp(db: D1Database, email: string, code: string): Promise<boolean> {
	const user = await getUserRow(db, email);
	if (!user?.totp_secret || user.totp_enabled_at) return false;
	const step = await verifyCode(user.totp_secret, code, null);
	if (step == null) return false;
	await db
		.prepare("UPDATE admin_users SET totp_enabled_at = ?, totp_last_step = ? WHERE email = ?")
		.bind(iso(Date.now()), step, email)
		.run();
	return true;
}

/** Turning it off needs a current code, so a borrowed laptop can't do it. */
export async function disableTotp(db: D1Database, email: string, code: string): Promise<boolean> {
	if ((await acceptTotp(db, email, code)) == null) return false;
	await resetTotp(db, email);
	return true;
}

/** For super users, when someone loses their phone. */
export async function resetTotp(db: D1Database, email: string): Promise<void> {
	await db
		.prepare("UPDATE admin_users SET totp_secret = NULL, totp_enabled_at = NULL, totp_last_step = NULL WHERE email = ?")
		.bind(email)
		.run();
}
