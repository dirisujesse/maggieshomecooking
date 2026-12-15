// The media kit's templates, drawn on a canvas from a video's words. Each one follows the matching
// frame of the Maggie's video kit (the Figma templates), measured in that frame's own pixels, so
// the layouts, sizes and colours are the same; text is set from the kit and the layout grows or
// shrinks to fit it.
import { badge, logoRow, logoRowWidth, logoStack, mark, RED_LOGO, smile, shapeHeight } from "./brand.ts";
import {
	ASCENT,
	BLUSH,
	caps,
	cover,
	creamGround,
	draw,
	fit,
	fitLine,
	ginghamStrip,
	indexCard,
	INK,
	kitchenBands,
	measure,
	RED,
	redGround,
	rounded,
	shadow,
	text,
	WHITE,
	type Ctx,
	type Font,
} from "./draw.ts";
import { factsLine, type KitData } from "./kit.ts";
import type { Box, Stage } from "./motion.ts";

export const FORMATS = {
	"16x9": { w: 1920, h: 1080, label: "Video 16:9" },
	"9x16": { w: 1080, h: 1920, label: "Shorts 9:16" },
	thumb: { w: 1280, h: 720, label: "Thumbnail" },
	"short-thumb": { w: 1080, h: 1920, label: "Shorts thumbnail" },
	banner: { w: 2560, h: 1440, label: "Channel banner" },
} as const;
export type Format = keyof typeof FORMATS;

export interface Frame {
	format: Format;
	w: number;
	h: number;
	tall: boolean;
}

export const frameOf = (format: Format): Frame => ({ format, ...FORMATS[format], tall: format === "9x16" || format === "short-thumb" });

export type Repeat = "sections" | "tips" | "callouts";

export interface Ctx2 {
	ctx: Ctx;
	kit: KitData;
	f: Frame;
	/** Which section, tip or callout, for templates that repeat. */
	item: number;
	m: Stage;
	/** The thumbnail photo, when one has loaded. */
	photo: (CanvasImageSource & { width: number; height: number }) | null;
}

export interface Template {
	id: string;
	name: string;
	group: Group;
	help: string;
	formats: Format[];
	/** Drawn on a see-through ground, to lay over the video. */
	transparent: boolean;
	/** One asset per section, tip or callout. */
	repeat?: Repeat;
	/** Default clip length in seconds. */
	seconds: number;
	/** Why this template can't be made from the kit yet, if it can't. */
	needs?: (kit: KitData) => string | null;
	draw: (c: Ctx2) => void;
}

export const GROUPS = {
	art: "Thumbnails and channel art",
	open: "Openers and titles",
	chapters: "Chapters and tips",
	overlays: "Overlays",
	close: "Closing",
	grounds: "Backgrounds",
} as const;
export type Group = keyof typeof GROUPS;

// ——— Shared pieces ———

const pad2 = (n: number) => String(n).padStart(2, "0");

/** The big faint mark cropped off the edge, at the template's own place and opacity. */
function supergraphic(c: Ctx2, x: number, y: number, size: number, alpha = 0.1): void {
	const box = { x, y, w: size, h: size };
	c.m.backdrop(box, () => {
		c.ctx.save();
		c.ctx.globalAlpha *= alpha;
		mark(c.ctx, x, y, size, WHITE);
		c.ctx.restore();
	});
}

/** The red cards' ground: gradient, glow, the big mark and the gingham strip. */
function redCard(c: Ctx2, big: [number, number, number, number?] | null): void {
	redGround(c.ctx, 0, 0, c.f.w, c.f.h);
	if (big) supergraphic(c, big[0], big[1], big[2], big[3]);
	ginghamStrip(c.ctx, c.f.w, c.f.h);
}

const BIG_16 = [969.9, 31.7, 1180.3] as [number, number, number];
const BIG_9 = [309.9, 1011.6, 1100.3] as [number, number, number];

/** The small white logo in the top-left corner of the red cards. */
function cornerLogo(c: Ctx2, order: number): void {
	const [x, y, s] = c.f.tall ? [80, 230.1, 70] : [140, 110.1, 66];
	c.m.el(order, { x, y, w: logoRowWidth(s), h: s }, () => logoRow(c.ctx, x, y, s));
}

interface Piece {
	h: number;
	/** Space above this piece. */
	gap: number;
	draw: (top: number) => void;
	box?: (top: number) => Box;
}

/** Stacks pieces top to bottom, centred on `center`, each drawn as its own animated element. */
function stack(c: Ctx2, pieces: (Piece | null)[], center: number, x: number, w: number, first = 1): number {
	const list = pieces.filter((p): p is Piece => !!p);
	const total = list.reduce((sum, p, i) => sum + p.h + (i ? p.gap : 0), 0);
	let top = center - total / 2;
	list.forEach((p, i) => {
		if (i) top += p.gap;
		const t = top;
		c.m.el(first + i, p.box?.(t) ?? { x, y: t, w, h: p.h }, () => p.draw(t));
		top += p.h;
	});
	return center + total / 2;
}

const eyebrowPiece = (c: Ctx2, s: string, x: number, size: number, color: string, gap = 0, align: CanvasTextAlign = "left"): Piece | null =>
	s
		? {
				h: size * 1.375,
				gap,
				draw: (top) => text(c.ctx, s.toUpperCase(), x, top + size * ASCENT, caps(size), color, align),
			}
		: null;

function blockPiece(c: Ctx2, s: string, font: Font, o: { x: number; width: number; maxLines: number; leading: number; gap: number; color: string; align?: CanvasTextAlign }): Piece | null {
	if (!s) return null;
	const b = fit(c.ctx, s, font, { width: o.width, maxLines: o.maxLines, leading: o.leading });
	return { h: b.height, gap: o.gap, draw: (top) => draw(c.ctx, b, o.x, top, o.color, o.align) };
}

