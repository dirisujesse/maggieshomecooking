import { fail } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import { payload, str } from "#lib/server/parse.ts";
import { toItem } from "#lib/server/media.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url }) => {
	const cursor = url.searchParams.get("after") ?? undefined;
	const listed = await env.MEDIA.list({ prefix: "u/", limit: 500, cursor, include: ["httpMetadata", "customMetadata"] });
	const items = listed.objects.map(toItem).sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
	return { items, next: listed.truncated ? listed.cursor : null };
};

export const actions: Actions = {
	delete: async ({ request }) => {
		const key = str((await payload(request)).key, 300);
		if (!key?.startsWith("u/")) return fail(400, { error: "Choose a picture to delete." });
		await env.MEDIA.delete(key);
		return { message: "Picture deleted." };
	},
};
