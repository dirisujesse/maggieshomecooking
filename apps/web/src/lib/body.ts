import type { Chapter, Product } from "@maggies/core";
import { formatNaira, formatTimestamp, sanitizeHtml } from "@maggies/core";
import { escapeHtml } from "@maggies/core/db";
import { ICONS } from "./icons";

const bulb = `<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS.bulb.body}</svg>`;

function chaptersHtml(chapters: Chapter[], hasVideo: boolean): string {
  if (!chapters.length) return "";
  const items = chapters
    .map((c) => {
      const time =
        c.at != null && hasVideo
          ? `<a href="#video" data-seek="${c.at}">${formatTimestamp(c.at)}</a>`
          : `<span aria-hidden="true">·</span>`;
      return `<li>${time}<span>${escapeHtml(c.title)}</span></li>`;
    })
    .join("");
  return `<h2>In the video</h2><ol class="chapters">${items}</ol>`;
}

function productHtml(product: Product | undefined): string {
  if (!product || product.status === "hidden") return "";
  const image = product.imageUrl
    ? `<img src="${escapeHtml(product.imageUrl)}" alt="" loading="lazy" />`
    : `<span>${escapeHtml(product.name)}</span>`;
  const price = product.status === "coming_soon" ? "Coming soon" : formatNaira(product.priceKobo);
  return `<a class="product-block" href="/shop/${escapeHtml(product.slug)}"><span class="product-block__image">${image}</span><span class="product-block__text"><span class="product-block__kicker">From the shop</span><strong>${escapeHtml(product.name)}</strong><span class="product-block__price">${escapeHtml(price)}</span></span></a>`;
}

/**
 * Renders a stored post body: the editor's custom blocks (video chapters, tip boxes and
 * products) become the components from the design.
 */
export function renderBody(
  bodyHtml: string,
  opts: { chapters: Chapter[]; hasVideo: boolean; products: Map<string, Product> },
): string {
  return sanitizeHtml(bodyHtml)
    .replace(/<div\b[^>]*data-type="video-chapters"[^>]*>\s*<\/div>/g, () => chaptersHtml(opts.chapters, opts.hasVideo))
    .replace(/<div\b([^>]*)data-type="product"([^>]*)>\s*<\/div>/g, (_, before: string, after: string) =>
      productHtml(opts.products.get(/data-slug="([^"]*)"/.exec(before + after)?.[1] ?? "")),
    )
    .replace(
      /<aside\b[^>]*data-type="tip"[^>]*>([\s\S]*?)<\/aside>/g,
      (_, inner: string) =>
        `<aside class="tip" aria-label="Maggie’s tip">${bulb}<div><strong>Maggie’s tip</strong>${inner}</div></aside>`,
    );
}

/** Product slugs referenced by a body's product blocks. */
export const productSlugs = (bodyHtml: string) =>
  [...bodyHtml.matchAll(/<div\b[^>]*data-type="product"[^>]*>/g)]
    .map((m) => /data-slug="([^"]*)"/.exec(m[0])?.[1])
    .filter((slug): slug is string => Boolean(slug));
