/**
 * Email through Cloudflare Email (the Worker `send_email` binding), shared by the website and
 * the studio. Templates are plain, brand-coloured HTML with a text version.
 */
import type { Deal, Product } from "./types";
import { formatNaira } from "./format";

export interface Mail {
  to: string;
  subject: string;
  /** Plain-text body. The HTML version is built from it unless `html` is given. */
  text: string;
  html?: string;
  replyTo?: string;
  headers?: Record<string, string>;
}

export interface MailConfig {
  binding: SendEmail | undefined;
  /** "Name <address@domain>", from the EMAIL_FROM setting. */
  from: string | undefined;
}

export type SendResult = { sent: true } | { sent: false; reason: string };

function parseFrom(from: string): { name: string; email: string } | string {
  const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from);
  return m ? { name: m[1]!.replace(/^"|"$/g, ""), email: m[2]! } : from.trim();
}

/** Sends one email. Never throws: a failure comes back as `{ sent: false, reason }` so forms still succeed. */
export async function sendMail(config: MailConfig, mail: Mail): Promise<SendResult> {
  if (!config.binding) return { sent: false, reason: "Email isn’t set up (no EMAIL binding)." };
  if (!config.from) return { sent: false, reason: "Email isn’t set up (EMAIL_FROM is empty)." };
  try {
    await config.binding.send({
      from: parseFrom(config.from),
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html: mail.html ?? layout(paragraphs(mail.text)),
      replyTo: mail.replyTo,
      headers: mail.headers,
    });
    return { sent: true };
  } catch (error) {
    console.error("Email failed", mail.subject, error);
    return { sent: false, reason: error instanceof Error ? error.message : "The email couldn’t be sent." };
  }
}

/* ------------------------------------------------------------------ html helpers */

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Plain text to HTML paragraphs, keeping single line breaks. */
export function paragraphs(text: string): string {
  return text
    .trim()
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

function button(href: string, label: string): string {
  return `<p style="margin:24px 0"><a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 22px;border-radius:12px;background:#dc3727;color:#ffffff;font-weight:700;text-decoration:none">${escapeHtml(label)}</a></p>`;
}

/** The shared frame: cream ground, white card, red wordmark text, small footer. */
export function layout(body: string, footer = "Maggie’s Home Cooking · Recipes from a Nigerian kitchen"): string {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#fbf4ea">
<div style="max-width:560px;margin:0 auto;padding:28px 16px;font-family:'DM Sans',Helvetica,Arial,sans-serif;color:#231f20;font-size:16px;line-height:1.6">
<p style="margin:0 0 18px;font-family:Fraunces,Georgia,serif;font-size:22px;font-weight:600;color:#dc3727">Maggie’s Home Cooking</p>
<div style="background:#ffffff;border:1px solid #eadccb;border-radius:18px;padding:26px 24px">${body}</div>
<p style="margin:18px 4px 0;font-size:12px;color:#6e5a4e">${footer}</p>
</div></body></html>`;
}

const unsubscribeFooter = (url: string) =>
  `You’re getting this because you signed up for recipes from Maggie’s Home Cooking. <a href="${escapeHtml(url)}" style="color:#6e5a4e">Unsubscribe</a>`;

const listHeaders = (url: string) => ({
  "List-Unsubscribe": `<${url}>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});

/* ------------------------------------------------------------------ templates */

/** To Maggie when a brand sends the partnership form. Replying goes straight to the brand. */
export function enquiryAlert(deal: Deal, adminUrl: string): Omit<Mail, "to"> {
  const lines = [
    `${deal.brand} sent a partnership enquiry.`,
    [
      `Format: ${deal.format}`,
      deal.contactName ? `Contact: ${deal.contactName}` : null,
      deal.email ? `Email: ${deal.email}` : null,
      deal.budget ? `Budget: ${deal.budget}` : null,
      deal.publishDate ? `Wants to publish: ${deal.publishDate}` : null,
    ]
      .filter(Boolean)
      .join("\n"),
    deal.message,
    `Open it in the studio: ${adminUrl}/sponsorships`,
  ];
  return {
    subject: `New partnership enquiry: ${deal.brand}`,
    text: lines.join("\n\n"),
    html: layout(paragraphs(lines.slice(0, 3).join("\n\n")) + button(`${adminUrl}/sponsorships`, "Open in the studio")),
    replyTo: deal.email ?? undefined,
  };
}

