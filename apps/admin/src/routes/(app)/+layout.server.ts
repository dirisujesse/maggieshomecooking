import { env } from "cloudflare:workers";
import { sidebarCounts } from "#lib/server/queue.ts";
import { currentUser, nameFromEmail } from "#lib/server/user.ts";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async ({ locals }) => {
	const user = currentUser(locals);
	const { youtubeQueue, needsRecipe, settings } = await sidebarCounts(env.DB);
	return {
		user: { email: user.email, name: nameFromEmail(user.email), isSuper: user.isSuper, role: user.role, totpEnabled: user.totpEnabled },
		ownerName: settings.owner_name || "Maggie",
		siteUrl: (env.SITE_URL ?? "").replace(/\/$/, ""),
		mediaKitUrl: settings.media_kit_url || null,
		counts: { youtubeQueue, needsRecipe },
	};
};
