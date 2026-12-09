import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useBlocker, useNavigate, useParams } from "react-router";
import {
  formatCount,
  formatDate,
  formatShortDate,
  relativeTime,
  slugify,
  type Collection,
  type PostStatus,
  type Product,
  type Recipe,
  type Video,
} from "@maggies/core";
import { api, type PostWithMedia, type SyncResult } from "../api";
import { useApp, useLoad } from "../app-context";
import { Dialog } from "../components/Dialog";
import { Icon, SourceIcon } from "../components/Icon";
import { PostStatusChip } from "../components/StatusChip";
import { emptyRecipe, RecipeFields, recipeOrNull } from "../editor/RecipeFields";
import { StoryEditor } from "../editor/StoryEditor";

interface Draft {
  title: string;
  slug: string;
  summary: string;
  bodyHtml: string;
  coverUrl: string;
  collectionSlug: string;
  status: PostStatus;
  publishAt: string;
  tags: string[];
  recipe: Recipe;
  sponsored: boolean;
  sponsorName: string;
}

/* Lagos is UTC+1 all year, so a datetime-local value maps to a fixed offset. */
const toLocalInput = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() + 3600_000).toISOString().slice(0, 16) : "");
const fromLocalInput = (value: string) => (value ? new Date(`${value}:00+01:00`).toISOString() : null);

function toDraft(post: PostWithMedia | null): Draft {
  return {
    title: post?.title ?? "",
    slug: post?.slug ?? "",
    summary: post?.summary ?? "",
    bodyHtml: post?.bodyHtml ?? "",
    coverUrl: post?.coverUrl ?? "",
    collectionSlug: post?.collectionSlug ?? "",
    status: post?.status ?? "draft",
    publishAt: toLocalInput(post?.publishAt ?? null),
    tags: post?.tags ?? [],
    recipe: post?.recipe ?? emptyRecipe(),
    sponsored: post?.sponsored ?? false,
    sponsorName: post?.sponsorName ?? "",
  };
}

function toInput(d: Draft) {
  return {
    title: d.title.trim(),
    slug: d.slug.trim(),
    summary: d.summary,
    bodyHtml: d.bodyHtml,
    coverUrl: d.coverUrl.trim() || null,
    collectionSlug: d.collectionSlug || null,
    status: d.status,
    publishAt: fromLocalInput(d.publishAt),
    tags: d.tags,
    recipe: recipeOrNull(d.recipe),
    sponsored: d.sponsored,
    sponsorName: d.sponsored ? d.sponsorName.trim() || null : null,
  };
}

export function Editor() {
  const { id } = useParams();
  const isNew = !id;
  const { data: loaded, error, setData: setPost } = useLoad<PostWithMedia>(id ? `/posts/${id}` : null);
  const post = isNew ? null : loaded;
  const { data: collections } = useLoad<Collection[]>("/collections");
  const { data: products } = useLoad<Product[]>("/products");

  if (error) return <p className="error-text">{error}</p>;
  if ((!isNew && !post) || !collections || !products) return <p className="loading">Loading…</p>;
  return <EditorForm key={post?.id ?? "new"} post={post} setPost={setPost} collections={collections} products={products} />;
}

