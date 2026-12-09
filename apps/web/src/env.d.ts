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
    YOUTUBE_CHANNEL_ID?: string;
  }
}
