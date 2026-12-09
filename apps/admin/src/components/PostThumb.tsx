import type { PostWithMedia } from "@maggies/core";
import { useApp } from "../app-context";

/** The small picture beside a post: its video's thumbnail, its cover, or a red label tile. */
export function PostThumb({ post }: { post: PostWithMedia }) {
  const { siteUrl } = useApp();
  const path = post.video?.thumbnailUrl ?? post.shorts[0]?.thumbnailUrl ?? post.coverUrl;
  // Seeded pictures are paths on the website, so they load from its origin.
  const src = path ? siteUrl(path) : null;
  if (src) return <img className="thumb" src={src} alt="" loading="lazy" />;
  const label = post.collection?.shortName ?? post.coverLabel ?? post.title.split(" ")[0];
  return (
    <span className={`thumb thumb--label${post.collection?.theme === "cocoa" ? " thumb--cocoa" : ""}`} aria-hidden="true">
      {label}
    </span>
  );
}