function EditorForm({
  post,
  setPost,
  collections,
  products,
}: {
  post: PostWithMedia | null;
  setPost: (post: PostWithMedia) => void;
  collections: Collection[];
  products: Product[];
}) {
  const { notify, siteUrl, refreshMe } = useApp();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Draft>(() => toDraft(post));
  const [saved, setSaved] = useState<string>(() => JSON.stringify(toInput(toDraft(post))));
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState<string | null>(null);
  const [attaching, setAttaching] = useState(false);
  const [, tick] = useState(0);
  const leaving = useRef(false);

  const dirty = JSON.stringify(toInput(draft)) !== saved;
  const set = useCallback((changes: Partial<Draft>) => setDraft((d) => ({ ...d, ...changes })), []);
  const setBody = useCallback((bodyHtml: string) => setDraft((d) => ({ ...d, bodyHtml })), []);

  // Keep "Saved 2 minutes ago" current.
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  // Warn before leaving with unsaved changes.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !leaving.current && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (window.confirm("You have unsaved changes. Leave without saving?")) blocker.proceed();
    else blocker.reset();
  }, [blocker]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = async () => {
    const input = toInput(draft);
    if (!input.title) return notify("Give the post a title first.", "error");
    if (input.status === "scheduled" && !input.publishAt) return notify("Pick a publish date to schedule the post.", "error");
    setSaving(true);
    try {
      const result = post ? await api.put<PostWithMedia>(`/posts/${post.id}`, input) : await api.post<PostWithMedia>("/posts", input);
      const fresh = toDraft(result);
      setSaved(JSON.stringify(toInput(fresh)));
      setDraft(fresh);
      refreshMe();
      if (post) {
        setPost(result);
        notify(result.status === "published" ? "Post updated." : "Saved.");
      } else {
        notify("Post created.");
        leaving.current = true;
        navigate(`/posts/${result.id}`, { replace: true });
      }
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!post || !window.confirm(`Delete “${post.title}”? Its videos stay in the YouTube queue.`)) return;
    try {
      await api.del(`/posts/${post.id}`);
      leaving.current = true;
      refreshMe();
      notify("Post deleted.");
      navigate("/posts", { replace: true });
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };

  const changeMedia = async (request: Promise<PostWithMedia>, message: string) => {
    try {
      setPost(await request);
      refreshMe();
      notify(message);
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };

  const resync = async () => {
    try {
      await api.post<SyncResult>("/youtube/sync");
      if (post) setPost(await api.get<PostWithMedia>(`/posts/${post.id}`));
      notify("Synced with YouTube.");
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };

  const addTag = () => {
    const tag = (tagInput ?? "").trim().toLowerCase().slice(0, 40);
    if (tag && !draft.tags.includes(tag)) set({ tags: [...draft.tags, tag] });
    setTagInput(null);
  };

  const live = post && (post.status === "published" || (post.status === "scheduled" && post.publishAt && post.publishAt <= new Date().toISOString()));
  const siteBase = siteUrl("");
  const slug = draft.slug || slugify(draft.title) || "new-post";
  const host = siteBase.replace(/^https?:\/\//, "");
  const video = post?.video ?? null;

  return (
    <>
      <div className="page-head page-head--center">
        <div className="editor-head">
          <Link to="/posts" className="back-link">
            <Icon name="arrow-left" strokeWidth={2.2} />
            Posts
          </Link>
          <h1 className="page-title page-title--sm">{post ? "Edit post" : "New post"}</h1>
          {post && <PostStatusChip post={post} />}
          <span className="muted small">
            {saving ? "Saving…" : dirty ? "Unsaved changes" : post ? `Saved ${relativeTime(post.updatedAt)}` : "Not saved yet"}
          </span>
        </div>
        <div className="actions">
          {live ? (
            <a className="btn" href={siteUrl(`/blog/${post.slug}`)} target="_blank" rel="noreferrer">
              <Icon name="eye" />
              View on site
            </a>
          ) : null}
          <button type="button" className="btn btn--primary" onClick={save} disabled={saving || (!dirty && !!post)}>
            {post ? (post.status === "published" ? "Update post" : "Save post") : "Create post"}
          </button>
        </div>
      </div>

      <div className="row">
        <div className="grow editor-main">
          {video && (
            <section className="linked-video" aria-label="YouTube source">
              {video.thumbnailUrl && <img src={siteUrl(video.thumbnailUrl)} alt="" />}
              <div className="linked-video__text">
                <span className="kicker">
                  <SourceIcon kind="video" />
                  Linked YouTube video
                </span>
                <strong>{video.title}</strong>
                <span className="muted small">
                  Published {formatDate(video.publishedAt)} · {formatCount(video.viewCount)} views
                  {video.syncedAt ? ` · last synced ${relativeTime(video.syncedAt)}` : ""}
                </span>
              </div>
              <span className="actions">
                <button type="button" className="btn btn--sm" onClick={resync}>
                  <Icon name="sync" size={16} />
                  Re-sync
                </button>
                <button
                  type="button"
                  className="btn btn--sm btn--link"
                  onClick={() => changeMedia(api.del<PostWithMedia>(`/posts/${post!.id}/videos/${video.youtubeId}`), "Video unlinked.")}
                >
                  Unlink
                </button>
              </span>
            </section>
          )}

          <label className="label">
            Title
            <input className="input input--title" value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder="What’s cooking?" />
          </label>
          <label className="label">
            Summary
            <textarea className="textarea textarea--lg" rows={2} value={draft.summary} onChange={(e) => set({ summary: e.target.value })} />
          </label>

          <StoryEditor
            html={draft.bodyHtml}
            onChange={setBody}
            siteBase={siteBase}
            chapterCount={video?.chapters.length ?? 0}
            hasVideo={!!video}
            products={products}
          />

          <RecipeFields recipe={draft.recipe} onChange={(recipe) => set({ recipe })} hasVideo={!!video} />
        </div>

        <aside className="side editor-side">
          <section className="panel panel--side">
            <h2 className="panel-title panel-title--sm">Publishing</h2>
            <label className="label">
              Status
              <select className="select" value={draft.status} onChange={(e) => set({ status: e.target.value as PostStatus })}>
                <option value="published">Published</option>
                <option value="scheduled">Scheduled</option>
                <option value="draft">Draft</option>
              </select>
            </label>
            <label className="label">
              Publish date <span className="hint">Lagos time</span>
              <input className="input" type="datetime-local" value={draft.publishAt} onChange={(e) => set({ publishAt: e.target.value })} />
            </label>
            <label className="label">
              Collection
              <select className="select" value={draft.collectionSlug} onChange={(e) => set({ collectionSlug: e.target.value })}>
                <option value="">No collection</option>
                {collections.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="tag-list" aria-label="Tags">
              {draft.tags.map((tag) => (
                <span key={tag} className="tag">
                  {tag}
                  <button type="button" aria-label={`Remove tag ${tag}`} onClick={() => set({ tags: draft.tags.filter((t) => t !== tag) })}>
                    ×
                  </button>
                </span>
              ))}
              {tagInput === null ? (
                <button type="button" className="tag-add" onClick={() => setTagInput("")}>
                  + tag
                </button>
              ) : (
                <input
                  className="input input--tag"
                  aria-label="New tag"
                  autoFocus
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onBlur={addTag}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addTag();
                    }
                    if (e.key === "Escape") setTagInput(null);
                  }}
                />
              )}
            </div>
            {!video && (
              <label className="label">
                Cover picture
                <input className="input" value={draft.coverUrl} placeholder="https:// or /media/…" onChange={(e) => set({ coverUrl: e.target.value })} />
              </label>
            )}
            {post && (
              <button type="button" className="btn btn--link btn--danger delete-post" onClick={remove}>
                <Icon name="trash" size={16} />
                Delete post
              </button>
            )}
          </section>

          <section className="panel panel--side">
            <h2 className="panel-title panel-title--sm">Shorts in this post</h2>
            {post?.shorts.length ? (
              <ul className="short-list">
                {post.shorts.map((short) => (
                  <li key={short.youtubeId}>
                    {short.thumbnailUrl ? <img src={siteUrl(short.thumbnailUrl)} alt="" /> : <span className="short-list__thumb" />}
                    <span className="grow">
                      <strong>{short.title}</strong>
                      <br />
                      <span className="muted">
                        Short · {formatShortDate(short.publishedAt)} · {formatCount(short.viewCount)} views
                      </span>
                    </span>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Remove “${short.title}” from this post`}
                      onClick={() => changeMedia(api.del<PostWithMedia>(`/posts/${post.id}/videos/${short.youtubeId}`), "Short removed from the post.")}
                    >
                      <Icon name="close" size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <span className="muted small">{post ? "No Shorts yet." : "Save the post to attach Shorts."}</span>
            )}
            {post && (
              <button type="button" className="btn btn--link add-row" onClick={() => setAttaching(true)}>
                + Attach a Short
              </button>
            )}
          </section>

          <section className="panel panel--side">
            <div className="panel__head">
              <h2 className="panel-title panel-title--sm">Sponsored post</h2>
              <label className="check check--sm">
                <input type="checkbox" checked={draft.sponsored} onChange={(e) => set({ sponsored: e.target.checked })} />
                On
              </label>
            </div>
            <span className="muted small">Adds a “Made in partnership with …” banner and links the deal in Sponsorships.</span>
            {draft.sponsored && (
              <label className="label">
                Brand
                <input className="input" value={draft.sponsorName} onChange={(e) => set({ sponsorName: e.target.value })} />
              </label>
            )}
          </section>

          <section className="panel panel--side search-preview" aria-label="Search preview">
            <h2 className="panel-title panel-title--sm">Search preview</h2>
            <span className="search-preview__url">
              {host} › blog › {slug}
            </span>
            <span className="search-preview__title">{draft.title || "Untitled post"} | Maggie’s</span>
            <span className="search-preview__text">{draft.summary || "Add a summary — it’s what people see under the title in search results."}</span>
          </section>
        </aside>
      </div>

      {attaching && post && (
        <AttachShort
          onClose={() => setAttaching(false)}
          onAttach={(short) => {
            setAttaching(false);
            void changeMedia(api.post<PostWithMedia>(`/posts/${post.id}/videos`, { youtubeId: short.youtubeId }), "Short attached.");
          }}
        />
      )}
    </>
  );
}

function AttachShort({ onClose, onAttach }: { onClose: () => void; onAttach: (short: Video) => void }) {
  const { siteUrl } = useApp();
  const { data, error } = useLoad<Video[]>("/videos/shorts");
  const shorts = useMemo(() => data ?? [], [data]);
  return (
    <Dialog title="Attach a Short" onClose={onClose}>
      {error ? (
        <p className="error-text">{error}</p>
      ) : !data ? (
        <p className="muted">Loading…</p>
      ) : shorts.length ? (
        <ul className="short-list short-list--pick">
          {shorts.map((short) => (
            <li key={short.youtubeId}>
              {short.thumbnailUrl ? <img src={siteUrl(short.thumbnailUrl)} alt="" /> : <span className="short-list__thumb" />}
              <span className="grow">
                <strong>{short.title}</strong>
                <br />
                <span className="muted">
                  {formatShortDate(short.publishedAt)} · {formatCount(short.viewCount)} views
                </span>
              </span>
              <button type="button" className="btn btn--sm" onClick={() => onAttach(short)}>
                Attach
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Every Short is already in a post. New ones appear after a YouTube sync.</p>
      )}
    </Dialog>
  );
}
