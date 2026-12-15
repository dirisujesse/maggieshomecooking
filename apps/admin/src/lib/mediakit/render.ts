// Turns media kit assets into files in the browser: PNG and JPEG stills, and MP4 or WebM clips
// encoded with WebCodecs (through Mediabunny). Nothing is drawn on the server.
import type { KitData } from "./kit.ts";
import { Stage, type MotionSettings } from "./motion.ts";
import { FORMATS, frameOf, type Asset } from "./templates.ts";

export const FPS = 30;

const FONT_FACES = [
	'700 64px "Playfair Display"',
	'italic 600 64px "Playfair Display"',
	"500 32px Manrope",
	"600 32px Manrope",
	"700 32px Manrope",
	"800 32px Manrope",
];

/** The two typefaces the kit is set in, from Google Fonts. */
export const FONT_CSS =
	"https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=Playfair+Display:ital,wght@0,700;1,600&display=block";

function stylesheet(): Promise<void> {
	const existing = document.querySelector<HTMLLinkElement>(`link[href="${FONT_CSS}"]`);
	if (existing?.sheet) return Promise.resolve();
	const link = existing ?? Object.assign(document.createElement("link"), { rel: "stylesheet", href: FONT_CSS });
	const loaded = new Promise<void>((resolve) => {
		link.addEventListener("load", () => resolve(), { once: true });
		link.addEventListener("error", () => resolve(), { once: true });
	});
	if (!existing) document.head.appendChild(link);
	return loaded;
}

let fontsReady: Promise<boolean> | null = null;
/** Loads Playfair Display and Manrope; resolves false if they couldn't be fetched (fallback fonts are used). */
export function loadFonts(): Promise<boolean> {
	fontsReady ??= stylesheet()
		.then(() => Promise.all(FONT_FACES.map((f) => document.fonts.load(f, "Maggie’s 0123"))))
		.then((faces) => faces.every((list) => list.length > 0))
		.catch(() => false);
	return fontsReady;
}

export type Photo = HTMLImageElement;

/**
 * Loads the thumbnail photo through the studio, so the canvas can export it. YouTube and the
 * site's own /media/ pictures are allowed.
 */
export async function loadPhoto(url: string): Promise<Photo | null> {
	if (!url) return null;
	const img = new Image();
	img.decoding = "async";
	img.src = `/api/media-kit/image?src=${encodeURIComponent(url)}`;
	try {
		await img.decode();
		return img;
	} catch {
		return null;
	}
}

export interface DrawOptions {
	kit: KitData;
	photo: Photo | null;
	motion: MotionSettings;
	/** Seconds into the clip, or null for a still. */
	t: number | null;
	/** Fill behind a see-through overlay, e.g. green for green-screen video. */
	matte?: string;
}

/** Draws one frame of an asset onto a canvas of any size (the design is scaled to fit). */
export function drawAsset(canvas: HTMLCanvasElement | OffscreenCanvas, asset: Asset, o: DrawOptions): void {
	const f = frameOf(asset.format);
	const ctx = canvas.getContext("2d") as CanvasRenderingContext2D | null;
	if (!ctx) return;
	ctx.save();
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.clearRect(0, 0, canvas.width, canvas.height);
	ctx.scale(canvas.width / f.w, canvas.height / f.h);
	if (o.matte) {
		ctx.fillStyle = o.matte;
		ctx.fillRect(0, 0, f.w, f.h);
	}
	const stage = new Stage(ctx, o.t, o.motion);
	asset.template.draw({ ctx, kit: o.kit, f, item: asset.item, m: stage, photo: o.photo });
	ctx.restore();
}

export const sizeOf = (asset: Asset) => FORMATS[asset.format];

/** YouTube refuses thumbnails over 2 MB. */
export const YOUTUBE_THUMB_BYTES = 2 * 1024 * 1024;

export const isThumbnail = (asset: Asset) => asset.format === "thumb" || asset.format === "short-thumb";

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
	new Promise<Blob>((resolve, reject) =>
		canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn’t make the picture."))), type, quality),
	);

/**
 * Stills are PNG, so nothing is lost to compression. A thumbnail whose PNG would be over
 * YouTube's 2 MB limit (a full-bleed photo at 1080×1920 often is) comes out as a 95% JPEG instead.
 */