/** To the brand, confirming their enquiry arrived. */
export function enquiryThanks(deal: Deal, replyDays: number | null, replyTo: string | undefined): Omit<Mail, "to"> {
  const name = deal.contactName?.split(" ")[0];
  const text = `${name ? `Hi ${name},` : "Hello,"}

Thank you for getting in touch about working together. Your enquiry for ${deal.brand} has reached Maggie${
    replyDays ? `, and you’ll hear back within ${replyDays} working day${replyDays === 1 ? "" : "s"}` : ", who reads every enquiry and replies personally"
  }.

If anything changes in the meantime, just reply to this email.

Warmly,
Maggie’s Home Cooking`;
  return { subject: "Thanks — your enquiry is with Maggie", text, replyTo };
}

/** Maggie's reply to a brand, written in the studio. Their answer comes back to the partnerships inbox. */
export function dealReply(deal: Pick<Deal, "brand">, body: string, replyTo: string | undefined): Omit<Mail, "to"> {
  return {
    subject: `Re: ${deal.brand} × Maggie’s Home Cooking`,
    text: body.trim(),
    html: layout(paragraphs(body)),
    replyTo,
  };
}

/** Welcome for a new newsletter subscriber. */
export function newsletterWelcome(siteUrl: string, unsubscribeUrl: string): Omit<Mail, "to"> {
  const text = `Welcome to the kitchen!

Thank you for signing up. A new recipe goes up every Friday, and I’ll send you the best of them — with the stories behind them — straight to your inbox.

While you wait, there are plenty of recipes to cook from: ${siteUrl}/recipes

Maggie`;
  return {
    subject: "Welcome to Maggie’s kitchen",
    text: `${text}\n\nUnsubscribe: ${unsubscribeUrl}`,
    html: layout(
      paragraphs(text.split("\n\nWhile you wait")[0]!) + button(`${siteUrl}/recipes`, "Browse the recipes") + paragraphs("Maggie"),
      unsubscribeFooter(unsubscribeUrl),
    ),
    headers: listHeaders(unsubscribeUrl),
  };
}

/** One newsletter issue for one subscriber. */
export function newsletterIssue(
  issue: { subject: string; body: string; linkUrl: string | null; linkLabel: string | null },
  unsubscribeUrl: string,
): Omit<Mail, "to"> {
  const link = issue.linkUrl ? `\n\n${issue.linkLabel || "Read more"}: ${issue.linkUrl}` : "";
  return {
    subject: issue.subject,
    text: `${issue.body}${link}\n\nUnsubscribe: ${unsubscribeUrl}`,
    html: layout(
      paragraphs(issue.body) + (issue.linkUrl ? button(issue.linkUrl, issue.linkLabel || "Read more") : ""),
      unsubscribeFooter(unsubscribeUrl),
    ),
    headers: listHeaders(unsubscribeUrl),
  };
}

/** Confirms a waitlist sign-up. */
export function waitlistJoined(product: Pick<Product, "name" | "slug">, siteUrl: string): Omit<Mail, "to"> {
  const text = `You’re on the list for the ${product.name}.

I’ll email you once, as soon as it’s ready to order. Nothing else.

Maggie`;
  return { subject: `You’re on the list: ${product.name}`, text, html: layout(paragraphs(text) + button(`${siteUrl}/shop/${product.slug}`, "See it in the shop")) };
}

