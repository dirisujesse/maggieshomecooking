import { mergeAttributes, Node } from "@tiptap/core";

/**
 * The studio's own blocks. Each is stored as a small HTML marker that the website turns into
 * the matching design component (see apps/web/src/lib/body.ts), so the stored HTML stays plain.
 */

/** `<aside data-type="tip">` — "Maggie’s tip" box. */
export const Tip = Node.create({
  name: "tip",
  group: "block",
  content: "paragraph+",
  defining: true,
  parseHTML: () => [{ tag: 'aside[data-type="tip"]' }],
  renderHTML: ({ HTMLAttributes }) => ["aside", mergeAttributes(HTMLAttributes, { "data-type": "tip" }), 0],
});

function placeholder(icon: string, text: string): HTMLElement {
  const dom = document.createElement("div");
  dom.className = "story-block";
  dom.contentEditable = "false";
  dom.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>`;
  const label = document.createElement("span");
  label.textContent = text;
  dom.appendChild(label);
  return dom;
}

/** `<div data-type="video-chapters">` — replaced by the linked video's chapter list on the site. */
export const VideoChapters = Node.create<{ count: number; hasVideo: boolean }>({
  name: "videoChapters",
  group: "block",
  atom: true,
  draggable: true,
  addOptions: () => ({ count: 0, hasVideo: false }),
  parseHTML: () => [{ tag: 'div[data-type="video-chapters"]' }],
  renderHTML: () => ["div", { "data-type": "video-chapters" }],
  addNodeView() {
    const { count, hasVideo } = this.options;
    const text = !hasVideo
      ? "Video chapters · link a YouTube video to show them"
      : count
        ? `Video chapters · ${count} imported from the YouTube description`
        : "Video chapters · none in the YouTube description yet";
    return () => ({ dom: placeholder('<path d="M4 6h16M4 12h16M4 18h10"/>', text) });
  },
});

/** `<div data-type="product" data-slug="…">` — a product card from the shop. */
export const ProductBlock = Node.create<{ names: Record<string, string> }>({
  name: "productBlock",
  group: "block",
  atom: true,
  draggable: true,
  addOptions: () => ({ names: {} }),
  addAttributes: () => ({
    slug: {
      default: "",
      parseHTML: (el) => el.getAttribute("data-slug") ?? "",
      renderHTML: (attrs) => ({ "data-slug": attrs.slug as string }),
    },
  }),
  parseHTML: () => [{ tag: 'div[data-type="product"]' }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes({ "data-type": "product" }, HTMLAttributes)],
  addNodeView() {
    const names = this.options.names;
    return ({ node }) => {
      const slug = node.attrs.slug as string;
      return { dom: placeholder('<path d="M5 7h14l-1.5 12h-11zM9 7a3 3 0 0 1 6 0"/>', `From the shop · ${names[slug] ?? slug}`) };
    };
  },
});