const smilePiece = (c: Ctx2, x: number, w: number, color: string, gap: number): Piece => ({
	h: shapeHeight("smile", w),
	gap,
	draw: (top) => smile(c.ctx, x, top, w, color),
	box: (top) => ({ x, y: top, w, h: shapeHeight("smile", w) }),
});

/** Outlined white pills in a row, wrapping onto a second row if they must. */
function tagsPiece(c: Ctx2, tags: string[], x: number, maxW: number, gap: number): Piece | null {
	if (!tags.length) return null;
	const [size, h] = c.f.tall ? [30, 62] : [28, 60];
	const font: Font = { weight: 700, size };
	const widths = tags.map((t) => measure(c.ctx, t, font) + 56);
	const rows: number[][] = [[]];
	let used = 0;
	widths.forEach((w, i) => {
		if (used && used + 16 + w > maxW) {
			rows.push([]);
			used = 0;
		}
		rows[rows.length - 1]!.push(i);
		used += (used ? 16 : 0) + w;
	});
	const height = rows.length * h + (rows.length - 1) * 16;
	return {
		h: height,
		gap,
		draw: (top) => {
			rows.forEach((row, r) => {
				let left = x;
				for (const i of row) {
					const y = top + r * (h + 16);
					c.ctx.beginPath();
					c.ctx.roundRect(left, y, widths[i]!, h, h / 2);
					c.ctx.strokeStyle = WHITE;
					c.ctx.lineWidth = 2.5;
					c.ctx.stroke();
					text(c.ctx, tags[i]!, left + 28, y + h / 2 + size * 0.36, font, WHITE);
					left += widths[i]! + 16;
				}
			});
		},
	};
}

const tagsOf = (kit: KitData) => [kit.prep && `Prep ${kit.prep}`, kit.cook && `Cook ${kit.cook}`, kit.serves && `Serves ${kit.serves}`].filter(Boolean) as string[];

/** "Recipe No. 01" from "12", "No. 12" or "Recipe 12"; plain "Recipe" when blank. */
function recipeTab(kit: KitData): string {
	const n = kit.recipeNumber.replace(/^(recipe\s*)?(no\.?\s*)?/i, "").trim();
	if (!n) return "RECIPE";
	return `RECIPE No. ${/^\d$/.test(n) ? pad2(Number(n)) : n.toUpperCase()}`;
}

const needsTitle = (kit: KitData) => (kit.title ? null : "Add a title");

// ——— Templates ———

const brandCard: Template = {
	id: "brand-card",
	name: "Brand card",
	group: "open",
	help: "The stacked logo on red. An opening sting or a hold frame.",
	formats: ["16x9", "9x16"],
	transparent: false,
	seconds: 3,
	draw(c) {
		redCard(c, null);
		const [x, y, w] = c.f.tall ? [190, 582.1, 700] : [680, 285.7, 560];
		c.m.el(0, { x, y, w, h: w * 0.909 }, () => logoStack(c.ctx, x, y, w));
	},
};

const titleCard: Template = {
	id: "title-card",
	name: "Title card",
	group: "open",
	help: "The recipe title on red, with the eyebrow, tagline and recipe facts.",
	formats: ["16x9", "9x16"],
	transparent: false,
	seconds: 5,
	needs: needsTitle,
	draw(c) {
		const { kit, f } = c;
		redCard(c, f.tall ? BIG_9 : BIG_16);
		cornerLogo(c, 0);
		const x = f.tall ? 80 : 140;
		const width = f.tall ? 900 : 1040;
		const t = f.tall
			? { eyebrow: 26, title: 128, smile: 127.3, sub: 42, center: 910 }
			: { eyebrow: 24, title: 150, smile: 137.1, sub: 40, center: 596 };
		stack(
			c,
			[
				eyebrowPiece(c, kit.eyebrow, x, t.eyebrow, BLUSH),
				blockPiece(c, kit.title, { serif: true, weight: 700, size: t.title }, { x, width, maxLines: 2, leading: 1.04, gap: 19, color: WHITE }),
				smilePiece(c, x, t.smile, WHITE, f.tall ? 32 : 37),
				blockPiece(c, kit.tagline, { weight: 600, size: t.sub }, { x, width, maxLines: 2, leading: 1.25, gap: 30, color: "rgba(255,255,255,0.9)" }),
				tagsPiece(c, tagsOf(kit), x, width, 44),
			],
			t.center,
			x,
			width,
		);
	},
};

