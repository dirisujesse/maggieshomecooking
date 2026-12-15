import type { APIRoute } from "astro";
import { ratePost } from "@maggies/core/db";
import { clean, db, json, readBody, sameOrigin } from "../../lib/db";
import { VOTER_COOKIE, ipKey, voterId } from "../../lib/ratings";

/**
 * Records a visitor's star rating for a recipe. The page's script posts here
 * and reads JSON; without JavaScript the form posts here and is sent back to
 * the recipe.
 */
export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  if (!sameOrigin(request)) return json({ error: "Not allowed." }, 403);
  const body = await readBody(request);
  const slug = clean(body.slug, 200) ?? "";
  const stars = Number(body.stars);
  const wantsJson = (request.headers.get("accept") ?? "").includes("application/json");
  const back = (query: string) => redirect(`/blog/${encodeURIComponent(slug)}?${query}#rate`, 303);

  if (!slug || !Number.isInteger(stars) || stars < 1 || stars > 5) {
    return wantsJson ? json({ error: "Please choose from 1 to 5 stars." }, 400) : back("rated=error");
  }

  const voter = voterId(cookies.get(VOTER_COOKIE)?.value);
  cookies.set(VOTER_COOKIE, voter, {
    path: "/",
    httpOnly: true,
    secure: new URL(request.url).protocol === "https:",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 400,
  });

  const result = await ratePost(db(), { slug, voter, stars, ipKey: await ipKey(request, slug) });
  if (!result.ok) {
    const error =
      result.reason === "too_many"
        ? "Lots of ratings have come from your connection today. Please try again tomorrow."
        : "We couldn’t find that recipe.";
    return wantsJson ? json({ error }, result.reason === "too_many" ? 429 : 404) : back("rated=error");
  }
  return wantsJson
    ? json({ message: "Thanks for rating this recipe!", stars, rating: result.rating })
    : back(`rated=${stars}`);
};
