# Maggie’s Home Cooking

The website and the studio dashboard for Maggie’s Home Cooking, both on Cloudflare.

| App | What it is | Runs on |
| --- | --- | --- |
| `apps/web` | The public site at **maggieshomecooking.com**: home, recipes, blog posts with video and recipe cards, shop, partner page | Astro, as a **Cloudflare Worker** with static assets |
| `apps/admin` | The studio at **admin.maggieshomecooking.com**: posts editor, YouTube sync queue, sponsorship pipeline, shop products, newsletter, media library, media kit, settings | SvelteKit, as a **Cloudflare Worker** |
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

The dashboard runs at http://localhost:5174. Sign in with any `@maggieshomecooking.com` address: the code is printed in the dev server’s log. Both apps use the same local database and bucket, so a picture uploaded in the dashboard shows on the local website.

To try YouTube sync, copy `apps/admin/.dev.vars.example` to `apps/admin/.dev.vars` (and `apps/web/.dev.vars.example` to `apps/web/.dev.vars`) and fill them in. Emails are not delivered locally: they are written to files, and the dev server’s log says where.

Checks:

```bash
pnpm --filter @maggies/core --filter @maggies/admin typecheck
```

```bash
pnpm build
```

## Deploying to Cloudflare

Both apps deploy from this repository with Workers Builds (Workers & Pages → Create → Import a repository). Create **two** apps from the same repository:

| Setting | Website | Dashboard |
| --- | --- | --- |
| Project name | `maggies-web` | `maggies-admin` |
| Build command | `pnpm run build` | `pnpm run build` |
| Deploy command | `pnpm run release` | `pnpm run release` |
| Preview command | `npx wrangler versions upload` | leave as is; turn preview builds off |
| Protect with Cloudflare Access | off | off (the dashboard has its own sign-in) |
| Advanced settings → Path (root directory) | `apps/web` | `apps/admin` |

The project name must match the Worker name in the app’s config, or the build stops.

After creating each app, check **Settings → Build → Branch control**: the production branch must be `main`. Every push to `main` builds and deploys both apps. If the dashboard’s custom domain doesn’t appear under **Settings → Domains & Routes** after the first deploy, add it there (`maggieshomecooking.com` for the website, `admin.maggieshomecooking.com` for the dashboard).

The database (`maggies`) and the picture bucket (`maggies-media`) are found by name. The first deploy creates them, and the other app connects to the same ones. The website’s deploy also sets up the database tables, so there is nothing to run by hand. Optional sample posts are in `packages/core/seed/seed.sql`: paste it into the database’s Console tab in the dashboard.

Each app claims its own domain: maggieshomecooking.com and admin.maggieshomecooking.com. The domain’s DNS must be on Cloudflare.

From a terminal instead: `pnpm --filter @maggies/web run deploy` and `pnpm --filter @maggies/admin run deploy`, after `npx wrangler login` and `npx cf auth login`.

### Email

In the Cloudflare dashboard, open **Email Sending** for the account and add `maggieshomecooking.com` as a sending domain, then add the DNS records it asks for. Both apps send from `EMAIL_FROM` (`hello@maggieshomecooking.com`), set in `apps/web/wrangler.jsonc` and `apps/admin/cloudflare.config.ts`.

Who receives what is set in the dashboard under **Settings**:

- New enquiries and new-video alerts go to the contact email.
- Replies to sponsorship emails come back to the partnerships email (or the contact email if it is empty).
- People who join the newsletter get a welcome email. People on a product’s waitlist are emailed once, when it goes on sale.

Every three hours the website checks YouTube for new uploads. New long videos become draft posts, and the contact email gets a list of them.

### Signing in to the dashboard

The dashboard has its own sign-in. There are no passwords:

1. Enter your email address. Sign-in is **by invitation only**: the studio admins can sign in, and so can people they invite from the **Team** page. Having an `@maggieshomecooking.com` address isn’t enough on its own. The dashboard emails a six-digit code, which works once, for ten minutes.
2. People who have turned on an **authenticator app** (Sign-in & security page) also enter the code from the app. It’s optional, and recommended.

A session ends after **12 hours without using the dashboard**, and always **7 days after signing in**, whichever comes first; then you sign in again. Codes, sessions and authenticator settings are kept in the database; only hashes of codes and session tokens are stored.

