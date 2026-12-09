import type { APIRoute } from "astro";
import { addSubscriber, isEmail } from "@maggies/core/db";
import { clean, db, json, readBody, sameOrigin } from "../../lib/db";

export const POST: APIRoute = async ({ request }) => {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const body = await readBody(request);
  const email = clean(body.email, 200);
  if (!isEmail(email)) return json({ error: "Please enter a valid email address." }, 400);
  await addSubscriber(db(), email, clean(body.source, 40) ?? "site");
  return json({ message: "You’re in! Look out for Friday’s recipe." });
};
