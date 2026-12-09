import { env } from "cloudflare:workers";
import { getSettings } from "@maggies/core/db";
import type { Settings } from "@maggies/core";

export const db = (): D1Database => env.DB;

const DEFAULT_SETTINGS: Settings = {
  channel_url: "https://www.youtube.com/@maggiesHomeCooking",
  substack_url: "https://substack.com/@magdalenedirisu",
  facebook_url: "",
  channel_video_count: "",
};

/** Site settings with sensible defaults for keys that have not been set yet. */
export async function siteSettings(): Promise<Settings> {
  const stored = await getSettings(db());
  const merged: Settings = { ...DEFAULT_SETTINGS };
  for (const [key, value] of Object.entries(stored)) if (value) merged[key] = value;
  return merged;
}

/** Same-origin JSON response helper for the API routes. */
export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

/** Reads a form or JSON body into a plain object of strings. */
export async function readBody(request: Request): Promise<Record<string, string>> {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    const data = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, typeof v === "string" ? v : String(v ?? "")]));
  }
  const form = await request.formData();
  const out: Record<string, string> = {};
  form.forEach((value, key) => {
    if (typeof value === "string") out[key] = value;
  });
  return out;
}

/** Rejects cross-site form posts: browsers always send Origin on POST. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

/** Trims a form value and caps its length; empty becomes null. */
export function clean(value: string | undefined, max = 200): string | null {
  const text = (value ?? "").trim().slice(0, max);
  return text || null;
}
