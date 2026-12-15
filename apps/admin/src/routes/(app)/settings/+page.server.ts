import { env } from "cloudflare:workers";
import { getSettings, setSettings } from "@maggies/core/db";
import { payload } from "#lib/server/parse.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async () => ({ settings: await getSettings(env.DB) });

export const actions: Actions = {
	save: async ({ request }) => {
		const body = await payload(request);
		const values: Record<string, string> = {};
		for (const [key, value] of Object.entries(body)) {
			// Sync bookkeeping is written by the server only.
			if (!/^[a-z][a-z0-9_]{1,60}$/.test(key) || key.startsWith("youtube_")) continue;
			if (typeof value === "string" || typeof value === "number") values[key] = String(value).slice(0, 2000);
		}
		await setSettings(env.DB, values);
		return { message: "Settings saved.", settings: await getSettings(env.DB) };
	},
};
