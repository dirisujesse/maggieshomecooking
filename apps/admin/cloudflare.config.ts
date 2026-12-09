import { bindings, defineConfig } from "cf/config";

// Must match `database_id` in apps/web/wrangler.jsonc: both apps share one database
// (locally, the id also names the shared database file in .wrangler/state).
// Replace with the id printed by `cf d1 create maggies`.
const DATABASE_ID = "00000000-0000-0000-0000-000000000000";

export default defineConfig((ctx) => {
  const dev = ctx.mode === "development";
  return {
    worker: {
      name: "maggies-admin",
      compatibilityDate: "2026-12-01",
      compatibilityFlags: ["nodejs_compat"],
      domains: [{ hostname: "admin.maggieshomecooking.com", production: true, previews: false }],
      observability: { enabled: true },
      env: {
        DB: bindings.d1({ name: "maggies", id: DATABASE_ID }),
        MEDIA: bindings.r2({ name: "maggies-media" }),
        EMAIL: bindings.sendEmail(),
        SITE_URL: bindings.text(dev ? "http://localhost:4321" : "https://maggieshomecooking.com"),
        ADMIN_URL: bindings.text(dev ? "http://localhost:5174" : "https://admin.maggieshomecooking.com"),
        // The address emails come from. Its domain must be set up for Cloudflare Email sending.
        EMAIL_FROM: bindings.text("Maggie’s Home Cooking <hello@maggieshomecooking.com>"),
        // Cloudflare Access protects the dashboard. Fill these in from the Access application.
        CF_ACCESS_TEAM_DOMAIN: bindings.text(""),
        CF_ACCESS_AUD: bindings.text(""),
        YOUTUBE_API_KEY: bindings.secret(),
        YOUTUBE_CHANNEL_ID: bindings.secret(),
      },
    },
  };
});