const titleCardKitchen: Template = {
	id: "title-card-kitchen",
	name: "Title card, kitchen",
	group: "open",
	help: "The recipe title on an index card over the gingham tablecloth.",
	formats: ["16x9", "9x16"],
	transparent: false,
	seconds: 5,
	needs: needsTitle,
	draw(c) {
		const { ctx, kit, f } = c;
		creamGround(ctx, f.w, f.h);
		kitchenBands(ctx, f.w, f.h);
		const t = f.tall
			? { x: 70, w: 940, center: 870.6, logo: 58, rule: 140, eyebrowTop: 193.6, eyebrow: 24, title: 108, smile: 107.7, gaps: [28.1, 20.5, 26.4, 15.4], details: 28, bottom: 64.4, lines: 198 }
			: { x: 320, w: 1280, center: 563.5, logo: 54, rule: 136, eyebrowTop: 190.5, eyebrow: 22, title: 120, smile: 117.5, gaps: [30.1, 22.8, 26.5, 15.2], details: 26, bottom: 63.8, lines: 194 };
		const cx = f.w / 2;
		const width = t.w - 160;
		const title = fit(ctx, kit.title, { serif: true, weight: 700, size: t.title }, { width, maxLines: 2, leading: 1.04 });
		const sub = kit.tagline ? fit(ctx, kit.tagline, { serif: true, weight: 600, italic: true, size: 42 }, { width, maxLines: 2, leading: 1.2 }) : null;
		const facts = factsLine(kit);
		const smileH = shapeHeight("smile", t.smile);
		const eyebrowH = kit.eyebrow ? t.eyebrow * 1.375 + t.gaps[0]! : 0;
		const body =
			eyebrowH + title.height + t.gaps[1]! + smileH + (sub ? t.gaps[2]! + sub.height : 0) + (facts ? t.gaps[3]! + t.details * 1.375 : 0);
		const h = t.eyebrowTop + body + t.bottom;
		const y = t.center - h / 2;
		c.m.el(0, { x: t.x, y, w: t.w, h }, () => {
			indexCard(ctx, {
				x: t.x,
				y,
				w: t.w,
				h,
				tab: recipeTab(kit),
				tabAlign: "center",
				rule: t.rule,
				lines: { first: t.lines, gap: 58, count: Math.max(0, Math.floor((h - t.lines - 40) / 58) + 1) },
				shadowAlpha: 0.16,
			});
			const lw = logoRowWidth(t.logo);
			logoRow(ctx, cx - lw / 2, y + 56.1, t.logo, RED_LOGO);
		});
		stack(
			c,
			[
				eyebrowPiece(c, kit.eyebrow, cx, t.eyebrow, RED, 0, "center"),
				{ h: title.height, gap: kit.eyebrow ? t.gaps[0]! : 0, draw: (top) => draw(ctx, title, cx, top, INK, "center") },
				smilePiece(c, cx - t.smile / 2, t.smile, RED, t.gaps[1]!),
				sub ? { h: sub.height, gap: t.gaps[2]!, draw: (top) => draw(ctx, sub, cx, top, "rgba(35,31,32,0.75)", "center") } : null,
				facts
					? {
							h: t.details * 1.375,
							gap: t.gaps[3]!,
							draw: (top) => text(ctx, facts, cx, top + t.details * ASCENT, fitLine(ctx, facts, { weight: 600, size: t.details }, width), "rgba(35,31,32,0.55)", "center"),
						}
					: null,
			],
			y + t.eyebrowTop + body / 2,
			t.x,
			t.w,
		);
	},
};

const chapterCard: Template = {
	id: "chapter-card",
	name: "Chapter card",
	group: "chapters",
	help: "A full-screen break before each section.",
	formats: ["16x9", "9x16"],
	transparent: false,
	repeat: "sections",
	seconds: 4,
	needs: (kit) => (kit.sections.length ? null : "Add section titles"),
	draw(c) {
		const { kit, f, item } = c;
		redCard(c, f.tall ? BIG_9 : BIG_16);
		cornerLogo(c, 0);
		const x = f.tall ? 80 : 140;
		const width = f.tall ? 900 : 1000;
		stack(
			c,
			[
				eyebrowPiece(c, `Chapter ${pad2(item + 1)}`, x, f.tall ? 26 : 24, BLUSH),
				blockPiece(c, kit.sections[item] ?? "", { serif: true, weight: 700, size: f.tall ? 116 : 132 }, { x, width, maxLines: 3, leading: 1.04, gap: 18, color: WHITE }),
				smilePiece(c, x, f.tall ? 127.3 : 137.1, WHITE, f.tall ? 29 : 33),
			],
			f.tall ? 905 : 590.5,
			x,
			width,
		);
	},
};

const tipCard: Template = {
	id: "tip-card",
	name: "Tip card",
	group: "chapters",
	help: "One of Maggie's tips, in italic.",
	formats: ["16x9", "9x16"],
	transparent: false,
	repeat: "tips",
	seconds: 6,
	needs: (kit) => (kit.tips.length ? null : "Add a tip"),
	draw(c) {
		const { kit, f, item } = c;
		redCard(c, f.tall ? BIG_9 : BIG_16);
		cornerLogo(c, 0);
		const x = f.tall ? 80 : 140;
		const width = f.tall ? 850 : 880;
		stack(
			c,
			[
				eyebrowPiece(c, kit.hookLabel ? `${kit.hookLabel} tip` : "Tip", x, f.tall ? 26 : 24, BLUSH),
				blockPiece(c, kit.tips[item] ?? "", { serif: true, weight: 600, italic: true, size: f.tall ? 70 : 72 }, { x, width, maxLines: 5, leading: 1.24, gap: 19, color: WHITE }),
				smilePiece(c, x, f.tall ? 127.3 : 137.1, WHITE, 18),
			],
			f.tall ? 894 : 576,
			x,
			width,
		);
	},
};

const nameStrap: Template = {
	id: "name-strap",
	name: "Name strap",
	group: "overlays",
	help: "The speaker's name and role, for the lower left.",
	formats: ["16x9", "9x16"],
	transparent: true,
	seconds: 6,
	needs: (kit) => (kit.speakerName ? null : "Add the speaker's name"),
	draw(c) {
		const { ctx, kit, f } = c;
		const t = f.tall
			? { x: 56, y: 1272, h: 128, icon: 79.4, iconY: 24.4, tx: 133.4, name: 58, nameBase: 74.4, role: 22, roleBase: 111.6 }
			: { x: 120, y: 840, h: 120, icon: 74.4, iconY: 22.9, tx: 128.4, name: 54, nameBase: 70.1, role: 20, roleBase: 103.6 };
		const nameFont = fitLine(ctx, kit.speakerName, { serif: true, weight: 700, size: t.name }, 900);
		const role = kit.speakerRole.toUpperCase();
		const roleFont = fitLine(ctx, role, caps(t.role), 900);
		const w = t.tx + Math.max(measure(ctx, kit.speakerName, nameFont), role ? measure(ctx, role, roleFont) : 0) + 44;
		const nameBase = role ? t.nameBase : t.h / 2 + t.name * 0.34;
		c.m.el(0, { x: t.x, y: t.y, w, h: t.h }, () => {
			ctx.save();
			shadow(ctx, 10, 22, 0.3);
			rounded(ctx, t.x, t.y, w, t.h, 16, RED);
			ctx.restore();
			badge(ctx, t.x + 28, t.y + t.iconY, t.icon);
			text(ctx, kit.speakerName, t.x + t.tx, t.y + nameBase, nameFont, WHITE);
			if (role) text(ctx, role, t.x + t.tx + 2, t.y + t.roleBase, roleFont, BLUSH);
		});
	},
};

