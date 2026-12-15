/**
 * Worker entry: Astro answers requests, and a cron trigger pulls new YouTube uploads every few
 * hours so the admin's queue fills up without anyone pressing "Sync".
 */
import { handle } from "@astrojs/cloudflare/handler";
import { getSettings } from "@maggies/core/db";
import { newUploadsAlert, sendMail } from "@maggies/core/email";
import { syncYouTube } from "@maggies/core/youtube";
import { httpsRedirect } from "./lib/https";

async function scheduledSync(env: Cloudflare.Env): Promise<void> {
  if (!env.YOUTUBE_API_KEY || !env.YOUTUBE_CHANNEL_ID) {
    console.log("YouTube sync skipped: the YOUTUBE_API_KEY secret is not set.");
    return;
  }
  const result = await syncYouTube(env.DB, {
    apiKey: env.YOUTUBE_API_KEY,
    channelId: env.YOUTUBE_CHANNEL_ID,
  });
  console.log(`YouTube sync: ${result.newVideos} new videos, ${result.newShorts} new Shorts, ${result.draftsCreated} drafts.`);
  if (!result.newVideos && !result.newShorts) return;

  const settings = await getSettings(env.DB);
  const to = settings.contact_email;
  if (!to) return;
  const mail = newUploadsAlert(result, (env.ADMIN_URL || "").replace(/\/$/, ""));
  const sent = await sendMail({ binding: env.EMAIL, from: env.EMAIL_FROM }, { to, ...mail });
  if (!sent.sent) console.warn(`New-uploads email not sent: ${sent.reason}`);
}

export default {
  fetch(request, env, ctx) {
    return httpsRedirect(request) ?? handle(request, env, ctx);
  },
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(scheduledSync(env));
  },
} satisfies ExportedHandler<Cloudflare.Env>;
