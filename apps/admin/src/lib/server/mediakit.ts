// Media kits: the words for a video's on-screen graphics, saved per video in D1 (media_kits), and
// a first draft made from the video and its post.
import { getPostById, toVideo } from "@maggies/core/db";
import { minutesLabel, type Video } from "@maggies/core";
import { cleanKit, emptyKit, type KitData } from "#lib/mediakit/kit.ts";

export interface KitVideo {
	youtubeId: string;
	kind: "video" | "short";
	title: string;
	publishedAt: string;
	postId: string | null;
	kitId: string | null;
	kitUpdatedAt: string | null;
}

export interface SavedKit {
	id: string;
	youtubeId: string | null;
	name: string;
	data: KitData;
	updatedAt: string;
	updatedBy: string | null;
}

/** The migration that adds media_kits runs with the website's deploy; until then nothing is saved. */
const missingTable = (e: unknown) => /no such table/i.test(String((e as Error)?.message ?? e));

export async function listKitVideos(db: D1Database): Promise<KitVideo[]> {
	const base = "SELECT v.youtube_id, v.kind, v.title, v.published_at, v.post_id";
	type Row = Record<string, string | null>;
	let rows: Row[];
	try {
		rows = (
			await db
				.prepare(`${base}, k.id AS kit_id, k.updated_at AS kit_updated_at FROM videos v LEFT JOIN media_kits k ON k.youtube_id = v.youtube_id ORDER BY v.published_at DESC LIMIT 400`)
				.all<Row>()
		).results;
	} catch (e) {
		if (!missingTable(e)) throw e;
		rows = (await db.prepare(`${base} FROM videos v ORDER BY v.published_at DESC LIMIT 400`).all<Row>()).results;
	}
	return rows.map((r) => ({
		youtubeId: r.youtube_id!,
		kind: r.kind === "short" ? "short" : "video",
		title: r.title ?? "",
		publishedAt: r.published_at ?? "",
		postId: r.post_id ?? null,
		kitId: r.kit_id ?? null,
		kitUpdatedAt: r.kit_updated_at ?? null,
	}));
}

/** Kits saved for a video that isn't on YouTube yet, e.g. one being planned. */
export async function listLooseKits(db: D1Database): Promise<{ id: string; name: string; updatedAt: string }[]> {
	try {
		const { results } = await db
			.prepare("SELECT id, name, updated_at FROM media_kits WHERE youtube_id IS NULL ORDER BY updated_at DESC LIMIT 100")
			.all<{ id: string; name: string; updated_at: string }>();
		return results.map((r) => ({ id: r.id, name: r.name, updatedAt: r.updated_at }));
	} catch (e) {
		if (missingTable(e)) return [];
		throw e;
	}
}

function toKit(r: Record<string, string | null>): SavedKit {
	let data: unknown = {};
	try {
		data = JSON.parse(r.data ?? "{}");
	} catch {
		/* a damaged kit opens empty */
	}
	return {
		id: r.id!,
		youtubeId: r.youtube_id ?? null,
		name: r.name ?? "",
		data: cleanKit(data),
		updatedAt: r.updated_at ?? "",
		updatedBy: r.updated_by ?? null,
	};
}

export async function getKit(db: D1Database, where: { id: string } | { youtubeId: string }): Promise<SavedKit | null> {
	try {
		const row =
			"id" in where
				? await db.prepare("SELECT * FROM media_kits WHERE id = ?").bind(where.id).first<Record<string, string | null>>()
				: await db.prepare("SELECT * FROM media_kits WHERE youtube_id = ?").bind(where.youtubeId).first<Record<string, string | null>>();
		return row ? toKit(row) : null;
	} catch (e) {
		if (missingTable(e)) return null;
		throw e;
	}
}

export async function getVideo(db: D1Database, youtubeId: string): Promise<Video | null> {
	const row = await db.prepare("SELECT * FROM videos WHERE youtube_id = ?").bind(youtubeId).first<Record<string, unknown>>();
	return row ? toVideo(row as never) : null;
}