const chapterTag: Template = {
	id: "chapter-tag",
	name: "Chapter tag",
	group: "overlays",
	help: "A small chapter label for the top-left corner while that section plays.",
	formats: ["16x9", "9x16"],
	transparent: true,
	repeat: "sections",
	seconds: 5,
	needs: (kit) => (kit.sections.length ? null : "Add section titles"),
	draw(c) {
		const { ctx, kit, f, item } = c;
		const t = f.tall
			? { x: 48, y: 230, h: 80, nx: 26, num: 24, numBase: 52, title: 36.8, titleBase: 55.2 }
			: { x: 72, y: 64, h: 72, nx: 26, num: 21.6, numBase: 47, title: 33.12, titleBase: 49.98 };
		const numFont: Font = { weight: 800, size: t.num, tracking: 0.1 };
		const num = pad2(item + 1);
		const title = kit.sections[item] ?? "";
		const titleFont = fitLine(ctx, title, { serif: true, weight: 700, size: t.title }, f.tall ? 820 : 1300);
		const tx = t.nx + measure(ctx, num, numFont) + 17.9;
		const w = tx + measure(ctx, title, titleFont) + 30;
		c.m.el(0, { x: t.x, y: t.y, w, h: t.h }, () => {
			ctx.save();
			shadow(ctx, 6, 14, 0.25);
			rounded(ctx, t.x, t.y, w, t.h, 12, RED);
			ctx.restore();
			text(ctx, num, t.x + t.nx, t.y + t.numBase, numFont, BLUSH);
			text(ctx, title, t.x + tx, t.y + t.titleBase, titleFont, WHITE);
		});
	},
};

const callout: Template = {
	id: "callout",
	name: "Callout",
	group: "overlays",
	help: "A setting or timing, e.g. Air fryer · 150°C · 25 min, for the lower right.",
	formats: ["16x9", "9x16"],
	transparent: true,
	repeat: "callouts",
	seconds: 5,
	needs: (kit) => (kit.callouts.length ? null : "Add a callout"),
	draw(c) {
		const { ctx, kit, f, item } = c;
		const t = f.tall
			? { right: 1024, y: 1248, h: 112, icon: 69.5, iconY: 21.4, tx: 115.4, label: 20, labelBase: 44, value: 50, valueBase: 106.1 }
			: { right: 1800, y: 846, h: 104, icon: 64.5, iconY: 19.8, tx: 110.5, label: 18, labelBase: 41.2, value: 46, valueBase: 98.8 };
		const co = kit.callouts[item] ?? { label: "", value: "" };
		const label = co.label.toUpperCase();
		const valueFont = fitLine(ctx, co.value, { serif: true, weight: 700, size: t.value }, f.tall ? 720 : 1200);
		const w = t.tx + Math.max(label ? measure(ctx, label, caps(t.label)) : 0, measure(ctx, co.value, valueFont)) + 40;
		const x = t.right - w;
		const valueBase = label ? t.valueBase : t.h / 2 + t.value * 0.36;
		c.m.el(0, { x, y: t.y, w, h: t.h }, () => {
			ctx.save();
			shadow(ctx, 8, 18, 0.28);
			rounded(ctx, x, t.y, w, t.h, 18, RED);
			ctx.restore();
			badge(ctx, x + 22, t.y + t.iconY, t.icon);
			if (label) text(ctx, label, x + t.tx, t.y + t.labelBase, caps(t.label), BLUSH);
			text(ctx, co.value, x + t.tx, t.y + valueBase, valueFont, WHITE);
		});
	},
};

const ingredientsCard: Template = {
	id: "ingredients-card",
	name: "Ingredients card",
	group: "overlays",
	help: "The ingredients on an index card, two columns with smile bullets.",
	formats: ["16x9", "9x16"],
	transparent: true,
	seconds: 8,
	needs: (kit) => (kit.ingredients.length ? null : "Add ingredients"),
	draw(c) {
		const { ctx, kit, f } = c;
		const t = f.tall
			? { x: 52, w: 976, center: 615, title: 56, titleTop: 45.6, rule: 130, base: 167.7, line: 180, gap: 50, item: 29, col: 450 }
			: { x: 934, w: 876, center: 560, title: 52, titleTop: 46.3, rule: 130, base: 165, line: 176, gap: 46, item: 26, col: 400 };
		const items = kit.ingredients;
		const rows = Math.max(3, Math.ceil(items.length / 2));
		const h = t.line + (rows - 1) * t.gap + 40;
		const y = Math.max(f.tall ? 200 : 60, t.center - h / 2);
		const colW = t.col - 34 - 24;
		c.m.el(0, { x: t.x, y, w: t.w, h }, () => {
			indexCard(ctx, { x: t.x, y, w: t.w, h, tab: "INGREDIENTS", tabAlign: "left", rule: t.rule, lines: { first: t.line, gap: t.gap, count: rows } });
			text(ctx, "What you’ll need", t.x + 47, y + t.titleTop + t.title * ASCENT, { serif: true, weight: 700, size: t.title }, INK);
		});
		items.forEach((name, i) => {
			const col = i < rows ? 0 : 1;
			const row = col ? i - rows : i;
			const bx = t.x + 48 + col * t.col;
			const base = y + t.base + row * t.gap;
			c.m.el(1 + row * 0.35 + col * 0.15, { x: bx, y: base - t.item, w: t.col, h: t.item * 1.4 }, () => {
				smile(ctx, bx, base - 10.9, 21.5, RED);
				text(ctx, name, bx + 34, base, fitLine(ctx, name, { weight: 600, size: t.item }, colW, t.item * 0.7), INK);
			});
		});
	},
};

