import { error, fail } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import { cleanKit, emptyKit } from "#lib/mediakit/kit.ts";
import { deleteKit, draftKit, getKit, getVideo, listKitVideos, listLooseKits, saveKit } from "#lib/server/mediakit.ts";
import { payload, str } from "#lib/server/parse.ts";
import { currentUser } from "#lib/server/user.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url }) => {
	const [videos, loose] = await Promise.all([listKitVideos(env.DB), listLooseKits(env.DB)]);
	const videoId = url.searchParams.get("video");
	const kitId = url.searchParams.get("kit");
	const base = { videos, loose };

	if (videoId) {
		const video = await getVideo(env.DB, videoId);
		if (!video) error(404, "That video isn’t in the studio. Sync YouTube and try again.");
		const [saved, draft] = await Promise.all([getKit(env.DB, { youtubeId: videoId }), draftKit(env.DB, video)]);
		return {
			...base,
			open: {
				id: saved?.id ?? null,
				youtubeId: video.youtubeId,
				kind: video.kind,
				videoTitle: video.title,
				data: saved?.data ?? draft,
				draft,
				saved: !!saved,
				updatedAt: saved?.updatedAt ?? null,
				updatedBy: saved?.updatedBy ?? null,
			},
		};
	}
	if (kitId) {
		const saved = await getKit(env.DB, { id: kitId });
		if (!saved) error(404, "That kit has been deleted.");
		return {
			...base,
			open: {
				id: saved.id,
				youtubeId: saved.youtubeId,
				kind: "video" as const,
				videoTitle: null,
				data: saved.data,
				draft: null,
				saved: true,
				updatedAt: saved.updatedAt,
				updatedBy: saved.updatedBy,
			},
		};
	}
	if (url.searchParams.has("new")) {
		return {
			...base,
			open: { id: null, youtubeId: null, kind: "video" as const, videoTitle: null, data: emptyKit(), draft: null, saved: false, updatedAt: null, updatedBy: null },
		};
	}
	return { ...base, open: null };
};

export const actions: Actions = {
	save: async ({ request, locals }) => {
		const body = await payload(request);
		const youtubeId = str(body.youtubeId, 20) || null;
		if (youtubeId && !(await getVideo(env.DB, youtubeId))) return fail(404, { error: "That video isn’t in the studio any more." });
		const result = await saveKit(env.DB, { id: str(body.id, 40) || null, youtubeId, data: cleanKit(body.data) }, currentUser(locals).email);
		if ("error" in result) return fail(409, { error: result.error });
		return { message: "Kit saved.", id: result.id };
	},
	delete: async ({ request }) => {
		const id = str((await payload(request)).id, 40);
		if (!id) return fail(400, { error: "Choose a kit to delete." });
		await deleteKit(env.DB, id);
		return { message: "Kit deleted. Assets already in the media library stay there." };
	},
};
