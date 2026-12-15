import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

/** Pictures uploaded in the admin, stored in R2 under u/… and served from the site's own domain. */
export const GET: APIRoute = async ({ params, request }) => {
  const key = `u/${params.key ?? ""}`;
  if (key.includes("..")) return new Response("Not found", { status: 404 });
  const object = await env.MEDIA.get(key, { onlyIf: request.headers, range: request.headers });
  if (!object) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  // Keys are unique per upload, so a file never changes once stored.
  headers.set("cache-control", "public, max-age=31536000, immutable");
  headers.set("x-content-type-options", "nosniff");
  if (!("body" in object) || !object.body) return new Response(null, { status: 304, headers });
  return new Response(object.body, { status: object.range ? 206 : 200, headers });
};

export const HEAD = GET;