function ctaPill(c: Ctx2, label: string, withIcon: boolean): void {
	const { ctx, f } = c;
	const t = f.tall ? { y: 1216, h: 104, size: 42, icon: 68.6, iconY: 17.8, base: 68.6 } : { y: 834, h: 96, size: 40, icon: 63.4, iconY: 16.4, base: 63.4 };
	const font = fitLine(ctx, label, { weight: 700, size: t.size }, f.w - 360);
	const lw = measure(ctx, label, font);
	const arrow = f.tall ? 25.2 : 24;
	const lead = withIcon ? (f.tall ? 134.6 : 129.3) : 48;
	const w = withIcon ? lead + lw + 52 : lead + lw + 24 + arrow + 58 - (f.tall ? 0.5 : 0);
	const x = (f.w - w) / 2;
	c.m.el(0, { x, y: t.y, w, h: t.h }, () => {
		ctx.save();
		shadow(ctx, 8, 18, 0.28);
		rounded(ctx, x, t.y, w, t.h, t.h / 2, RED);
		ctx.restore();
		if (withIcon) badge(ctx, x + 40, t.y + t.iconY, t.icon);
		text(ctx, label, x + lead, t.y + t.base, font, WHITE);
		if (!withIcon) {
			const ax = x + lead + lw + 24;
			const top = t.y + (f.tall ? 36.9 : 33.6);
			const ah = f.tall ? 28.6 : 27.2;
			ctx.save();
			ctx.strokeStyle = WHITE;
			ctx.lineWidth = 5;
			ctx.lineCap = "round";
			ctx.lineJoin = "round";
			ctx.beginPath();
			ctx.moveTo(ax + arrow / 2, top);
			ctx.lineTo(ax + arrow / 2, top + ah * 0.97);
			ctx.moveTo(ax, top + ah * 0.53);
			ctx.lineTo(ax + arrow / 2, top + ah);
			ctx.lineTo(ax + arrow, top + ah * 0.53);
			ctx.stroke();
			ctx.restore();
		}
	});
}

const ctaSubscribe: Template = {
	id: "cta-subscribe",
	name: "Subscribe pill",
	group: "overlays",
	help: "A red call to subscribe, with the logo.",
	formats: ["16x9", "9x16"],
	transparent: true,
	seconds: 5,
	needs: (kit) => (kit.subscribeCta ? null : "Add the subscribe text"),
	draw: (c) => ctaPill(c, c.kit.subscribeCta, true),
};

const ctaRecipe: Template = {
	id: "cta-recipe",
	name: "Recipe pill",
	group: "overlays",
	help: "A red pill pointing down to the description.",
	formats: ["16x9", "9x16"],
	transparent: true,
	seconds: 5,
	needs: (kit) => (kit.recipeCta ? null : "Add the recipe text"),
	draw: (c) => ctaPill(c, c.kit.recipeCta, false),
};

const shortsHook: Template = {
	id: "shorts-hook",
	name: "Shorts hook",
	group: "overlays",
	help: "The index-card title panel for the top of a Short.",
	formats: ["9x16"],
	transparent: true,
	seconds: 4,
	needs: (kit) => (kit.hook || kit.title ? null : "Add a hook or title"),
	draw(c) {
		const { ctx, kit } = c;
		const words = kit.hook || kit.title;
		const b = fit(ctx, words, { serif: true, weight: 700, size: 76 }, { width: 780, maxLines: 3, leading: 1.14 });
		const first = 148.2;
		const h = first + (b.lines.length - 1) * b.lineHeight + 63 - (76 - b.font.size) * 0.6;
		const y = 300;
		c.m.el(0, { x: 70, y, w: 940, h }, () => {
			indexCard(ctx, { x: 70, y, w: 940, h, tab: (kit.hookLabel || "Maggie’s").toUpperCase(), tabAlign: "center", rule: 26 });
			ctx.fillStyle = "rgba(74, 144, 194, 0.13)";
			b.lines.forEach((_, i) => ctx.fillRect(110, y + first - 35.2 + i * b.lineHeight, 860, 2));
		});
		c.m.el(1, { x: 110, y: y + 60, w: 860, h: h - 60 }, () => draw(ctx, b, 540, y + first - b.font.size * ASCENT, INK, "center"));
	},
};

const logoBug: Template = {
	id: "logo-bug",
	name: "Logo bug",
	group: "overlays",
	help: "The corner watermark.",
	formats: ["16x9", "9x16"],
	transparent: true,
	seconds: 5,
	draw(c) {
		const [x, y, s] = c.f.tall ? [887.4, 140.1, 44] : [1701.9, 44.1, 48];
		c.m.el(0, { x, y, w: logoRowWidth(s), h: s }, () => {
			c.ctx.save();
			c.ctx.globalAlpha *= 0.92;
			logoRow(c.ctx, x, y, s);
			c.ctx.restore();
		});
	},
};

