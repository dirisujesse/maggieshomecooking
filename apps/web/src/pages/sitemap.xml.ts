import type { APIRoute } from "astro";
import { LIVE_POST_SQL, listCollections, listProducts } from "@maggies/core/db";
import { db } from "../lib/db";
import { NOTES_COLLECTION } from "../lib/site";

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Every public page, so search engines find new recipes without waiting to crawl links. */
export const GET: APIRoute = async ({ site, url }) => {
  const origin = site ?? url;
  const DB = db();
  const [{ results: posts }, collections, products] = await Promise.all([
    DB.prepare(`SELECT p.slug, p.updated_at FROM posts p WHERE ${LIVE_POST_SQL} ORDER BY p.publish_at DESC`).all<{
      slug: string;
      updated_at: string | null;
    }>(),
    listCollections(DB),
    listProducts(DB),
  ]);

  const entries: { path: string; lastmod?: string | null }[] = [
    { path: "/" },
    { path: "/recipes" },
    { path: "/recipes?format=shorts" },
    { path: "/blog" },
    { path: "/shop" },
    { path: "/partner" },
    { path: "/privacy" },
    ...collections.filter((c) => c.slug !== NOTES_COLLECTION).map((c) => ({ path: `/recipes?collection=${c.slug}` })),
    ...posts.map((p) => ({ path: `/blog/${p.slug}`, lastmod: p.updated_at })),
    ...products.map((p) => ({ path: `/shop/${p.slug}` })),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(({ path, lastmod }) => {
    const loc = `<loc>${escape(new URL(path, origin).toString())}</loc>`;
    const mod = lastmod ? `<lastmod>${escape(lastmod.slice(0, 10))}</lastmod>` : "";
    return `  <url>${loc}${mod}</url>`;
  })
  .join("\n")}
</urlset>
`;
  return new Response(body, {
    headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
};