const SKIP_CHAPTERS = /^(intro(duction)?|outro|hello|welcome|start|begin(ning)?|end(ing)?|thanks?( for watching)?|subscribe)\b/i;

/** The first sentence of a summary, if it's short enough for a tagline. */
function tagline(summary: string): string {
	const first = summary.split(/(?<=[.!?])\s/)[0]?.trim() ?? "";
	const s = first.length <= 90 ? first : "";
	return s.replace(/[.]$/, "");
}

/** A first draft of a video's kit, from the video's chapters and the post's recipe. */
export async function draftKit(db: D1Database, video: Video): Promise<KitData> {
	const kit = emptyKit();
	const post = video.postId ? await getPostById(db, video.postId) : null;
	// A Short's own chapters are rare; use its long video's.
	const main = video.kind === "short" ? (post?.video ?? null) : video;
	kit.title = post?.title ?? video.title;
	kit.eyebrow = post?.collection?.name ?? "";
	kit.tagline = tagline(post?.summary ?? "");
	const recipe = post?.recipe;
	if (recipe) {
		if (recipe.prepMinutes) kit.prep = minutesLabel(recipe.prepMinutes);
		if (recipe.cookMinutes) kit.cook = minutesLabel(recipe.cookMinutes);
		if (recipe.serves) kit.serves = String(recipe.serves);
		kit.ingredients = recipe.ingredients.map((i) => i.item.trim()).filter(Boolean).slice(0, 24);
	}
	kit.sections = (main?.chapters ?? [])
		.map((c) => c.title.trim())
		.filter((t) => t && !SKIP_CHAPTERS.test(t))
		.slice(0, 24);
	if (video.kind === "short") kit.hook = video.title.replace(/\s*#\S+/g, "").trim();
	kit.photoUrl = post?.coverUrl && /^(https:\/\/|\/media\/)/.test(post.coverUrl) ? post.coverUrl : `https://i.ytimg.com/vi/${video.youtubeId}/maxresdefault.jpg`;
	return cleanKit(kit);
}

/** Saves a kit, one per video; a kit for a video not on YouTube yet is saved by its id. */
export async function saveKit(
	db: D1Database,
	input: { id?: string | null; youtubeId?: string | null; data: KitData },
	email: string,
): Promise<{ id: string } | { error: string }> {
	const name = input.data.title || "Untitled kit";
	const json = JSON.stringify(input.data);
	const now = new Date().toISOString();
	try {
		if (input.youtubeId) {
			const existing = await db.prepare("SELECT id FROM media_kits WHERE youtube_id = ?").bind(input.youtubeId).first<{ id: string }>();
			const id = existing?.id ?? crypto.randomUUID();
			await db
				.prepare(
					`INSERT INTO media_kits (id, youtube_id, name, data, created_by, updated_by, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?5, ?6)
					 ON CONFLICT(id) DO UPDATE SET name = ?3, data = ?4, updated_by = ?5, updated_at = ?6`,
				)
				.bind(id, input.youtubeId, name, json, email, now)
				.run();
			return { id };
		}
		const id = input.id || crypto.randomUUID();
		await db
			.prepare(
				`INSERT INTO media_kits (id, youtube_id, name, data, created_by, updated_by, updated_at) VALUES (?1, NULL, ?2, ?3, ?4, ?4, ?5)
				 ON CONFLICT(id) DO UPDATE SET name = ?2, data = ?3, updated_by = ?4, updated_at = ?5`,
			)
			.bind(id, name, json, email, now)
			.run();
		return { id };
	} catch (e) {
		if (missingTable(e)) return { error: "Kits can be saved once the website’s next deploy has updated the database. You can still download and save assets." };
		throw e;
	}
}

export async function deleteKit(db: D1Database, id: string): Promise<void> {
	await db.prepare("DELETE FROM media_kits WHERE id = ?").bind(id).run();
}
