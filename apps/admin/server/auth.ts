import { createRemoteJWKSet, jwtVerify } from "jose";
import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "./env";

const jwksByTeam = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

/**
 * Cloudflare Access sits in front of the whole dashboard. Requests that reach the API carry a
 * signed token from Access; it is checked here too, so the API stays closed if Access is ever
 * misconfigured. Outside local development the API refuses to run without Access settings.
 */
export const requireAccess: MiddlewareHandler<AppEnv> = async (c, next) => {
  const env = c.env;
  if (env.ENVIRONMENT === "development") {
    c.set("user", { email: "dev@localhost" });
    return next();
  }
  const team = env.CF_ACCESS_TEAM_DOMAIN?.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const aud = env.CF_ACCESS_AUD;
  if (!team || !aud) {
    return c.json({ error: "Cloudflare Access is not configured for this dashboard." }, 503);
  }
  const token = c.req.header("cf-access-jwt-assertion") ?? readCookie(c.req.header("cookie") ?? null, "CF_Authorization");
  if (!token) return c.json({ error: "Not signed in." }, 401);

  let jwks = jwksByTeam.get(team);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`https://${team}/cdn-cgi/access/certs`));
    jwksByTeam.set(team, jwks);
  }
  try {
    const { payload } = await jwtVerify(token, jwks, { issuer: `https://${team}`, audience: aud });
    c.set("user", { email: typeof payload.email === "string" ? payload.email : "unknown" });
  } catch {
    return c.json({ error: "Your sign-in has expired. Reload the page to sign in again." }, 401);
  }
  return next();
};
