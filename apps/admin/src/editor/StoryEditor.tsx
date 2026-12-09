import { useState } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import type { Product } from "@maggies/core";
import { Dialog } from "../components/Dialog";
import { Icon } from "../components/Icon";
import { ProductBlock, Tip, VideoChapters } from "./extensions";

type Prompt = { kind: "link" | "image" | "product"; value: string; alt: string };

/**
 * The post body. Stored HTML keeps site-relative image paths (/media/…); here they are shown
 * from the website's origin so they load inside the studio.
 */
export function StoryEditor({
  html,
  onChange,
  siteBase,
  chapterCount,
  hasVideo,
  products,
}: {
  html: string;
  onChange: (html: string) => void;
  siteBase: string;
  chapterCount: number;
  hasVideo: boolean;
  products: Product[];
}) {
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const toEditor = (h: string) => h.replace(/(<img\b[^>]*\bsrc=")\/(?!\/)/g, `$1${siteBase}/`);
  const fromEditor = (h: string) => h.split(`src="${siteBase}/`).join('src="/');

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true } }),
        Image,
        Tip,
        VideoChapters.configure({ count: chapterCount, hasVideo }),
        ProductBlock.configure({ names: Object.fromEntries(products.map((p) => [p.slug, p.name])) }),
      ],
      content: toEditor(html),
      shouldRerenderOnTransaction: true,
      editorProps: { attributes: { class: "story__content", "aria-label": "Story", role: "textbox", "aria-multiline": "true" } },
      onUpdate: ({ editor }) => onChange(fromEditor(editor.isEmpty ? "" : editor.getHTML())),
    },
    // Rebuild only when the block labels change.
    [chapterCount, hasVideo, products.length],
  );

  if (!editor) return null;

  const hasChapters = () => {
    let found = false;
    editor.state.doc.descendants((node) => {
      if (node.type.name === "videoChapters") found = true;
      return !found;
    });
    return found;
  };

  const applyPrompt = () => {
    if (!prompt) return;
    const value = prompt.value.trim();
    const chain = editor.chain().focus();
    if (prompt.kind === "link") {
      if (!value) chain.extendMarkRange("link").unsetLink().run();
      else chain.extendMarkRange("link").setLink({ href: /^(https?:|mailto:|\/|#)/.test(value) ? value : `https://${value}` }).run();
    } else if (prompt.kind === "image" && value) {
      chain.setImage({ src: value, alt: prompt.alt.trim() }).run();
    } else if (prompt.kind === "product" && value) {
      chain.insertContent({ type: "productBlock", attrs: { slug: value } }).run();
    }
    setPrompt(null);
  };

  return (
    <section className="story" aria-label="Story">
      <div role="toolbar" aria-label="Formatting" className="story__toolbar">
        <ToolButton editor={editor} label="Bold" active={editor.isActive("bold")} onClick={(c) => c.toggleBold()}>
          <b>B</b>
        </ToolButton>
        <ToolButton editor={editor} label="Italic" active={editor.isActive("italic")} onClick={(c) => c.toggleItalic()}>
          <i>I</i>
        </ToolButton>
        <ToolButton
          editor={editor}
          label="Heading"
          active={editor.isActive("heading", { level: 2 })}
          onClick={(c) => c.toggleHeading({ level: 2 })}
        >
          <b>H2</b>
        </ToolButton>
        <ToolButton editor={editor} label="List" active={editor.isActive("bulletList")} onClick={(c) => c.toggleBulletList()}>
          <Icon name="list" />
        </ToolButton>
        <button
          type="button"
          className="story__tool"
          aria-label="Link"
          aria-pressed={editor.isActive("link")}
          onClick={() => setPrompt({ kind: "link", value: (editor.getAttributes("link").href as string) ?? "", alt: "" })}
        >
          <Icon name="link" />
        </button>
        <button type="button" className="story__tool" aria-label="Image" onClick={() => setPrompt({ kind: "image", value: "", alt: "" })}>
          <Icon name="image" />
        </button>
        <span className="story__divider" aria-hidden="true" />
        <button
          type="button"
          className="story__tool story__tool--text"
          onClick={() =>
            editor
              .chain()
              .focus()
              .insertContent({ type: "tip", content: [{ type: "paragraph" }] })
              .run()
          }
        >
          + Tip box
        </button>
        <button
          type="button"
          className="story__tool story__tool--text"
          disabled={hasChapters()}
          title={hasChapters() ? "This post already shows its chapters" : undefined}
          onClick={() => editor.chain().focus().insertContent({ type: "videoChapters" }).run()}
        >
          + Video chapters
        </button>
        <button
          type="button"
          className="story__tool story__tool--text"
          onClick={() => setPrompt({ kind: "product", value: products[0]?.slug ?? "", alt: "" })}
        >
          + Product
        </button>
      </div>
      <EditorContent editor={editor} />

      {prompt && (
        <Dialog
          title={prompt.kind === "link" ? "Link" : prompt.kind === "image" ? "Add a picture" : "Add a product"}
          onClose={() => setPrompt(null)}
          onSubmit={applyPrompt}
          submitLabel={prompt.kind === "link" ? "Save link" : "Add"}
        >
          {prompt.kind === "product" ? (
            products.length ? (
              <label className="label">
                Product
                <select className="select" value={prompt.value} onChange={(e) => setPrompt({ ...prompt, value: e.target.value })}>
                  {products.map((p) => (
                    <option key={p.id} value={p.slug}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p className="muted">Add a product in Shop &amp; orders first.</p>
            )
          ) : (
            <>
              <label className="label">
                {prompt.kind === "link" ? "Web address (leave empty to remove the link)" : "Picture address"}
                <input
                  className="input"
                  autoFocus
                  value={prompt.value}
                  placeholder={prompt.kind === "link" ? "https://" : "https:// or /media/…"}
                  onChange={(e) => setPrompt({ ...prompt, value: e.target.value })}
                />
              </label>
              {prompt.kind === "image" && (
                <label className="label">
                  Description for screen readers
                  <input className="input" value={prompt.alt} onChange={(e) => setPrompt({ ...prompt, alt: e.target.value })} />
                </label>
              )}
            </>
          )}
        </Dialog>
      )}
    </section>
  );
}

type Chain = ReturnType<Editor["chain"]>;

function ToolButton({
  editor,
  label,
  active,
  onClick,
  children,
}: {
  editor: Editor;
  label: string;
  active: boolean;
  onClick: (chain: Chain) => Chain;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className="story__tool"
      aria-label={label}
      aria-pressed={active}
      onClick={() => onClick(editor.chain().focus()).run()}
    >
      {children}
    </button>
  );
}
