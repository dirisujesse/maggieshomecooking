import { env } from "cloudflare:workers";
import { getSettings } from "@maggies/core/db";
import { queueActions, youtubeConnected, youtubeQueue } from "#lib/server/queue.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => {
	const [queue, settings] = await Promise.all([youtubeQueue(env.DB, 200), getSettings(env.DB)]);
	return { ...queue, lastSyncedAt: settings.youtube_last_synced_at || null, connected: youtubeConnected() };
};

export const actions: Actions = queueActions;
