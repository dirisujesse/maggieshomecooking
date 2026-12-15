import { env } from "cloudflare:workers";
import type { RequestHandler } from "./$types";

interface Row {
	youtube_id: string;
	kind: string;
	title: string;
	description: string;
	published_at: string;
	duration_seconds: number;
	chapters: string;
	post_id: string | null;
	post_slug: string | null;
	post_status: string | null;
	post_edited: number | null;
}

/**
 * Every video and Short whose post isn't published yet, with its description and chapters,
 * as one file to hand to whoever writes the recipe pages.
 */
export const GET: RequestHandler = async () => {
	const { results } = await env.DB.prepare(
		`SELECT v.youtube_id, v.kind, v.title, v.description, v.published_at, v.duration_seconds, v.chapters,
		        p.id AS post_id, p.slug AS post_slug, p.status AS post_status, p.updated_at <> p.created_at AS post_edited
		   FROM videos v LEFT JOIN posts p ON p.id = v.post_id
		  WHERE p.id IS NULL OR p.status <> 'published'
		  ORDER BY v.kind, v.published_at DESC`,
	).all<Row>();
	const videos = results.map((r) => ({
		youtubeId: r.youtube_id,
		kind: r.kind,
		title: r.title,
		publishedAt: r.published_at,
		durationSeconds: r.duration_seconds,
		chapters: JSON.parse(r.chapters || "[]"),
		description: r.description,
		post: r.post_id ? { id: r.post_id, slug: r.post_slug, status: r.post_status, edited: Boolean(r.post_edited) } : null,
	}));
	const day = new Date().toISOString().slice(0, 10);
	return new Response(JSON.stringify({ exportedAt: new Date().toISOString(), videos }, null, 1), {
		headers: {
			"content-type": "application/json; charset=utf-8",
			"content-disposition": `attachment; filename="videos-for-recipes-${day}.json"`,
			"cache-control": "no-store",
		},
	});
};
