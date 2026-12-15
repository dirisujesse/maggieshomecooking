import type { APIRoute } from "astro";
import { addSubscriber, isEmail } from "@maggies/core/db";
import { newsletterWelcome } from "@maggies/core/email";
import { clean, db, json, readBody, sameOrigin } from "../../lib/db";
import { sendLater, siteUrl } from "../../lib/mail";

export const POST: APIRoute = async ({ request }) => {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const body = await readBody(request);
  const email = clean(body.email, 200);
  if (!isEmail(email)) return json({ error: "Please enter a valid email address." }, 400);
  const { added, unsubscribeToken } = await addSubscriber(db(), email, clean(body.source, 40) ?? "site");
  // Only new sign-ups get the welcome, so the form can't be used to send repeat emails.
  if (added) sendLater({ to: email, ...newsletterWelcome(siteUrl(), siteUrl(`/newsletter/unsubscribe?token=${unsubscribeToken}`)) });
  return json({ message: "You’re in! Look out for Friday’s recipe." });
};
