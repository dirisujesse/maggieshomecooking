/** Cookie holding a random id for each browser, so a visitor's rating can be changed, not repeated. */
export const VOTER_COOKIE = "mh_voter";

const VOTER_PATTERN = /^[a-f0-9]{32}$/;

/** The visitor's existing id from the cookie, or a new random one. */
export function voterId(existing: string | undefined): string {
  return existing && VOTER_PATTERN.test(existing) ? existing : crypto.randomUUID().replace(/-/g, "");
}

/** A valid voter id from the cookie, or null if this browser hasn't rated anything. */
export const readVoter = (value: string | undefined) => (value && VOTER_PATTERN.test(value) ? value : null);

/**
 * A hash of the connection's IP address with the recipe and today's date. It
 * lets the site cap ratings from one connection without storing the address,
 * and the same visitor gets a different key on another recipe or day.
 */
export async function ipKey(request: Request, slug: string): Promise<string | null> {
  const ip = request.headers.get("cf-connecting-ip");
  if (!ip) return null;
  const day = new Date().toISOString().slice(0, 10);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${ip}|${slug}|${day}`));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

/** "4.5" or "4", for showing an average. */
export const formatStars = (average: number) => (Number.isInteger(average) ? String(average) : average.toFixed(1));

export const ratingCountLabel = (count: number) => `${count} ${count === 1 ? "rating" : "ratings"}`;
