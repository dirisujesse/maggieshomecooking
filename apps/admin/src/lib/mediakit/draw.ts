// Drawing helpers for the media kit, matching the video kit templates: the red and kitchen
// grounds, gingham, index cards, pills, and text that fits its box.
export const RED = "#DC3727";
export const INK = "#231F20";
export const BLUSH = "#FFE1D6";
export const WHITE = "#FFFFFF";

export const SERIF = `"Playfair Display", Georgia, "Times New Roman", serif`;
export const SANS = `Manrope, "Helvetica Neue", Arial, sans-serif`;

export type Ctx = CanvasRenderingContext2D;

export interface Font {
	serif?: boolean;
	weight: number;
	size: number;
	italic?: boolean;
	/** Letter spacing in em. The kit's small capitals use 0.22. */
	tracking?: number;
}

export function setFont(ctx: Ctx, f: Font): void {
	ctx.font = `${f.italic ? "italic " : ""}${f.weight} ${f.size}px ${f.serif ? SERIF : SANS}`;
	if ("letterSpacing" in ctx) ctx.letterSpacing = `${((f.tracking ?? 0) * f.size).toFixed(2)}px`;
}

/** The kit's small capitals: Manrope ExtraBold with wide spacing. */
export const caps = (size: number): Font => ({ weight: 800, size, tracking: 0.22 });

/** Splits text into lines no wider than `max`. A word longer than the line keeps its own line. */
export function wrap(ctx: Ctx, text: string, max: number): string[] {
	const lines: string[] = [];
	for (const para of text.split("\n")) {
		let line = "";
		for (const word of para.split(/\s+/).filter(Boolean)) {
			const next = line ? `${line} ${word}` : word;
			if (line && ctx.measureText(next).width > max) {
				lines.push(line);
				line = word;
			} else line = next;
		}
		if (line) lines.push(line);
	}
	return lines;
}

export interface Block {
	lines: string[];
	font: Font;
	/** Distance between baselines. */
	lineHeight: number;
	width: number;
	/** From the top of the first line to the bottom of the last. */
	height: number;
}

/**
 * Sets text at the template's size, stepping down (to `min`) until it fits `width` in at most
 * `maxLines` lines. Below `min` it keeps wrapping and grows taller instead.
 */
export function fit(ctx: Ctx, text: string, font: Font, o: { width: number; maxLines: number; min?: number; leading?: number }): Block {
	const leading = o.leading ?? 1.18;
	const min = o.min ?? font.size * 0.55;
	let size = font.size;
	let lines: string[] = [];
	const widest = () => Math.max(0, ...lines.map((l) => ctx.measureText(l).width));
	for (;;) {
		setFont(ctx, { ...font, size });
		lines = wrap(ctx, text, o.width);
		if ((lines.length <= o.maxLines && widest() <= o.width) || size <= min) break;
		size = Math.max(min, size - Math.max(1, size * 0.04));
	}
	const f = { ...font, size };
	return { lines, font: f, lineHeight: size * leading, width: widest(), height: size * (BOX + leading * (lines.length - 1)) };
}

/**
 * The templates measure text by its line box, as Figma does: the box is 1.33 em tall and the
 * baseline sits 1.08 em below its top.
 */
export const BOX = 1.333;
export const ASCENT = 1.08;

/** Draws a block with the top of its first line box at `top`. */
export function draw(ctx: Ctx, b: Block, x: number, top: number, color: string, align: CanvasTextAlign = "left"): void {
	setFont(ctx, b.font);
	ctx.fillStyle = color;
	ctx.textAlign = align;
	ctx.textBaseline = "alphabetic";
	b.lines.forEach((line, i) => ctx.fillText(line, x, top + b.font.size * ASCENT + i * b.lineHeight));
}

/** Draws one line with its baseline at `y`. Returns its width. */
export function text(ctx: Ctx, s: string, x: number, y: number, font: Font, color: string, align: CanvasTextAlign = "left"): number {
	setFont(ctx, font);
	ctx.fillStyle = color;
	ctx.textAlign = align;
	ctx.textBaseline = "alphabetic";
	ctx.fillText(s, x, y);
	return ctx.measureText(s).width;
}

export function measure(ctx: Ctx, s: string, font: Font): number {
	setFont(ctx, font);
	return ctx.measureText(s).width;
}

/** A single line shrunk until it fits `max`. */
export function fitLine(ctx: Ctx, s: string, font: Font, max: number, min = font.size * 0.6): Font {
	let size = font.size;
	while (size > min && measure(ctx, s, { ...font, size }) > max) size -= 1;
	return { ...font, size };
}

export function shadow(ctx: Ctx, dy: number, std: number, alpha: number): void {
	ctx.shadowColor = `rgba(0, 0, 0, ${alpha})`;
	ctx.shadowBlur = std * 2;
	ctx.shadowOffsetX = 0;
	ctx.shadowOffsetY = dy;
}

export function noShadow(ctx: Ctx): void {
	ctx.shadowColor = "transparent";
	ctx.shadowBlur = 0;
	ctx.shadowOffsetY = 0;
}

export function rounded(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string): void {
	ctx.beginPath();
	ctx.roundRect(x, y, w, h, Math.min(r, h / 2, w / 2));
	ctx.fillStyle = fill;
	ctx.fill();
}

