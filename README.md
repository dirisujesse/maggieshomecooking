# Maggie’s Home Cooking

The website and the studio dashboard for Maggie’s Home Cooking, both on Cloudflare.

| App | What it is | Runs on |
| --- | --- | --- |
| `apps/web` | The public site: home, recipes, blog posts with video and recipe cards, shop, partner page | Astro, as a **Cloudflare Worker** with static assets |
| `apps/admin` | The studio: posts editor, YouTube sync queue, sponsorship pipeline, shop products, settings | React + Vite, on **Cloudflare Pages** with a Pages Functions API (Hono) |
| `packages/core` | Types, formatting, D1 queries, YouTube sync, HTML sanitising, migrations and seed data | Shared by both apps |
| `packages/brand` | Design tokens (`tokens.css`) and logo files | Shared by both apps |

Both apps share one **D1 database** (`maggies`, bound as `DB`). The website reads it and writes only form sign-ups (newsletter, waitlist, partnership enquiries). The dashboard reads and writes everything else.

## Local development

You need Node 22 and pnpm 10.

```bash
pnpm install
```

```bash
pnpm db:reset:local
```

That creates the local database in `.wrangler/state`, runs the migrations and loads the seed data. Both apps use this same local database. Stop the dev servers before running it again, because it replaces the database file.

```bash
pnpm dev:web
```

The website runs at http://localhost:4321.

```bash
pnpm dev:admin
```

The dashboard runs at http://localhost:5174, with its API on port 8788. Locally the Cloudflare Access check is skipped (`ENVIRONMENT=development`). To try YouTube sync, copy `apps/admin/.dev.vars.example` to `apps/admin/.dev.vars` and fill it in.

Checks:

```bash
pnpm --filter @maggies/core --filter @maggies/admin typecheck
```

```bash
pnpm build
```

## Deploying to Cloudflare

### 1. Create the database

```bash
npx wrangler d1 create maggies
```

Put the printed `database_id` into **both** `apps/web/wrangler.jsonc` and `apps/admin/wrangler.jsonc` (they hold a placeholder of zeros). Then apply the migrations, and load the seed data if you want the sample posts:

```bash
pnpm db:migrate:remote
```

```bash
npx wrangler d1 execute maggies --remote --config apps/admin/wrangler.jsonc --file packages/core/seed/seed.sql
```

### 2. The website (Worker)

```bash
pnpm --filter @maggies/web run deploy
```

This builds the site and runs `wrangler deploy`. Add your domain as a custom domain on the `maggies-web` Worker in the Cloudflare dashboard. With Workers Builds (Git integration), use root directory `apps/web`, build command `pnpm build` and deploy command `npx wrangler deploy`.

### 3. The dashboard (Pages)

```bash
pnpm --filter @maggies/admin run deploy
```

This builds the app and runs `wrangler pages deploy dist` to the `maggies-admin` Pages project (it is created on the first deploy). With Git integration, use root directory `apps/admin`, build command `pnpm build` and output directory `dist`.

In `apps/admin/wrangler.jsonc`, set `SITE_URL` to the website’s address; the dashboard uses it for “View on site” links and to show seeded pictures.

### 4. Lock the dashboard with Cloudflare Access

The dashboard has no login of its own. It relies on Cloudflare Access (Zero Trust):

1. In Zero Trust → Access → Applications, add a **self-hosted** application for the dashboard’s hostname. Include the `*.maggies-admin.pages.dev` preview hostnames too, or turn previews off.
2. Add a policy that allows only Maggie’s (and any helper’s) email addresses.
3. Copy the application’s **Audience (AUD) tag** and your team domain (for example `maggies.cloudflareaccess.com`) into `CF_ACCESS_AUD` and `CF_ACCESS_TEAM_DOMAIN` in `apps/admin/wrangler.jsonc`, then deploy again.

Every API request checks the Access token’s signature, issuer and audience. If either value is missing, the API answers 503 rather than running unprotected. Never set `ENVIRONMENT` to `development` in production: that switches the check off.

### 5. Connect YouTube

Create a YouTube Data API v3 key in Google Cloud, find the channel ID (starts with `UC`), and add both as secrets on the Pages project:

```bash
npx wrangler pages secret put YOUTUBE_API_KEY --project-name maggies-admin
```

```bash
npx wrangler pages secret put YOUTUBE_CHANNEL_ID --project-name maggies-admin
```

Then press **Sync YouTube** in the dashboard. New long videos become draft posts with their chapters; new Shorts are suggested for the post they most likely belong to.

## What’s set up, and what isn’t yet

- **Prices, rates and support tiers** start empty. The site shows honest fallbacks (“Price to come”, “Rates on request”, “Coming soon”) until they are filled in under Settings and Shop & orders. A product can’t be added to the basket until it has a price.
- **Checkout and payments** aren’t connected. The basket works, but checkout says it opens soon. Orders will appear in the dashboard once a payment provider is wired up.
- **Email** isn’t sent. Newsletter sign-ups, waitlist sign-ups and partnership enquiries are stored, and enquiries appear in the Sponsorships pipeline; replies are sent from your own email.
- **Media uploads** aren’t switched on. Pictures are added by web address; an R2 bucket would be the next step for uploads.
- **YouTube sync** runs when you press the button; there is no scheduled sync yet.
- `astro check` currently fails to start because of a missing optional dependency in the tooling (`@tybys/wasm-util`), not because of a type error. `astro build` works.
