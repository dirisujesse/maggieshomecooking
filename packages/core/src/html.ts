/**
 * Post bodies are HTML written in the studio's editor. The editor only produces a small set of
 * tags, but the API accepts any string, so bodies are cleaned before they are stored.
 */
const ALLOWED_TAGS = new Set([
  "p", "br", "strong", "b", "em", "i", "u", "s", "a", "h2", "h3", "ul", "ol", "li", "blockquote",
  "img", "figure", "figcaption", "aside", "div", "span", "hr", "code",
]);
const ALLOWED_ATTRS = new Set(["href", "src", "alt", "title", "data-type", "data-slug", "target", "rel", "width", "height"]);

export function sanitizeHtml(html: string): string {
  return (
    html
      // Drop whole elements whose content must never render.
      .replace(/<(script|style|iframe|object|embed|template|noscript|svg|math)\b[\s\S]*?<\/\1\s*>/gi, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<\/?([a-zA-Z][a-zA-Z0-9-]*)\b([^>]*)>/g, (tag, name: string, attrs: string) => {
        const lower = name.toLowerCase();
        if (!ALLOWED_TAGS.has(lower)) return "";
        if (tag.startsWith("</")) return `</${lower}>`;
        const kept: string[] = [];
        for (const m of attrs.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*("([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
          const attr = m[1]!.toLowerCase();
          if (!ALLOWED_ATTRS.has(attr)) continue;
          const value = (m[3] ?? m[4] ?? m[5] ?? "").trim();
          if ((attr === "href" || attr === "src") && !/^(https?:|mailto:|\/|#)/i.test(value)) continue;
          kept.push(`${attr}="${value.replace(/"/g, "&quot;")}"`);
        }
        const selfClosing = lower === "br" || lower === "img" || lower === "hr";
        return `<${lower}${kept.length ? " " + kept.join(" ") : ""}${selfClosing ? " /" : ""}>`;
      })
  );
}