export async function renderStill(asset: Asset, o: Omit<DrawOptions, "t">): Promise<Blob> {
	const { w, h } = sizeOf(asset);
	const canvas = document.createElement("canvas");
	canvas.width = w;
	canvas.height = h;
	drawAsset(canvas, asset, { ...o, t: null });
	const png = await toBlob(canvas, "image/png");
	if (!isThumbnail(asset) || png.size <= YOUTUBE_THUMB_BYTES) return png;
	return toBlob(canvas, "image/jpeg", 0.95);
}

export type VideoKind = "mp4" | "webm-alpha" | "mp4-green";

export const VIDEO_KINDS: Record<VideoKind, { label: string; help: string }> = {
	mp4: { label: "MP4", help: "Plays everywhere." },
	"webm-alpha": {
		label: "Transparent WebM",
		help: "Keeps the see-through background. Works in Premiere Pro, DaVinci Resolve and web players; not in iMovie or Final Cut.",
	},
	"mp4-green": { label: "Green-screen MP4", help: "A green background to key out in any editor, e.g. CapCut, iMovie or Final Cut." },
};

export const GREEN = "#00B140";

/** Which kind of clip an asset gets: overlays keep their transparency unless green screen is chosen. */
export function videoKindFor(asset: Asset, overlay: "webm-alpha" | "mp4-green"): VideoKind {
	return asset.template.transparent ? overlay : "mp4";
}

const supportCache = new Map<string, Promise<boolean>>();

/** Whether this browser can encode the clip. Safari and Firefox lack some encoders. */
export async function canMakeVideo(kind: VideoKind, format: Asset["format"]): Promise<boolean> {
	const { w, h } = FORMATS[format];
	const key = `${kind}:${w}x${h}`;
	let p = supportCache.get(key);
	if (!p) {
		p = (async () => {
			if (typeof VideoEncoder === "undefined") return false;
			const { canEncodeVideo, QUALITY_HIGH } = await import("mediabunny");
			return kind === "webm-alpha"
				? canEncodeVideo("vp9", { width: w, height: h, quality: QUALITY_HIGH, alpha: "keep" })
				: canEncodeVideo("avc", { width: w, height: h, quality: QUALITY_HIGH });
		})().catch(() => false);
		supportCache.set(key, p);
	}
	return p;
}

/**
 * Renders the asset's animation to a clip, reporting progress from 0 to 1. Some computers' video
 * chips refuse a size or setting, so a failed clip is made again with the browser's own encoder.
 */
export async function renderVideo(
	asset: Asset,
	o: Omit<DrawOptions, "t" | "matte">,
	kind: VideoKind,
	onProgress: (p: number) => void = () => {},
	signal?: AbortSignal,
): Promise<Blob> {
	try {
		return await encodeClip(asset, o, kind, onProgress, signal, "no-preference");
	} catch (e) {
		if ((e as Error).name === "AbortError") throw e;
		console.warn("Video encoding failed, trying the software encoder", e);
		try {
			return await encodeClip(asset, o, kind, onProgress, signal, "prefer-software");
		} catch (e2) {
			throw new Error(describeFailure(e2));
		}
	}
}

function describeFailure(e: unknown): string {
	const message = e instanceof Error ? e.message : String(e);
	return message ? `the browser’s video encoder stopped (${message.slice(0, 160)})` : "the browser’s video encoder stopped";
}

