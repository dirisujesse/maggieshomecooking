/// <reference types="astro/client" />

declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    /** Uploaded pictures, served at /media/u/… */
    MEDIA: R2Bucket;
    /** Cloudflare Email sending. */
    EMAIL: SendEmail;
    EMAIL_FROM: string;
    SITE_URL: string;
    ADMIN_URL: string;
    YOUTUBE_API_KEY?: string;
    YOUTUBE_CHANNEL_ID: string;
    /** Google Analytics 4 measurement id, or empty. */
    GA_MEASUREMENT_ID?: string;
    /** Cloudflare Web Analytics site token, or empty. */
    CF_BEACON_TOKEN?: string;
  }
}
