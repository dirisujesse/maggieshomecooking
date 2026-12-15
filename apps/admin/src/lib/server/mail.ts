import { env } from "cloudflare:workers";
import { sendMail, type Mail, type SendResult } from "@maggies/core/email";
import type { Settings } from "@maggies/core";

export const mailConfig = () => ({ binding: env.EMAIL, from: env.EMAIL_FROM });

export function send(mail: Mail): Promise<SendResult> {
	return sendMail(mailConfig(), mail);
}

/** The address replies should go to: the partnerships inbox for brands, else the contact inbox. */
export function replyAddress(settings: Settings, kind: "partnerships" | "general" = "general"): string | undefined {
	return (kind === "partnerships" ? settings.partnerships_email : "") || settings.contact_email || undefined;
}

export const siteUrl = (path = "") => `${(env.SITE_URL || "").replace(/\/$/, "")}${path}`;
