// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
  output: "server",
  site: process.env.SITE_URL ?? "https://maggieshomecooking.com",
  // Sessions are not used; without this the adapter would require a SESSION KV namespace.
  session: false,
  adapter: cloudflare({
    imageService: "passthrough",
    // Share local D1 state with the admin app and the root db:* scripts.
    persistState: { path: "../../.wrangler/state" },
  }),
  prefetch: true,
  devToolbar: { enabled: false },
  // Keep brand SVGs as files instead of inlining them into every page.
  vite: { build: { assetsInlineLimit: 0 } },
});