function endScreen(c: Ctx2, guide: boolean): void {
	const { ctx, kit } = c;
	redCard(c, [819.9, -58.2, 1240.3, 0.08]);
	c.m.el(0, { x: 120, y: 120.1, w: logoRowWidth(70), h: 70 }, () => logoRow(ctx, 120, 120.1, 70));
	const x = 120;
	let top = 290.2;
	const pieces: (Piece | null)[] = [
		blockPiece(c, kit.endTitle, { serif: true, weight: 700, size: 88 }, { x, width: 680, maxLines: 3, leading: 1.04, gap: 0, color: WHITE }),
		smilePiece(c, x, 117.5, WHITE, 16.8),
		blockPiece(c, kit.endLine, { serif: true, weight: 600, italic: true, size: 44 }, { x: x - 2, width: 720, maxLines: 2, leading: 1.2, gap: 27.6, color: BLUSH }),
		eyebrowPiece(c, "Cook along", x, 22, "rgba(255,255,255,0.8)", 70.5),
		blockPiece(c, kit.subscribeCta, { weight: 700, size: 38 }, { x, width: 760, maxLines: 2, leading: 1.25, gap: 9, color: WHITE }),
	];
	pieces.forEach((p, i) => {
		if (!p) return;
		top += i ? p.gap : 0;
		const t = top;
		c.m.el(1 + i, p.box?.(t) ?? { x, y: t, w: 720, h: p.h }, () => p.draw(t));
		top += p.h;
	});
	// Where YouTube's end-screen elements go.
	c.m.el(6, { x: 1080, y: 250, w: 740, h: 636 }, () => {
		ctx.save();
		ctx.fillStyle = "rgba(255,255,255,0.1)";
		ctx.strokeStyle = WHITE;
		ctx.lineWidth = 3;
		const box = (draw: () => void, dash: number[]) => {
			ctx.setLineDash(guide ? dash : []);
			draw();
			ctx.fill();
			ctx.stroke();
		};
		box(() => (ctx.beginPath(), ctx.roundRect(1080, 250, 720, 405, 16)), [14, 10]);
		box(() => (ctx.beginPath(), ctx.roundRect(1080, 695, 340, 191, 12)), [14, 10]);
		box(() => (ctx.beginPath(), ctx.arc(1560, 790, 82, 0, Math.PI * 2)), [10, 8]);
		ctx.setLineDash([]);
		ctx.restore();
		text(ctx, "Subscribe", 1666, 804.5, { weight: 600, size: 32 }, WHITE);
		if (guide) {
			text(ctx, "VIDEO: BEST FOR VIEWER", 1440, 463, { weight: 800, size: 22, tracking: 0.2 }, WHITE, "center");
			text(ctx, "VIDEO / PLAYLIST", 1250, 799.5, { weight: 800, size: 18, tracking: 0.2 }, WHITE, "center");
		}
	});
}

const endScreenT: Template = {
	id: "end-screen",
	name: "End screen",
	group: "close",
	help: "The last 5–20 seconds of a video. YouTube's end-screen elements go in the boxes on the right.",
	formats: ["16x9"],
	transparent: false,
	seconds: 20,
	draw: (c) => endScreen(c, false),
};

const endScreenGuide: Template = {
	id: "end-screen-guide",
	name: "End screen guide",
	group: "close",
	help: "The end screen with dashed, labelled boxes, to line up YouTube's elements in the editor.",
	formats: ["16x9"],
	transparent: false,
	seconds: 20,
	draw: (c) => endScreen(c, true),
};

const endCard: Template = {
	id: "end-card",
	name: "End card",
	group: "close",
	help: "The closing card for a Short.",
	formats: ["9x16"],
	transparent: false,
	seconds: 4,
	draw(c) {
		const { ctx, kit } = c;
		redCard(c, [359.9, -168.6, 1000.3]);
		const x = 90;
		const label = "Subscribe for more".toUpperCase();
		const font: Font = { weight: 800, size: 30, tracking: 0.16 };
		const bw = 55 + measure(ctx, label, font) + 50.2 - 4.8;
		stack(
			c,
			[
				blockPiece(c, kit.shortsEndTitle, { serif: true, weight: 700, size: 104 }, { x: x - 1, width: 820, maxLines: 3, leading: 1.04, gap: 0, color: WHITE }),
				smilePiece(c, x, 127.3, WHITE, 19.8),
				blockPiece(c, kit.shortsEndLine, { serif: true, weight: 600, italic: true, size: 50 }, { x: x - 2, width: 880, maxLines: 2, leading: 1.2, gap: 30, color: BLUSH }),
				{
					h: 100,
					gap: 69.6,
					box: (top) => ({ x, y: top, w: bw, h: 100 }),
					draw: (top) => {
						ctx.save();
						shadow(ctx, 6, 14, 0.2);
						rounded(ctx, x, top, bw, 100, 50, WHITE);
						ctx.restore();
						text(ctx, label, x + 55, top + 62.15, font, RED);
					},
				},
			],
			927.6,
			x,
			880,
			0,
		);
		c.m.el(5, { x, y: 1560.1, w: logoRowWidth(76), h: 76 }, () => logoRow(ctx, x, 1560.1, 76));
	},
};

/** The words for a thumbnail: the short thumbnail text, or the title. */
const thumbWords = (kit: KitData) => kit.thumbText || kit.title;
const needsThumbPhoto = (kit: KitData) => (!thumbWords(kit) ? "Add a title" : !kit.photoUrl ? "Add a photo under Thumbnail" : null);

/**
 * The photo filling a box, or grey until one is chosen. `focusY` is where the photo's middle
 * should land, as a share of the box's height, when the photo is tall enough to move.
 */
function photoFill(c: Ctx2, x: number, y: number, w: number, h: number, focusY = 0.5): void {
	c.m.el(0, { x, y, w, h }, () => {
		if (c.photo) cover(c.ctx, c.photo, x, y, w, h, focusY);
		else {
			c.ctx.fillStyle = "#8A8A8A";
			c.ctx.fillRect(x, y, w, h);
		}
	});
}

/**
 * The Shorts thumbnail, Maggie's default thumbnail: the food fills a 9:16 frame, under a red
 * panel that slants down to the left. Measured from the kit's thumbnail-short-9x16.svg.
 */
