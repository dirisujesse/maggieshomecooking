import { slugify } from "@maggies/core";

/** Pictures the site can show. SVG is left out: it can carry scripts. */
export const IMAGE_TYPES: Record<string, string> = {
	"image/jpeg": "jpg",
	"image/png": "png",
	"image/webp": "webp",
	"image/gif": "gif",
	"image/avif": "avif",
};
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export interface MediaItem {
	key: string;
	url: string;
	name: string;
	alt: string;
	size: number;
	type: string;
	uploadedAt: string;
}

/** Uploads live under u/YYYY/MM/ and the website serves them at /media/u/…. */
export const mediaUrl = (key: string) => `/media/${key}`;

export function newKey(name: string, type: string, now = new Date()): string {
	const base = slugify(name.replace(/\.[a-z0-9]+$/i, "")).slice(0, 60) || "picture";
	const rand = crypto.randomUUID().slice(0, 8);
	const month = String(now.getUTCMonth() + 1).padStart(2, "0");
	return `u/${now.getUTCFullYear()}/${month}/${rand}-${base}.${IMAGE_TYPES[type]}`;
}

export function toItem(object: R2Object): MediaItem {
	return {
		key: object.key,
		url: mediaUrl(object.key),
		name: object.customMetadata?.name ?? object.key.split("/").pop() ?? object.key,
		alt: object.customMetadata?.alt ?? "",
		size: object.size,
		type: object.httpMetadata?.contentType ?? "",
		uploadedAt: object.uploaded.toISOString(),
	};
}

/** Checks and stores one picture. */
export async function storeUpload(bucket: R2Bucket, file: File, alt: string): Promise<MediaItem | { error: string }> {
	if (!IMAGE_TYPES[file.type]) return { error: "Upload a JPEG, PNG, WebP, GIF or AVIF picture." };
	if (file.size > MAX_UPLOAD_BYTES) return { error: "That picture is over 10 MB. Export a smaller copy and try again." };
	if (file.size === 0) return { error: "That file is empty." };
	const key = newKey(file.name, file.type);
	// R2 needs the length up front, and pictures are capped at 10 MB, so read the whole file.
	const object = await bucket.put(key, await file.arrayBuffer(), {
		httpMetadata: { contentType: file.type },
		customMetadata: { name: file.name.slice(0, 200), alt: alt.slice(0, 300) },
	});
	return toItem(object);
}