async function encodeClip(
	asset: Asset,
	o: Omit<DrawOptions, "t" | "matte">,
	kind: VideoKind,
	onProgress: (p: number) => void,
	signal: AbortSignal | undefined,
	hardwareAcceleration: "no-preference" | "prefer-software",
): Promise<Blob> {
	const { Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, CanvasSource, QUALITY_HIGH } = await import("mediabunny");
	const { w, h } = sizeOf(asset);
	const canvas = document.createElement("canvas");
	canvas.width = w;
	canvas.height = h;
	const webm = kind === "webm-alpha";
	const output = new Output({
		format: webm ? new WebMOutputFormat() : new Mp4OutputFormat({ fastStart: "in-memory" }),
		target: new BufferTarget(),
	});
	const source = new CanvasSource(
		canvas,
		webm
			? { codec: "vp9", quality: QUALITY_HIGH, alpha: "keep", hardwareAcceleration }
			: { codec: "avc", quality: QUALITY_HIGH, hardwareAcceleration },
	);
	output.addVideoTrack(source, { frameRate: FPS });
	await output.start();
	const frames = Math.max(1, Math.round(o.motion.duration * FPS));
	const matte = kind === "mp4-green" ? GREEN : asset.template.transparent && kind === "mp4" ? "#000000" : undefined;
	try {
		for (let i = 0; i < frames; i++) {
			if (signal?.aborted) throw new DOMException("Stopped", "AbortError");
			drawAsset(canvas, asset, { ...o, t: i / FPS, matte });
			await source.add(i / FPS, 1 / FPS);
			if (i % 5 === 0) onProgress(i / frames);
		}
		source.close();
		await output.finalize();
	} catch (e) {
		await output.cancel().catch(() => {});
		throw e;
	}
	onProgress(1);
	const buffer = (output.target as InstanceType<typeof BufferTarget>).buffer;
	if (!buffer) throw new Error("The video came out empty.");
	return new Blob([buffer], { type: webm ? "video/webm" : "video/mp4" });
}

export const extensionOf = (type: string) =>
	({ "image/png": "png", "image/jpeg": "jpg", "video/mp4": "mp4", "video/webm": "webm" })[type] ?? "bin";

export function download(blob: Blob, name: string): void {
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = name;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

// ——— A small zip writer (stored, not compressed: PNG, JPEG and video are compressed already) ———

const CRC_TABLE = (() => {
	const t = new Uint32Array(256);
	for (let n = 0; n < 256; n++) {
		let c = n;
		for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		t[n] = c >>> 0;
	}
	return t;
})();

function crc32(data: Uint8Array): number {
	let c = 0xffffffff;
	for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]!) & 0xff]! ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
}

/** Packs files into a .zip. */
export async function zip(files: { name: string; blob: Blob }[]): Promise<Blob> {
	const enc = new TextEncoder();
	const parts: (ArrayBuffer | Uint8Array)[] = [];
	const central: Uint8Array[] = [];
	let offset = 0;
	const now = new Date();
	const time = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
	const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
	for (const file of files) {
		const data = new Uint8Array(await file.blob.arrayBuffer());
		const name = enc.encode(file.name);
		const crc = crc32(data);
		const local = new DataView(new ArrayBuffer(30));
		local.setUint32(0, 0x04034b50, true);
		local.setUint16(4, 20, true);
		local.setUint16(6, 0x0800, true); // UTF-8 names
		local.setUint16(8, 0, true);
		local.setUint16(10, time, true);
		local.setUint16(12, date, true);
		local.setUint32(14, crc, true);
		local.setUint32(18, data.length, true);
		local.setUint32(22, data.length, true);
		local.setUint16(26, name.length, true);
		parts.push(local.buffer, name, data);
		const entry = new DataView(new ArrayBuffer(46));
		entry.setUint32(0, 0x02014b50, true);
		entry.setUint16(4, 20, true);
		entry.setUint16(6, 20, true);
		entry.setUint16(8, 0x0800, true);
		entry.setUint16(12, time, true);
		entry.setUint16(14, date, true);
		entry.setUint32(16, crc, true);
		entry.setUint32(20, data.length, true);
		entry.setUint32(24, data.length, true);
		entry.setUint16(28, name.length, true);
		entry.setUint32(42, offset, true);
		const head = new Uint8Array(46 + name.length);
		head.set(new Uint8Array(entry.buffer), 0);
		head.set(name, 46);
		central.push(head);
		offset += 30 + name.length + data.length;
	}
	const size = central.reduce((s, c) => s + c.length, 0);
	const end = new DataView(new ArrayBuffer(22));
	end.setUint32(0, 0x06054b50, true);
	end.setUint16(8, files.length, true);
	end.setUint16(10, files.length, true);
	end.setUint32(12, size, true);
	end.setUint32(16, offset, true);
	return new Blob([...parts, ...central, end.buffer] as BlobPart[], { type: "application/zip" });
}