/** To the waitlist when a product goes on sale. */
export function productOnSale(product: Pick<Product, "name" | "slug" | "priceKobo">, siteUrl: string): Omit<Mail, "to"> {
  const url = `${siteUrl}/shop/${product.slug}`;
  const text = `Good news — the ${product.name} is ready${product.priceKobo != null ? `, at ${formatNaira(product.priceKobo)}` : ""}.

You asked to hear when it arrived, so you’re the first to know.

Maggie`;
  return { subject: `It’s here: ${product.name}`, text: `${text}\n\n${url}`, html: layout(paragraphs(text) + button(url, "Order now")) };
}

/** To Maggie after the scheduled YouTube sync finds new uploads. */
export function newUploadsAlert(result: { newVideos: number; newShorts: number; draftsCreated: number }, adminUrl: string): Omit<Mail, "to"> {
  const parts = [
    result.newVideos ? `${result.newVideos} new video${result.newVideos === 1 ? "" : "s"}` : null,
    result.newShorts ? `${result.newShorts} new Short${result.newShorts === 1 ? "" : "s"}` : null,
  ].filter(Boolean);
  const text = `${parts.join(" and ")} came in from YouTube.${
    result.draftsCreated ? ` ${result.draftsCreated} draft post${result.draftsCreated === 1 ? " is" : "s are"} ready for a story and recipe.` : ""
  }`;
  return {
    subject: `New on YouTube: ${parts.join(" and ")}`,
    text: `${text}\n\n${adminUrl}/youtube`,
    html: layout(paragraphs(text) + button(`${adminUrl}/youtube`, "Turn them into posts")),
  };
}

/** An invitation to the studio dashboard. */
export function teamInvite(input: { inviter: string; roleLabel: string; roleHelp: string; studioUrl: string; email: string }): Omit<Mail, "to"> {
  const signIn = `${input.studioUrl}/login?email=${encodeURIComponent(input.email)}`;
  const text = `${input.inviter} has invited you to the Maggie’s Home Cooking studio as ${/^[AEIOU]/i.test(input.roleLabel) ? "an" : "a"} ${input.roleLabel.toLowerCase()}.

${input.roleLabel}s can use: ${input.roleHelp}

To sign in, open ${signIn} and enter ${input.email}. We’ll email you a six-digit code each time; there’s no password to remember.`;
  const html = layout(
    paragraphs(`${input.inviter} has invited you to the Maggie’s Home Cooking studio as ${/^[AEIOU]/i.test(input.roleLabel) ? "an" : "a"} ${input.roleLabel.toLowerCase()}.`) +
      `<p style="margin:0 0 14px;color:#6e5a4e">${escapeHtml(input.roleLabel)}s can use: ${escapeHtml(input.roleHelp)}</p>` +
      button(signIn, "Sign in to the studio") +
      `<p style="margin:14px 0 0;color:#6e5a4e">Sign in with ${escapeHtml(input.email)}. We’ll email you a six-digit code each time; there’s no password to remember.</p>`,
  );
  return { subject: `You’re invited to the Maggie’s Home Cooking studio`, text, html };
}

/** The sign-in code for the studio dashboard. */
export function signInCode(code: string, minutes: number): Omit<Mail, "to"> {
  const text = `Your sign-in code for the Maggie’s Home Cooking studio is:

${code}

It works once, for the next ${minutes} minutes. If you didn’t try to sign in, you can ignore this email: nobody can get in without the code.`;
  const html = layout(`<p style="margin:0 0 14px">Your sign-in code for the Maggie’s Home Cooking studio is:</p>
<p style="margin:0 0 18px;font-size:32px;font-weight:700;letter-spacing:6px;font-family:'DM Mono',Menlo,Consolas,monospace">${escapeHtml(code)}</p>
<p style="margin:0;color:#6e5a4e">It works once, for the next ${minutes} minutes. If you didn’t try to sign in, you can ignore this email: nobody can get in without the code.</p>`);
  return { subject: `${code} is your studio sign-in code`, text, html };
}
