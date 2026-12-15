// The logo and smile, drawn from the exact vector shapes in the Maggie's video kit templates.
import { SHAPES } from "./shapes.ts";

type ShapeName = keyof typeof SHAPES;
const cache = new Map<ShapeName, Path2D>();

function path(name: ShapeName): Path2D {
	let p = cache.get(name);
	if (!p) cache.set(name, (p = new Path2D(SHAPES[name].d)));
	return p;
}

/** Fills one of the kit's shapes so that its box starts at (x, y) and is `w` wide. */
export function shape(ctx: CanvasRenderingContext2D, name: ShapeName, x: number, y: number, w: number, color: string): void {
	const s = SHAPES[name];
	const k = w / s.w;
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(k, k);
	ctx.translate(-s.x, -s.y);
	ctx.fillStyle = color;
	ctx.fill(path(name));
	ctx.restore();
}

/** Height of a shape drawn `w` wide. */
export const shapeHeight = (name: ShapeName, w: number) => (w * SHAPES[name].h) / SHAPES[name].w;

/** The mark: a disc with the fork and smile cut out. */
export const mark = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) =>
	shape(ctx, "mark", x, y, size, color);

/** The smile underline, `w` wide. */
export const smile = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, color: string) => shape(ctx, "smile", x, y, w, color);

export interface LogoColors {
	mark: string;
	word: string;
}

export const WHITE_LOGO: LogoColors = { mark: "#FFFFFF", word: "#FFFFFF" };
export const RED_LOGO: LogoColors = { mark: "#DC3727", word: "#231F20" };

/**
 * The mark with the wordmark beside it, as in the corner of the red cards. `size` is the mark's
 * size; the lock-up is 3.38 × size wide.
 */
export function logoRow(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, colors: LogoColors = WHITE_LOGO): void {
	const k = size / 66;
	mark(ctx, x, y, size, colors.mark);
	shape(ctx, "wordmark", x + 79.2 * k, y + 4.6 * k, 143.7 * k, colors.word);
	shape(ctx, "homeCooking", x + 79.2 * k, y + 41 * k, 143.7 * k, colors.word);
}

export const logoRowWidth = (size: number) => (222.9 / 66) * size;

/** The stacked logo of the brand card, `w` wide with its top at `y`. It is 0.909 × w tall. */
export function logoStack(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, colors: LogoColors = WHITE_LOGO): void {
	const k = w / 560;
	mark(ctx, x + 158.7 * k, y, 242.7 * k, colors.mark);
	shape(ctx, "wordmark", x, y + 290.4 * k, 560 * k, colors.word);
	shape(ctx, "homeCooking", x, y + 432.3 * k, 560 * k, colors.word);
}

/** The white mark on a red disc, used on straps, callouts and pills. `size` is the mark's size. */
export function badge(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
	ctx.beginPath();
	ctx.arc(x + size / 2, y + size / 2, size * 0.493, 0, Math.PI * 2);
	ctx.fillStyle = "#DC3727";
	ctx.fill();
	mark(ctx, x, y, size, "#FFFFFF");
}
