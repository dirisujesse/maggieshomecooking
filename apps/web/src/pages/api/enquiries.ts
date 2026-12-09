import type { APIRoute } from "astro";
import { PARTNERSHIP_FORMATS } from "@maggies/core";
import { createDeal, isEmail } from "@maggies/core/db";
import { clean, db, json, readBody, sameOrigin } from "../../lib/db";

export const POST: APIRoute = async ({ request }) => {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const body = await readBody(request);
  // Honeypot: people never see this field, so anything in it came from a bot. Pretend it worked.
  if (body.website) return json({ message: "Thank you — your enquiry is with Maggie." });

  const brand = clean(body.brand, 120);
  const email = clean(body.email, 200);
  const message = clean(body.message, 4000);
  if (!brand) return json({ error: "Please tell us your brand or company." }, 400);
  if (!isEmail(email)) return json({ error: "Please enter a valid work email." }, 400);
  if (!message) return json({ error: "Please tell us a little about your product." }, 400);

  const format = (PARTNERSHIP_FORMATS as readonly string[]).includes(body.format ?? "") ? body.format! : "Not sure yet";
  const publishDate = /^\d{4}-\d{2}-\d{2}$/.test(body.publishDate ?? "") ? body.publishDate! : null;

  await createDeal(db(), {
    brand,
    format,
    email,
    contactName: clean(body.contactName, 120),
    budget: clean(body.budget, 120),
    publishDate,
    message,
    stage: "enquiry",
  });
  return json({ message: "Thank you — your enquiry is with Maggie." });
};
