import { env } from "cloudflare:workers";
import { sidebarCounts } from "#lib/server/queue.ts";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ locals }) => {
	const { youtubeQueue, needsRecipe, settings } = await sidebarCounts(env.DB);
	return {
		user: locals.user,
		ownerName: settings.owner_name || "Maggie",
		siteUrl: (env.SITE_URL ?? "").replace(/\/$/, ""),
		mediaKitUrl: settings.media_kit_url || null,
		counts: { youtubeQueue, needsRecipe },
	};
};
