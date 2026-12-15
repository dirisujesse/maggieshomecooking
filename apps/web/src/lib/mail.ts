import { env, waitUntil } from "cloudflare:workers";
import { sendMail, type Mail } from "@maggies/core/email";
import type { Settings } from "@maggies/core";

/** Sends an email after the response has gone, so forms answer straight away. */
export function sendLater(mail: Mail): void {
  waitUntil(
    sendMail({ binding: env.EMAIL, from: env.EMAIL_FROM }, mail).then((result) => {
      if (!result.sent) console.warn(`Email not sent (${mail.subject}): ${result.reason}`);
    }),
  );
}

/** Where alerts for Maggie go: the partnerships address for enquiries, else the contact address. */
export function ownerAddress(settings: Settings, kind: "partnerships" | "general" = "general"): string | null {
  return (kind === "partnerships" ? settings.partnerships_email : "") || settings.contact_email || null;
}

/** Absolute address of a page on this site. */
export const siteUrl = (path = "") => `${(env.SITE_URL || "").replace(/\/$/, "")}${path}`;
export const adminUrl = () => (env.ADMIN_URL || "").replace(/\/$/, "");
