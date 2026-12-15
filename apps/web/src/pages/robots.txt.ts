import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site, url }) =>
  new Response(
    `User-agent: *
Disallow: /api/
Disallow: /shop/basket
Disallow: /newsletter/

Sitemap: ${new URL("/sitemap.xml", site ?? url)}
`,
    { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=86400" } },
  );
