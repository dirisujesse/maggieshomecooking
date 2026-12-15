import { error, json } from "@sveltejs/kit";
import { env } from "cloudflare:workers";
import { storeUpload } from "#lib/server/media.ts";
import type { RequestHandler } from "./$types";

/** Takes one picture from the editor, the product form or the media library and stores it in R2. */
export const POST: RequestHandler = async ({ request }) => {
	const form = await request.formData().catch(() => null);
	const file = form?.get("file");
	if (!(file instanceof File)) error(400, "Choose a picture to upload.");
	const alt = form?.get("alt");
	const result = await storeUpload(env.MEDIA, file, typeof alt === "string" ? alt.trim() : "");
	if ("error" in result) error(400, result.error);
	return json(result, { status: 201 });
};
