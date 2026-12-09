/** The main navigation, in the order the design shows it. */
export const NAV = [
  { href: "/recipes", label: "Recipes & videos", match: "/recipes" },
  { href: "/blog", label: "Blog", match: "/blog" },
  { href: "/shop", label: "Shop", match: "/shop" },
  { href: "/partner", label: "Partner with us", match: "/partner" },
  { href: "/#about", label: "About Maggie", match: null },
] as const;

/** The blog-only collection, kept out of the video filters. */
export const NOTES_COLLECTION = "notes-from-home";

export const isCurrent = (pathname: string, match: string | null) =>
  match !== null && (pathname === match || pathname.startsWith(`${match}/`));
