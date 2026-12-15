import { error, json } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import { storeKitAsset } from "#lib/server/media.ts";
import type { RequestHandler } from "./$types";

/** Saves a picture or clip made by the media kit into the media library. */
export const POST: RequestHandler = async ({ request }) => {
	const form = await request.formData().catch(() => null);
	const file = form?.get("file");
	if (!(file instanceof File)) error(400, "Nothing to save.");
	const field = (name: string) => {
		const v = form?.get(name);
		return typeof v === "string" ? v.trim() : "";
	};
	const result = await storeKitAsset(env.MEDIA, file, {
		name: field("name") || file.name,
		alt: field("alt"),
		template: field("template"),
		format: field("format"),
		motion: field("motion"),
		youtubeId: field("youtubeId"),
		kitId: field("kitId"),
		transparent: field("transparent") === "1",
	});
	if ("error" in result) error(400, result.error);
	return json(result, { status: 201 });
};
