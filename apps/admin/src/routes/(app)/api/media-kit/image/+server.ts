import { error } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import type { RequestHandler } from "./$types";

const YOUTUBE = /^https:\/\/(i\.ytimg\.com|img\.youtube\.com)\/vi\/([\w-]{6,20})\/(maxresdefault|sddefault|hqdefault|mqdefault)\.jpg$/;

/**
 * Hands the media kit a photo from the studio's own address, so the canvas can export pictures
 * drawn with it. Only YouTube thumbnails and the site's own media library are fetched.
 */
export const GET: RequestHandler = async ({ url }) => {
	const src = url.searchParams.get("src") ?? "";
	const site = (env.SITE_URL ?? "").replace(/\/$/, "");
	const path = site && src.startsWith(`${site}/media/`) ? src.slice(site.length) : src;
	const headers = new Headers({ "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff" });

	if (path.startsWith("/media/u/") && !path.includes("..")) {
		const object = await env.MEDIA.get(decodeURIComponent(path.slice("/media/".length)));
		if (!object) error(404, "That picture isn’t in the media library.");
		const type = object.httpMetadata?.contentType ?? "";
		if (!type.startsWith("image/") || type === "image/svg+xml") error(415, "That file isn’t a picture.");
		headers.set("content-type", type);
		return new Response(object.body, { headers });
	}

	// Other pictures the website serves itself, e.g. the seeded recipe photos.
	if (/^\/(media|images)\/[\w./-]+\.(jpe?g|png|webp|avif|gif)$/i.test(path) && !path.includes("..") && site) {
		const res = await fetch(`${site}${path}`);
		const type = res.headers.get("content-type") ?? "";
		if (!res.ok || !type.startsWith("image/") || type.includes("svg")) error(404, "That picture isn’t on the website.");
		headers.set("content-type", type);
		return new Response(res.body, { headers });
	}

	const yt = src.match(YOUTUBE);
	if (yt) {
		// Not every video has a full-size thumbnail; fall back to the smaller ones.
		const sizes = ["maxresdefault", "sddefault", "hqdefault"];
		for (const size of sizes.slice(sizes.indexOf(yt[3]!) >= 0 ? sizes.indexOf(yt[3]!) : 0)) {
			const res = await fetch(`https://i.ytimg.com/vi/${yt[2]}/${size}.jpg`);
			if (res.ok) {
				headers.set("content-type", res.headers.get("content-type") ?? "image/jpeg");
				return new Response(res.body, { headers });
			}
		}
		error(404, "YouTube has no thumbnail for that video.");
	}

	error(400, "Use a picture from the media library or a YouTube thumbnail.");
};
