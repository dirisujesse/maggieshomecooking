import { page } from "$app/state";

/** Absolute address of a page or picture on the public website. */
export function siteUrl(path = ""): string {
	if (/^https?:/.test(path)) return path;
	const base = (page.data as { siteUrl?: string }).siteUrl ?? "";
	return `${base}${path}`;
}
