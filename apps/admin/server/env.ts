export interface Env {
  DB: D1Database;
  /** e.g. "maggies.cloudflareaccess.com" — the Access team domain protecting this project. */
  CF_ACCESS_TEAM_DOMAIN?: string;
  /** The Application Audience (AUD) tag of the Access application. */
  CF_ACCESS_AUD?: string;
  /** "development" skips the Access check, for `wrangler pages dev`. */
  ENVIRONMENT?: string;
  SITE_URL?: string;
  YOUTUBE_API_KEY?: string;
  YOUTUBE_CHANNEL_ID?: string;
}

export interface Variables {
  user: { email: string };
}

export type AppEnv = { Bindings: Env; Variables: Variables };
