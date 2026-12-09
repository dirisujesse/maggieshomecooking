import type { Collection, PostWithMedia, Video } from "@maggies/core";

/** The image that represents a post: its cover, else its video's thumbnail, else a Short's. */
export function postImage(post: PostWithMedia): string | null {
  return post.coverUrl ?? post.video?.thumbnailUrl ?? post.shorts[0]?.thumbnailUrl ?? null;
}

export const postUrl = (post: { slug: string }) => `/blog/${post.slug}`;

/** Where a Short leads: its post when it has one, else YouTube. */
export const shortUrl = (short: Video & { postSlug?: string | null }) =>
  short.postSlug ? `/blog/${short.postSlug}` : `https://www.youtube.com/shorts/${short.youtubeId}`;

export function chipClass(collection: Collection | null): string {
  if (!collection) return "chip";
  return collection.tone === "tomato" ? "chip chip--tomato" : collection.tone === "green" ? "chip chip--green" : "chip";
}

/** Turns a tag like "spice-blends" or "air fryer" into "Spice blends". */
export function tagLabel(tag: string): string {
  const text = tag.replace(/[-_]+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const hasRecipe = (post: PostWithMedia) =>
  Boolean(post.recipe && (post.recipe.ingredients.length || post.recipe.steps.length));
