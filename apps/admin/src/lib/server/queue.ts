import { fail, redirect } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import type { PostWithMedia, Video } from "@maggies/core";
import {
	attachVideo,
	countNeedsRecipe,
	createPostFromVideo,
	getPostById,
	getSettings,
	listAdminPosts,
	listUnlinkedVideos,
	suggestPostForShort,
} from "@maggies/core/db";
import { syncYouTube } from "@maggies/core/youtube";
import { payload, str } from "./parse.ts";

export interface QueueItem {
	video: Video;
	/** `edit`: a draft post already exists; `create`: start one; `attach`: add this Short to a post. */
	action: "edit" | "create" | "attach";
	post: { id: string; title: string } | null;
}

/** Uploads that still need a finished post, newest first. */
export async function youtubeQueue(db: D1Database, limit = 6): Promise<{ items: QueueItem[]; total: number }> {
	const [drafts, unlinked] = await Promise.all([listAdminPosts(db, { view: "youtube", limit: 50 }), listUnlinkedVideos(db, 50)]);
	const draftItems: QueueItem[] = drafts.posts
		.filter((p) => p.status === "draft")
		.flatMap((p) => {
			const video = p.video ?? p.shorts[0];
			return video ? [{ video, action: "edit" as const, post: { id: p.id, title: p.title } }] : [];
		});
	const unlinkedItems: QueueItem[] = await Promise.all(
		unlinked.map(async (video) => {
			if (video.kind === "video") return { video, action: "create" as const, post: null };
			const post = await suggestPostForShort(db, video);
			return { video, action: post ? ("attach" as const) : ("create" as const), post };
		}),
	);
	const all = [...draftItems, ...unlinkedItems].sort((a, b) => b.video.publishedAt.localeCompare(a.video.publishedAt));
	return { items: all.slice(0, limit), total: all.length };
}

/** The sidebar's numbers. */
export async function sidebarCounts(db: D1Database) {
	const [queue, needsRecipe, settings] = await Promise.all([youtubeQueue(db, 0), countNeedsRecipe(db), getSettings(db)]);
	return { youtubeQueue: queue.total, needsRecipe, settings };
}

export const youtubeConnected = () => Boolean(env.YOUTUBE_API_KEY && env.YOUTUBE_CHANNEL_ID);

/** Form actions shared by the overview and the YouTube page. */
export const queueActions = {
	sync: async () => {
		const apiKey = env.YOUTUBE_API_KEY;
		const channelId = env.YOUTUBE_CHANNEL_ID;
		if (!apiKey || !channelId) {
			return fail(400, {
				error: "YouTube isn’t connected yet. Add the YOUTUBE_API_KEY secret to the dashboard’s Worker.",
			});
		}
		try {
			const r = await syncYouTube(env.DB, { apiKey, channelId });
			const found = r.newVideos + r.newShorts;
			const plural = (n: number, word: string) => `${n} new ${word}${n === 1 ? "" : "s"}`;
			return {
				message: found
					? `Found ${plural(r.newVideos, "video")} and ${plural(r.newShorts, "Short")}${
							r.draftsCreated ? ` · ${r.draftsCreated} draft post${r.draftsCreated === 1 ? "" : "s"} created` : ""
						}.`
					: "Up to date — nothing new on YouTube.",
			};
		} catch (e) {
			return fail(502, { error: e instanceof Error ? e.message : "YouTube sync failed." });
		}
	},

	createFromVideo: async ({ request }: { request: Request }) => {
		const youtubeId = str((await payload(request)).youtubeId, 20);
		const post = youtubeId ? await createPostFromVideo(env.DB, youtubeId) : null;
		if (!post) return fail(404, { error: "Video not found. Try syncing YouTube first." });
		redirect(303, `/posts/${post.id}`);
	},

	attachShort: async ({ request }: { request: Request }) => {
		const body = await payload(request);
		const postId = str(body.postId, 40);
		const youtubeId = str(body.youtubeId, 20);
		if (!postId || !youtubeId) return fail(400, { error: "Choose a post and a Short." });
		const result = await attachToPost(env.DB, postId, youtubeId);
		if ("error" in result) return fail(result.status, { error: result.error });
		return { message: `Added to “${result.post.title}”.` };
	},
};

type AttachResult = { post: PostWithMedia } | { error: string; status: 404 | 409 };

/** Links a video or Short to a post. A post has at most one main video. */
export async function attachToPost(db: D1Database, postId: string, youtubeId: string): Promise<AttachResult> {
	const video = await db.prepare("SELECT kind FROM videos WHERE youtube_id = ?").bind(youtubeId).first<{ kind: string }>();
	if (!video) return { error: "Video not found.", status: 404 };
	if (video.kind === "video") {
		const existing = await db
			.prepare("SELECT youtube_id FROM videos WHERE post_id = ? AND kind = 'video'")
			.bind(postId)
			.first<{ youtube_id: string }>();
		if (existing && existing.youtube_id !== youtubeId) return { error: "This post already has a main video.", status: 409 };
	}
	await attachVideo(db, postId, youtubeId);
	const post = await getPostById(db, postId);
	return post ? { post } : { error: "Post not found.", status: 404 };
}
