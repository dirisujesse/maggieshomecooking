import type { MediaItem } from "#lib/server/media.ts";
import { notify } from "./toast.svelte.ts";

export const ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/avif";

/** Sends a picture to R2 and returns where the website serves it (/media/u/…), or null on failure. */
export async function uploadPicture(file: File, alt = ""): Promise<MediaItem | null> {
	const form = new FormData();
	form.set("file", file);
	form.set("alt", alt);
	try {
		const res = await fetch("/api/upload", { method: "POST", body: form });
		const data = (await res.json().catch(() => ({}))) as MediaItem & { message?: string };
		if (!res.ok) {
			notify(data.message ?? `Upload failed (${res.status}).`, "error");
			return null;
		}
		return data;
	} catch {
		notify("Couldn’t upload the picture. Check your connection and try again.", "error");
		return null;
	}
}
