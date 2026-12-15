import { bindings, defineConfig } from "cf/config";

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
        // Found by name: the first deploy of either app creates the database, the other connects to it.
        DB: bindings.d1({ name: "maggies" }),
        MEDIA: bindings.r2({ name: "maggies-media" }),
        EMAIL: bindings.sendEmail(),
        SITE_URL: bindings.text(dev ? "http://localhost:4321" : "https://maggieshomecooking.com"),
        ADMIN_URL: bindings.text(dev ? "http://localhost:5174" : "https://admin.maggieshomecooking.com"),
        // The address emails come from. Its domain must be set up for Cloudflare Email sending.
        EMAIL_FROM: bindings.text("Maggie’s Home Cooking <hello@maggieshomecooking.com>"),
        // Studio admins, who can invite people, block them and reset their authenticator app.
        // Sign-in is by invitation: only these addresses and the people they invite can sign in.
        // Comma-separated.
        SUPER_USERS: bindings.text("magdalene@maggieshomecooking.com,jesse@maggieshomecooking.com"),
        // The YouTube channel whose videos become posts. Public, so not a secret.
        YOUTUBE_CHANNEL_ID: bindings.text("UCQk085C6AqIxqtP9sUAGqfQ"),
        // YOUTUBE_API_KEY is an optional secret, added in the Worker's settings. It is not declared
        // here because a declared secret must exist before the Worker's first deploy; without it
        // the dashboard says YouTube isn't connected.
      },
    },
  };
});
