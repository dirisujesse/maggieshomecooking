// Motion for the media kit: each template draws its pieces through a Stage, which moves them in
// (and optionally out) by the chosen preset. A still is a Stage with no time: everything in place.

export const PRESETS = {
	none: "No motion",
	fade: "Fade",
	rise: "Rise",
	pop: "Pop",
	slide: "Slide in",
	wipe: "Wipe",
} as const;
export type Preset = keyof typeof PRESETS;

export interface MotionSettings {
	preset: Preset;
	/** Seconds. */
	duration: number;
	/** Animate everything back out at the end; on for overlays, so they leave the video cleanly. */
	exit: boolean;
	/** Let the big background mark turn and drift slowly. */
	drift: boolean;
}

export interface Box {
	x: number;
	y: number;
	w: number;
	h: number;
}

const START = 0.2;
const STAGGER = 0.14;
const ENTER = 0.7;
const EXIT = 0.45;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const outCubic = (p: number) => 1 - (1 - p) ** 3;
const inCubic = (p: number) => p ** 3;
const outBack = (p: number) => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;

export class Stage {
	/** How far through the clip we are, 0–1; 0.5 for stills, so stills match the middle. */
	readonly progress: number;

	constructor(
		readonly ctx: CanvasRenderingContext2D,
		/** Seconds from the start, or null for a still. */
		readonly t: number | null,
		readonly motion: MotionSettings,
	) {
		this.progress = t === null ? 0.5 : clamp(t / motion.duration);
	}

	get still(): boolean {
		return this.t === null || this.motion.preset === "none";
	}

	/** 0 → 1 as piece `order` comes in, and back to 0 as it leaves. */
	amount(order: number): { enter: number; exit: number } {
		if (this.still || this.t === null) return { enter: 1, exit: 0 };
		const enter = clamp((this.t - START - order * STAGGER) / ENTER);
		const exit = this.motion.exit ? clamp((this.t - (this.motion.duration - EXIT - 0.05)) / EXIT) : 0;
		return { enter, exit };
	}

	/** Draws one piece of the design, moved according to the preset. */
	el(order: number, box: Box, draw: () => void): void {
		const { enter, exit } = this.amount(order);
		if (enter <= 0 || exit >= 1) return;
		if (enter >= 1 && exit <= 0) {
			draw();
			return;
		}
		const ctx = this.ctx;
		const p = outCubic(enter);
		const q = inCubic(exit);
		ctx.save();
		const cx = box.x + box.w / 2;
		const cy = box.y + box.h / 2;
		switch (this.motion.preset) {
			case "fade":
				ctx.globalAlpha *= p * (1 - q);
				break;
			case "rise": {
				const d = Math.min(70, Math.max(28, box.h * 0.35));
				ctx.globalAlpha *= p * (1 - q);
				ctx.translate(0, (1 - p) * d - q * d * 0.5);
				break;
			}
			case "pop": {
				const s = 0.82 + 0.18 * outBack(enter) - q * 0.12;
				ctx.globalAlpha *= clamp(enter * 2.5) * (1 - q);
				ctx.translate(cx, cy);
				ctx.scale(s, s);
				ctx.translate(-cx, -cy);
				break;
			}
			case "slide":
				ctx.globalAlpha *= p * (1 - q);
				ctx.translate(-(1 - p) * 90 - q * 60, 0);
				break;
			case "wipe": {
				const pad = Math.max(24, box.h * 0.4);
				const from = box.x - pad;
				const width = box.w + pad * 2;
				ctx.beginPath();
				ctx.rect(from + width * q, box.y - pad, width * (p - q), box.h + pad * 2);
				ctx.clip();
				break;
			}
		}
		draw();
		ctx.restore();
	}

	/**
	 * Draws the background mark: still for stills, otherwise fading in and slowly turning and
	 * drifting over the clip when drift is on.
	 */
	backdrop(box: Box, draw: () => void): void {
		const ctx = this.ctx;
		if (this.t === null || !this.motion.drift || this.motion.preset === "none") {
			draw();
			return;
		}
		const k = this.progress - 0.5;
		const cx = box.x + box.w / 2;
		const cy = box.y + box.h / 2;
		ctx.save();
		ctx.globalAlpha *= clamp(this.t / 0.8);
		ctx.translate(cx, cy - k * 36);
		ctx.rotate(k * 0.07);
		ctx.scale(1 + k * 0.05, 1 + k * 0.05);
		ctx.translate(-cx, -cy);
		draw();
		ctx.restore();
	}
}