const thumbnailShort: Template = {
	id: "thumbnail-short",
	name: "Thumbnail, Shorts",
	group: "art",
	help: "1080×1920, the default thumbnail. Frame the food in the lower two thirds, and keep the title to 2–5 words that name the dish.",
	formats: ["short-thumb"],
	transparent: false,
	seconds: 4,
	needs: needsThumbPhoto,
	draw(c) {
		const { ctx, kit } = c;
		photoFill(c, 0, 0, 1080, 1920, 0.66);
		const panel = new Path2D("M0 0H1080V600L0 680Z");
		c.m.el(1, { x: 0, y: 0, w: 1080, h: 680 }, () => {
			ctx.save();
			shadow(ctx, 10, 30, 0.3);
			const fill = ctx.createLinearGradient(0, 0, 1080, 680);
			fill.addColorStop(0, "#E84B36");
			fill.addColorStop(1, "#C93424");
			ctx.fillStyle = fill;
			ctx.fill(panel);
			ctx.restore();
			ctx.save();
			ctx.clip(panel);
			supergraphic(c, 930 - 280, 300 - 280, 560);
			ctx.restore();
			ctx.save();
			ctx.strokeStyle = WHITE;
			ctx.lineWidth = 10;
			ctx.beginPath();
			ctx.moveTo(0, 680);
			ctx.lineTo(1080, 600);
			ctx.stroke();
			ctx.restore();
		});
		c.m.el(2, { x: 64, y: 64, w: logoRowWidth(60), h: 60 }, () => logoRow(ctx, 64, 64, 60));
		const eyebrow = kit.eyebrow.toUpperCase();
		if (eyebrow) {
			const font = fitLine(ctx, eyebrow, caps(28), 950);
			c.m.el(3, { x: 68, y: 186, w: 950, h: 28 * 1.375 }, () => text(ctx, eyebrow, 68, 186 + 28 * ASCENT, font, BLUSH));
		}
		const title = fit(ctx, thumbWords(kit), { serif: true, weight: 700, size: 108 }, { width: 950, maxLines: 2, leading: 1.02, min: 70 });
		const size = title.font.size;
		const lastBaseline = 226 + size * ASCENT + (title.lines.length - 1) * title.lineHeight;
		const descender = /[gjpqy]/.test(title.lines.at(-1) ?? "");
		const smileTop = lastBaseline + size * (descender ? 0.44 : 0.28);
		c.m.el(4, { x: 60, y: 226, w: Math.max(title.width, 140), h: smileTop + shapeHeight("smile", 140) - 226 }, () => {
			draw(ctx, title, 60, 226, WHITE);
			smile(ctx, 130 - 70, smileTop, 140, WHITE);
		});
	},
};

const thumbnailFull: Template = {
	id: "thumbnail-full",
	name: "Thumbnail, full photo",
	group: "art",
	help: "1280×720: the food fills the frame, with the title on a small red tag. Short thumbnail text keeps the tag small.",
	formats: ["thumb"],
	transparent: false,
	seconds: 4,
	needs: needsThumbPhoto,
	draw(c) {
		const { ctx, kit } = c;
		photoFill(c, 0, 0, 1280, 720);
		// A soft shade in the lower left so the tag sits well on bright photos.
		const shade = ctx.createLinearGradient(0, 720, 420, 360);
		shade.addColorStop(0, "rgba(30, 12, 8, 0.38)");
		shade.addColorStop(1, "rgba(30, 12, 8, 0)");
		ctx.fillStyle = shade;
		ctx.fillRect(0, 0, 1280, 720);
		// The white lock-up from the cards' corner, with a soft shadow so it reads on any photo.
		c.m.el(1, { x: 40, y: 40, w: logoRowWidth(44), h: 44 }, () => {
			ctx.save();
			shadow(ctx, 2, 10, 0.45);
			logoRow(ctx, 40, 40, 44);
			ctx.restore();
		});
		// Kept small on purpose: at most about 450 px wide and two lines, so the food stays the picture.
		const pad = 24;
		const title = fit(ctx, thumbWords(kit), { serif: true, weight: 700, size: 60 }, { width: 400, maxLines: 2, leading: 1.02, min: 34 });
		const eyebrow = kit.eyebrow.toUpperCase();
		const eyebrowFont = fitLine(ctx, eyebrow, caps(15), 400);
		const smileW = 64;
		const top = eyebrow ? 15 * 1.375 + 6 : 0;
		const h = pad + top + title.height + 6 + shapeHeight("smile", smileW) + pad - 6;
		const w = Math.max(title.width, eyebrow ? measure(ctx, eyebrow, eyebrowFont) : 0, smileW) + pad * 2;
		const x = 40;
		const y = 720 - 40 - h;
		c.m.el(2, { x, y, w, h }, () => {
			ctx.save();
			shadow(ctx, 10, 22, 0.35);
			rounded(ctx, x, y, w, h, 16, RED);
			ctx.restore();
			if (eyebrow) text(ctx, eyebrow, x + pad, y + pad + 15 * ASCENT - 3, eyebrowFont, BLUSH);
			draw(ctx, title, x + pad - 3, y + pad + top - 6, WHITE);
			smile(ctx, x + pad, y + pad + top + title.height + 1, smileW, WHITE);
		});
	},
};

const thumbnailPhoto: Template = {
	id: "thumbnail",
	name: "Thumbnail, photo and panel",
	group: "art",
	help: "1280×720: the photo takes two thirds, the title sits on a red panel on the right.",
	formats: ["thumb"],
	transparent: false,
	seconds: 4,
	needs: needsThumbPhoto,
	draw(c) {
		const { ctx, kit } = c;
		photoFill(c, 0, 0, 920, 720);
		// The panel's left edge runs from x 900 at the top to 820 at the bottom: about a third of the frame.
		const panel = new Path2D("M900 0H1280V720H820Z");
		ctx.save();
		ctx.clip(panel);
		redGround(ctx, 820, 0, 460, 720);
		supergraphic(c, 960, 300, 520);
		ctx.restore();
		ctx.save();
		ctx.strokeStyle = WHITE;
		ctx.lineWidth = 8;
		ctx.beginPath();
		ctx.moveTo(900, 0);
		ctx.lineTo(820, 720);
		ctx.stroke();
		ctx.restore();
		const x = 908;
		const width = 1280 - x - 40;
		const eyebrow = kit.eyebrow;
		stack(
			c,
			[
				eyebrow ? { h: 20 * 1.375, gap: 0, draw: (t: number) => text(ctx, eyebrow.toUpperCase(), x + 4, t + 20 * ASCENT, fitLine(ctx, eyebrow.toUpperCase(), caps(20), width), BLUSH) } : null,
				blockPiece(c, thumbWords(kit), { serif: true, weight: 700, size: 80 }, { x, width, maxLines: 4, leading: 1.02, gap: 8, color: WHITE }),
				smilePiece(c, x + 4, 96, WHITE, 8),
			],
			340,
			x,
			width,
		);
		c.m.el(5, { x: 1240 - logoRowWidth(40), y: 644, w: logoRowWidth(40), h: 40 }, () => logoRow(ctx, 1240 - logoRowWidth(40), 644, 40));
	},
};