/** The red ground: #E84B36 → #C93424 corner to corner, with a soft coral glow. */
export function redGround(ctx: Ctx, x: number, y: number, w: number, h: number): void {
	ctx.save();
	ctx.beginPath();
	ctx.rect(x, y, w, h);
	ctx.clip();
	ctx.translate(x, y);
	ctx.scale(w, h);
	const g = ctx.createLinearGradient(0, 0, 1, 1);
	g.addColorStop(0, "#E84B36");
	g.addColorStop(1, "#C93424");
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, 1, 1);
	const glow = ctx.createRadialGradient(0.5, 0.55, 0, 0.5, 0.55, 0.6);
	glow.addColorStop(0, "rgba(247, 131, 109, 0.42)");
	glow.addColorStop(1, "rgba(247, 131, 109, 0)");
	ctx.fillStyle = glow;
	ctx.fillRect(0, 0, 1, 1);
	ctx.restore();
}

/** The kitchen ground: cream, #FBF5EE at the top to #F2E6D8 at the bottom. */
export function creamGround(ctx: Ctx, w: number, h: number): void {
	const g = ctx.createLinearGradient(0, 0, 0, h);
	g.addColorStop(0, "#FBF5EE");
	g.addColorStop(1, "#F2E6D8");
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, w, h);
}

/**
 * Gingham: white cloth with red stripes both ways at `alpha`, `cell` wide. `rows` horizontal
 * stripes start at the band's top, every other cell.
 */
export function gingham(ctx: Ctx, x: number, y: number, w: number, h: number, cell: number, alpha: number): void {
	ctx.save();
	ctx.beginPath();
	ctx.rect(x, y, w, h);
	ctx.clip();
	ctx.fillStyle = WHITE;
	ctx.fillRect(x, y, w, h);
	ctx.fillStyle = `rgba(220, 55, 39, ${alpha})`;
	for (let cx = x; cx < x + w; cx += cell * 2) ctx.fillRect(cx, y, cell, h);
	for (let cy = y; cy < y + h; cy += cell * 2) ctx.fillRect(x, cy, w, cell);
	ctx.restore();
}

/** The slim gingham strip along the bottom of the red cards. */
export function ginghamStrip(ctx: Ctx, w: number, h: number): void {
	const cell = w > h ? 14 : 18;
	gingham(ctx, 0, h - cell * 2, w, cell * 2, cell, 0.5);
}

/** The tablecloth bands at the top and bottom of the kitchen ground. */
export function kitchenBands(ctx: Ctx, w: number, h: number): void {
	const cell = w > h ? 32 : 40;
	gingham(ctx, 0, 0, w, cell * 3, cell, 0.42);
	gingham(ctx, 0, h - cell * 3, w, cell * 3, cell, 0.42);
}

export interface IndexCard {
	x: number;
	y: number;
	w: number;
	h: number;
	/** Text on the red tab, as it should read (the kit sets tabs in capitals). */
	tab: string;
	/** Where the tab sits. */
	tabAlign: "left" | "center";
	/** Distance from the card's top to the red rule; 0 for none. */
	rule: number;
	/** Ruled lines: the first one's distance from the top, and the gap. */
	lines?: { first: number; gap: number; count: number };
	shadowAlpha?: number;
}

/** The white index card with a red tab, a red rule and pale blue ruled lines. */
export function indexCard(ctx: Ctx, c: IndexCard): void {
	ctx.save();
	shadow(ctx, 14, 30, c.shadowAlpha ?? 0.3);
	rounded(ctx, c.x, c.y, c.w, c.h, 18, WHITE);
	noShadow(ctx);
	const inset = 40;
	if (c.rule) {
		ctx.fillStyle = "rgba(220, 55, 39, 0.7)";
		ctx.fillRect(c.x + inset, c.y + c.rule, c.w - inset * 2, 3);
	}
	if (c.lines) {
		ctx.fillStyle = "rgba(74, 144, 194, 0.13)";
		for (let i = 0; i < c.lines.count; i++) ctx.fillRect(c.x + inset, c.y + c.lines.first + i * c.lines.gap, c.w - inset * 2, 2);
	}
	const font = caps(22);
	const tw = measure(ctx, c.tab, font) + 80 - 0.22 * 22;
	const tx = c.tabAlign === "center" ? c.x + (c.w - tw) / 2 : c.x + inset;
	const ty = c.y - 34.1;
	rounded(ctx, tx, ty, tw, 68.2, 34.1, RED);
	text(ctx, c.tab, tx + 40, ty + 42.5, font, WHITE);
	ctx.restore();
}

/** Draws an image to cover a box, cropping what doesn't fit, like CSS object-fit: cover. */
/**
 * Draws a picture to fill the box, cropping what overflows. A picture taller than the box is
 * moved so its middle lands `focusY` of the way down, as far as it can go without a gap.
 */
export function cover(
	ctx: Ctx,
	img: CanvasImageSource & { width: number; height: number },
	x: number,
	y: number,
	w: number,
	h: number,
	focusY = 0.5,
): void {
	const iw = img.width;
	const ih = img.height;
	if (!iw || !ih) return;
	const scale = Math.max(w / iw, h / ih);
	const sw = w / scale;
	const sh = h / scale;
	const sy = Math.min(ih - sh, Math.max(0, ih / 2 - (focusY * h) / scale));
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = "high";
	ctx.drawImage(img, (iw - sw) / 2, sy, sw, sh, x, y, w, h);
}
