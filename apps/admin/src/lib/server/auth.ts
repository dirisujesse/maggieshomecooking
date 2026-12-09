import { createRemoteJWKSet, jwtVerify } from "jose";
import { dev } from "$app/env";

const jwksByTeam = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function readCookie(header: string | null, name: string): string | null {
	if (!header) return null;
	for (const part of header.split(";")) {
		const [key, ...rest] = part.trim().split("=");
		if (key === name) return rest.join("=");
	}
	return null;
}

export type AccessResult = { ok: true; email: string } | { ok: false; status: number; message: string };

/**
 * Cloudflare Access sits in front of the whole dashboard. Every request still carries Access's
 * signed token, and it is checked here too, so the dashboard stays closed if Access is ever
 * misconfigured. Outside `vite dev` it refuses to run without Access settings: the bypass below is
 * decided when the code is built, so no setting can switch it on in production.
 */
export async function checkAccess(request: Request, env: Env): Promise<AccessResult> {
	if (dev) return { ok: true, email: "dev@localhost" };
	const team = env.CF_ACCESS_TEAM_DOMAIN?.replace(/^https?:\/\//, "").replace(/\/$/, "");
	const aud = env.CF_ACCESS_AUD;
	if (!team || !aud) return { ok: false, status: 503, message: "Cloudflare Access is not configured for this dashboard." };

	const token = request.headers.get("cf-access-jwt-assertion") ?? readCookie(request.headers.get("cookie"), "CF_Authorization");
	if (!token) return { ok: false, status: 401, message: "Not signed in." };

	let jwks = jwksByTeam.get(team);
	if (!jwks) {
		jwks = createRemoteJWKSet(new URL(`https://${team}/cdn-cgi/access/certs`));
		jwksByTeam.set(team, jwks);
	}
	try {
		const { payload } = await jwtVerify(token, jwks, { issuer: `https://${team}`, audience: aud });
		return { ok: true, email: typeof payload.email === "string" ? payload.email : "unknown" };
	} catch {
		return { ok: false, status: 401, message: "Your sign-in has expired. Reload the page to sign in again." };
	}
}