const thumbnailPlain: Template = {
	id: "thumbnail-plain",
	name: "Thumbnail, plain",
	group: "art",
	help: "1280×720 with the title on red and no photo.",
	formats: ["thumb"],
	transparent: false,
	seconds: 4,
	needs: needsTitle,
	draw(c) {
		const { ctx, kit } = c;
		redCard(c, [739.9, 91.1, 760.2]);
		stack(
			c,
			[
				eyebrowPiece(c, kit.eyebrow, 80, 26, BLUSH),
				blockPiece(c, thumbWords(kit), { serif: true, weight: 700, size: 130 }, { x: 76, width: 1000, maxLines: 2, leading: 1.02, gap: 10, color: WHITE }),
				smilePiece(c, 80, 127.3, WHITE, 24),
			],
			300,
			80,
			1000,
		);
		c.m.el(5, { x: 80, y: 600.1, w: logoRowWidth(52), h: 52 }, () => logoRow(ctx, 80, 600.1, 52));
	},
};

const banner: Template = {
	id: "youtube-banner",
	name: "Channel banner",
	group: "art",
	help: "2560×1440. The logo stays inside the area every device shows.",
	formats: ["banner"],
	transparent: false,
	seconds: 4,
	draw(c) {
		redGround(c.ctx, 0, 0, 2560, 1440);
		supergraphic(c, 1579.8, -27.8, 1500.4, 0.09);
		supergraphic(c, -520.2, -27.8, 1500.4, 0.09);
		c.m.el(0, { x: 959.1, y: 625.3, w: 641.8, h: 190 }, () => logoRow(c.ctx, 959.1, 625.3, 190.1));
	},
};

const backgroundBold: Template = {
	id: "background-bold",
	name: "Red background",
	group: "grounds",
	help: "The plain red ground with the big mark and gingham strip.",
	formats: ["16x9", "9x16"],
	transparent: false,
	seconds: 8,
	draw: (c) => redCard(c, c.f.tall ? BIG_9 : BIG_16),
};

const backgroundKitchen: Template = {
	id: "background-kitchen",
	name: "Kitchen background",
	group: "grounds",
	help: "Cream with gingham tablecloth bands.",
	formats: ["16x9", "9x16"],
	transparent: false,
	seconds: 8,
	draw(c) {
		creamGround(c.ctx, c.f.w, c.f.h);
		kitchenBands(c.ctx, c.f.w, c.f.h);
	},
};

export const TEMPLATES: Template[] = [
	brandCard,
	titleCard,
	titleCardKitchen,
	chapterCard,
	tipCard,
	nameStrap,
	chapterTag,
	callout,
	ingredientsCard,
	ctaSubscribe,
	ctaRecipe,
	shortsHook,
	logoBug,
	endScreenT,
	endScreenGuide,
	endCard,
	thumbnailShort,
	thumbnailFull,
	thumbnailPhoto,
	thumbnailPlain,
	banner,
	backgroundBold,
	backgroundKitchen,
];

export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id);

/** One thing to make: a template, in one format, for one section, tip or callout. */
export interface Asset {
	key: string;
	template: Template;
	format: Format;
	item: number;
	/** e.g. "Chapter card · 02 Make the dough · 16:9". */
	label: string;
	/** A file name without extension, e.g. "granola-chapter-card-02-16x9". */
	file: string;
	missing: string | null;
}

const slug = (s: string) =>
	s
		.toLowerCase()
		.normalize("NFKD")
		.replace(/[^\w\s-]/g, "")
		.trim()
		.replace(/[\s_-]+/g, "-")
		.split("-")
		.reduce((out, word) => (out.length + word.length < 40 ? (out ? `${out}-${word}` : word) : out), "") || "maggies";

function itemName(kit: KitData, repeat: Repeat, i: number): string {
	if (repeat === "sections") return `${pad2(i + 1)} ${kit.sections[i]}`;
	if (repeat === "tips") return `Tip ${i + 1}`;
	const c = kit.callouts[i];
	return [c?.label, c?.value].filter(Boolean).join(" ");
}

/** Every asset the kit makes, in template order, for the chosen formats. */
export function assetsFor(kit: KitData, formats: Format[]): Asset[] {
	const base = slug(kit.title);
	const out: Asset[] = [];
	for (const t of TEMPLATES) {
		const missing = t.needs?.(kit) ?? null;
		const count = t.repeat ? Math.max(1, kit[t.repeat].length) : 1;
		for (const format of t.formats) {
			if (!formats.includes(format)) continue;
			for (let i = 0; i < count; i++) {
				const named = t.repeat && !missing ? itemName(kit, t.repeat, i) : "";
				const suffix = t.repeat && !missing ? `-${pad2(i + 1)}` : "";
				const tag = format === "thumb" || format === "short-thumb" || format === "banner" ? "" : ` · ${FORMATS[format].label.split(" ").pop()}`;
				out.push({
					key: `${t.id}:${format}:${i}`,
					template: t,
					format,
					item: i,
					label: `${t.name}${named ? ` · ${named}` : ""}${tag}`,
					file: `${base}-${t.id}${suffix}${format === "16x9" || format === "9x16" ? `-${format}` : ""}`,
					missing,
				});
			}
		}
	}
	return out;
}
