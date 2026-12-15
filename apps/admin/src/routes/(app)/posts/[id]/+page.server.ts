import { error, fail, redirect } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import { clearRatings, createPost, deletePost, detachVideo, getPostById, listAttachableShorts, listCollections, listProducts, updatePost } from "@maggies/core/db";
import { syncYouTube } from "@maggies/core/youtube";
import { parsePostInput, payload, str } from "#lib/server/parse.ts";
import { attachToPost } from "#lib/server/queue.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ params }) => {
	const db = env.DB;
	const [post, collections, products, shorts] = await Promise.all([
		params.id === "new" ? null : getPostById(db, params.id),
		listCollections(db),
		listProducts(db, { includeHidden: true }),
		listAttachableShorts(db, 40),
	]);
	if (params.id !== "new" && !post) error(404, "Post not found.");
	return { post, collections, products, shorts };
};

export const actions: Actions = {
	save: async ({ request, params }) => {
		const input = parsePostInput(await payload(request));
		if (params.id === "new") {
			const post = await createPost(env.DB, { ...input, title: input.title ?? "Untitled post" });
			redirect(303, `/posts/${post.id}`);
		}
		const post = await updatePost(env.DB, params.id, input);
		if (!post) return fail(404, { error: "Post not found." });
		return { message: post.status === "published" ? "Post updated." : "Saved.", post };
	},

	delete: async ({ params }) => {
		await deletePost(env.DB, params.id);
		redirect(303, "/posts");
	},

	attach: async ({ request, params }) => {
		const youtubeId = str((await payload(request)).youtubeId, 20);
		if (!youtubeId) return fail(400, { error: "Choose a Short to attach." });
		const result = await attachToPost(env.DB, params.id, youtubeId);
		if ("error" in result) return fail(result.status, { error: result.error });
		return { message: "Short attached." };
	},

	detach: async ({ request, params }) => {
		const body = await payload(request);
		const youtubeId = str(body.youtubeId, 20);
		if (!youtubeId) return fail(400, { error: "Choose a video." });
		await detachVideo(env.DB, params.id, youtubeId);
		return { message: body.kind === "short" ? "Short removed from the post." : "Video unlinked." };
	},

	clearRatings: async ({ params }) => {
		await clearRatings(env.DB, params.id);
		return { message: "Ratings cleared." };
	},

	resync: async () => {
		if (!env.YOUTUBE_API_KEY || !env.YOUTUBE_CHANNEL_ID) {
			return fail(400, { error: "YouTube isn’t connected yet. Add the YOUTUBE_API_KEY secret to the dashboard’s Worker." });
		}
		try {
			await syncYouTube(env.DB, { apiKey: env.YOUTUBE_API_KEY, channelId: env.YOUTUBE_CHANNEL_ID, maxVideos: 50 });
		} catch (e) {
			return fail(502, { error: e instanceof Error ? e.message : "YouTube sync failed." });
		}
		return { message: "Synced with YouTube." };
	},
};
