# Maggie’s Home Cooking

The website and the studio dashboard for Maggie’s Home Cooking, both on Cloudflare.

| App | What it is | Runs on |
| --- | --- | --- |
| `apps/web` | The public site at **maggieshomecooking.com**: home, recipes, blog posts with video and recipe cards, shop, partner page | Astro, as a **Cloudflare Worker** with static assets |
| `apps/admin` | The studio at **admin.maggieshomecooking.com**: posts editor, YouTube sync queue, sponsorship pipeline, shop products, newsletter, media library, settings | SvelteKit, as a **Cloudflare Worker** |
| `packages/core` | Types, formatting, D1 queries, YouTube sync, email templates, HTML sanitising, migrations and seed data | Shared by both apps |
| `packages/brand` | Design tokens (`tokens.css`) and logo files | Shared by both apps |

Both apps share one **D1 database** (`maggies`, bound as `DB`) and one **R2 bucket** (`maggies-media`, bound as `MEDIA`). The website reads the database and writes only form sign-ups (newsletter, waitlist, partnership enquiries); it also serves uploaded pictures at `/media/u/…`. The dashboard reads and writes everything else, and uploads pictures to the bucket. Both send email through **Cloudflare Email** (bound as `EMAIL`).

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

The dashboard runs at http://localhost:5174. Under `vite dev` the Cloudflare Access check is skipped and you are signed in as `dev@localhost`; a production build always checks. Both apps use the same local database and bucket, so a picture uploaded in the dashboard shows on the local website.

To try YouTube sync, copy `apps/admin/.dev.vars.example` to `apps/admin/.dev.vars` (and `apps/web/.dev.vars.example` to `apps/web/.dev.vars`) and fill them in. Emails are not delivered locally: they are written to files, and the dev server’s log says where.

Checks:

```bash
pnpm --filter @maggies/core --filter @maggies/admin typecheck
```

```bash
pnpm build
```

## Deploying to Cloudflare

### 1. Create the database and the bucket

```bash
npx wrangler d1 create maggies
```

Put the printed `database_id` into **both** `apps/web/wrangler.jsonc` and `DATABASE_ID` in `apps/admin/cloudflare.config.ts` (they hold a placeholder of zeros). Then apply the migrations, and load the seed data if you want the sample posts:

```bash
pnpm db:migrate:remote
```

```bash
npx wrangler d1 execute maggies --remote --config apps/web/wrangler.jsonc --file packages/core/seed/seed.sql
```

Create the bucket for uploaded pictures:

```bash
npx wrangler r2 bucket create maggies-media
```

### 2. Set up sending email

In the Cloudflare dashboard, open **Email Sending** for the account and add `maggieshomecooking.com` as a sending domain, then add the DNS records it asks for (Cloudflare can add them when the domain’s DNS is on Cloudflare). Both apps send from `EMAIL_FROM` (`hello@maggieshomecooking.com`); change it in `apps/web/wrangler.jsonc` and `apps/admin/cloudflare.config.ts` if you want a different address.

Who receives what is set in the dashboard under **Settings**:

- New enquiries and new-video alerts go to the contact email.
- Replies to sponsorship emails come back to the partnerships email (or the contact email if it is empty).
- People who join the newsletter get a welcome email. People on a product’s waitlist are emailed once, when it goes on sale.

### 3. The website (Worker on maggieshomecooking.com)

```bash
pnpm --filter @maggies/web run deploy
```

This builds the site and runs `wrangler deploy`. The Worker claims `maggieshomecooking.com` as a custom domain, so the domain’s DNS must be on Cloudflare. With Workers Builds (Git integration), use root directory `apps/web`, build command `pnpm build` and deploy command `npx wrangler deploy`.

Every three hours the website Worker checks YouTube for new uploads (`triggers.crons` in `apps/web/wrangler.jsonc`). New long videos become draft posts; Maggie gets an email listing them.

### 4. The dashboard (Worker on admin.maggieshomecooking.com)

```bash
pnpm --filter @maggies/admin run deploy
```

This builds the app and runs `cf deploy` (sign in first: `npx cf auth --help` lists the options). Its settings live in `apps/admin/cloudflare.config.ts`: the `maggies-admin` Worker claims `admin.maggieshomecooking.com` as a custom domain. The dashboard is its own Worker rather than a Pages project, because the SvelteKit Cloudflare adapter now builds Workers only.

### 5. Lock the dashboard with Cloudflare Access

The dashboard has no login of its own. It relies on Cloudflare Access (Zero Trust):

1. In Zero Trust → Access → Applications, add a **self-hosted** application for `admin.maggieshomecooking.com`.
2. Add a policy that allows only Maggie’s (and any helper’s) email addresses.
3. Copy the application’s **Audience (AUD) tag** and your team domain (for example `maggies.cloudflareaccess.com`) into `CF_ACCESS_AUD` and `CF_ACCESS_TEAM_DOMAIN` in `apps/admin/cloudflare.config.ts`, then deploy again.

Every request checks the Access token’s signature, issuer and audience. If either value is missing, the dashboard answers 503 rather than running unprotected.

### 6. Connect YouTube

Create a YouTube Data API v3 key in Google Cloud and find the channel ID (it starts with `UC`). Add both as secrets on **both** Workers: the dashboard uses them for the Sync button, the website for the scheduled check.

```bash
npx wrangler secret put YOUTUBE_API_KEY --name maggies-admin
```

```bash
npx wrangler secret put YOUTUBE_CHANNEL_ID --name maggies-admin
```

```bash
npx wrangler secret put YOUTUBE_API_KEY --config apps/web/wrangler.jsonc
```

```bash
npx wrangler secret put YOUTUBE_CHANNEL_ID --config apps/web/wrangler.jsonc
```

New long videos become draft posts with their chapters; new Shorts are suggested for the post they most likely belong to.

## What’s set up, and what isn’t yet

- **Prices, rates and support tiers** start empty. The site shows honest fallbacks (“Price to come”, “Rates on request”, “Coming soon”) until they are filled in under Settings and Shop & orders. A product can’t be added to the basket until it has a price.
- **Checkout and payments** aren’t connected. The basket works, but checkout says it opens soon. Orders will appear in the dashboard once a payment provider is wired up.
- **Email** is sent through Cloudflare Email once the sending domain is set up (step 2). Newsletter issues are written and sent from the dashboard, 25 at a time; a stopped send can be resumed. Every newsletter has a one-click unsubscribe link.
- **Pictures** are uploaded to R2 from the Media page, the post editor, and the product dialog. JPEG, PNG, WebP, GIF and AVIF up to 10 MB; SVG is refused because it can carry scripts.
- `astro check` currently fails to start because of a missing optional dependency in the tooling (`@tybys/wasm-util`), not because of a type error. `astro build` works.