Everyone has a **role**: *creators* can write posts, sync YouTube and use the media library and media kit; *editors* can also run collections, the shop, sponsorships, supporters and the newsletter; *admins* can also manage the team and settings. **Studio admins** are `magdalene@maggieshomecooking.com` and `jesse@maggieshomecooking.com`. Admins see the **Team** page, where they invite people with a role, change roles, block someone, sign them out everywhere, or reset their authenticator app when they lose their phone. Admins can’t be blocked from there. People who were already signing in before invitations were required stay on the team until they’re blocked. To change the admins, edit `SUPER_USERS` in `apps/admin/cloudflare.config.ts` and push.

Sign-in codes are sent with Cloudflare Email (see Email above), so it must be set up before anyone can sign in, and the addresses must receive mail (a mailbox, or Cloudflare Email Routing forwarding them somewhere).

Locally, the code is also printed in the dev server’s log, so you don’t need to open the email.

### Connect YouTube

The channel ID (`UCQk085C6AqIxqtP9sUAGqfQ`, Maggie’s Home Cooking) is already in both configs. The only thing to add is a YouTube Data API key, as a secret.

**Get the key**

1. Go to console.cloud.google.com and sign in with any Google account. Create a project (any name).
2. In **APIs & Services → Library**, search for **YouTube Data API v3** and press **Enable**.
3. In **APIs & Services → Credentials**, press **Create credentials → API key** and copy the key.
4. Optional but sensible: edit the key and, under API restrictions, allow only YouTube Data API v3.

**Add it to both Workers**

For `maggies-web` and for `maggies-admin`: Workers & Pages → the Worker → **Settings → Variables and Secrets → Add**. Type **Secret**, name `YOUTUBE_API_KEY`, paste the key. Saving deploys it.

Then press **Sync YouTube** in the dashboard. New long videos become draft posts with their chapters; new Shorts are suggested for the post they most likely belong to.

## What’s set up, and what isn’t yet

- **Prices, rates and support tiers** start empty. The site shows honest fallbacks (“Price to come”, “Rates on request”, “Coming soon”) until they are filled in under Settings and Shop & orders. A product can’t be added to the basket until it has a price.
- **Checkout and payments** aren’t connected. The basket works, but checkout says it opens soon. Orders will appear in the dashboard once a payment provider is wired up.
- **Analytics**: Cloudflare Web Analytics (no cookies, always on) and Google Analytics 4, which loads only after a visitor accepts the cookie message; advertising features stay off. Both are off until their public ids are set in `apps/web/wrangler.jsonc`: `CF_BEACON_TOKEN` (Cloudflare dashboard → Web Analytics → add the site) and `GA_MEASUREMENT_ID` (`G-…`, Google Analytics → Admin → Data streams). Events sent to Google Analytics: `sign_up` (newsletter), `generate_lead` (partnership form), `join_waitlist`, `rate_recipe`, `print_recipe`, `share`, `play_video` and `add_to_cart`. The cookie choice can be changed from the footer or the `/privacy` page.
- **Email** is sent through Cloudflare Email once the sending domain is set up (step 2). Newsletter issues are written and sent from the dashboard, 25 at a time; a stopped send can be resumed. Every newsletter has a one-click unsubscribe link.
- **Pictures** are uploaded to R2 from the Media page, the post editor, and the product dialog. JPEG, PNG, WebP, GIF and AVIF up to 10 MB; SVG is refused because it can carry scripts.
- **Media kit** (anyone with creator access and up) makes a video's on-screen graphics in the look of Maggie's video kit: brand and title cards, chapter and tip cards, name strap, chapter tags, callouts, ingredients card, subscribe and recipe pills, Shorts hook, logo bug, end screen and Shorts end card, thumbnails, the channel banner and backgrounds, in 16:9 and 9:16. Pick a video, or start from scratch, and it drafts the words from the video's chapters and the post's recipe; change them and every asset updates. Thumbnails: the default is the 1080×1920 Shorts thumbnail (full-bleed photo under a slanted red panel); there are also three 1280×720 layouts (full photo with a small title tag, photo and panel, plain red). A short "Thumbnail text" of 2–5 words naming the dish can stand in for a long title. Each asset downloads as a PNG (a thumbnail whose PNG would be over YouTube's 2 MB limit comes out as a 95% JPEG instead) or as an animated clip with a choice of motion: MP4 for cards; transparent WebM or green-screen MP4 for overlays. Clips are made in the browser with WebCodecs, so use Chrome or Edge for video. Kits are saved per video (`media_kits`), and assets can be saved to the media library, where they're tagged "Media kit". The layouts follow the kit's Figma templates measured to the pixel; the logo and smile shapes are in `apps/admin/src/lib/mediakit/shapes.ts`.
- `astro check` currently fails to start because of a missing optional dependency in the tooling (`@tybys/wasm-util`), not because of a type error. `astro build` works.
