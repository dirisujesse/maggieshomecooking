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

/** Clips made by the media kit. Uploads from people's devices stay pictures only. */
export const VIDEO_TYPES: Record<string, string> = {
	"video/mp4": "mp4",
	"video/webm": "webm",
};
export const MAX_VIDEO_BYTES = 80 * 1024 * 1024;

export interface MediaItem {
	key: string;
	url: string;
	name: string;
	alt: string;
	size: number;
	type: string;
	kind: "image" | "video";
	uploadedAt: string;
	/** "media-kit" for assets the media kit made; empty for uploads. */
	source: string;
	/** The media kit template and format, e.g. "title-card" and "16x9". */
	template: string;
	format: string;
	/** For media kit clips: "Rise", "Fade"…, or "Still". */
	motion: string;
	youtubeId: string;
	transparent: boolean;
}

/** Uploads live under u/YYYY/MM/ and the website serves them at /media/u/…. */
export const mediaUrl = (key: string) => `/media/${key}`;

export function newKey(name: string, type: string, now = new Date()): string {
	const base = slugify(name.replace(/\.[a-z0-9]+$/i, "")).slice(0, 60) || "picture";
	const rand = crypto.randomUUID().slice(0, 8);
	const month = String(now.getUTCMonth() + 1).padStart(2, "0");
	return `u/${now.getUTCFullYear()}/${month}/${rand}-${base}.${IMAGE_TYPES[type] ?? VIDEO_TYPES[type]}`;
}

export function toItem(object: R2Object): MediaItem {
	const meta = object.customMetadata ?? {};
	const type = object.httpMetadata?.contentType ?? "";
	return {
		key: object.key,
		url: mediaUrl(object.key),
		name: meta.name ?? object.key.split("/").pop() ?? object.key,
		alt: meta.alt ?? "",
		size: object.size,
		type,
		kind: type.startsWith("video/") ? "video" : "image",
		uploadedAt: object.uploaded.toISOString(),
		source: meta.source ?? "",
		template: meta.template ?? "",
		format: meta.format ?? "",
		motion: meta.motion ?? "",
		youtubeId: meta.youtubeId ?? "",
		transparent: meta.transparent === "1",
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

export interface KitAssetMeta {
	name: string;
	alt: string;
	template: string;
	format: string;
	motion: string;
	youtubeId: string;
	kitId: string;
	transparent: boolean;
}

/** Checks and stores a picture or clip made by the media kit, tagged so the library can show where it came from. */
export async function storeKitAsset(bucket: R2Bucket, file: File, meta: KitAssetMeta): Promise<MediaItem | { error: string }> {
	const isVideo = !!VIDEO_TYPES[file.type];
	if (!isVideo && !IMAGE_TYPES[file.type]) return { error: "The media kit saves PNG, JPEG, MP4 or WebM files." };
	if (file.size === 0) return { error: "That file is empty." };
	const max = isVideo ? MAX_VIDEO_BYTES : MAX_UPLOAD_BYTES;
	if (file.size > max) return { error: `That file is over ${max / 1024 / 1024} MB. Download it instead.` };
	const key = newKey(meta.name, file.type);
	const object = await bucket.put(key, await file.arrayBuffer(), {
		httpMetadata: { contentType: file.type },
		customMetadata: {
			name: meta.name.slice(0, 200),
			alt: meta.alt.slice(0, 300),
			source: "media-kit",
			template: meta.template.slice(0, 60),
			format: meta.format.slice(0, 20),
			motion: meta.motion.slice(0, 40),
			youtubeId: meta.youtubeId.slice(0, 20),
			kitId: meta.kitId.slice(0, 40),
			transparent: meta.transparent ? "1" : "0",
		},
	});
	return toItem(object);
}
