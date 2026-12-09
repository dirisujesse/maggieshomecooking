import type { APIRoute } from "astro";
import { addToWaitlist, getProductBySlug, isEmail } from "@maggies/core/db";
import { clean, db, json, readBody, sameOrigin } from "../../lib/db";

export const POST: APIRoute = async ({ request }) => {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const body = await readBody(request);
  const email = clean(body.email, 200);
  if (!isEmail(email)) return json({ error: "Please enter a valid email address." }, 400);
  const product = await getProductBySlug(db(), clean(body.product, 120) ?? "");
  if (!product || product.status === "hidden") return json({ error: "That product isn’t available." }, 404);
  await addToWaitlist(db(), product.id, email.toLowerCase());
  return json({ message: "We’ll email you when it’s ready." });
};
