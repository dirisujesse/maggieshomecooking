import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { formatCount, formatShortDate, sourceLabel } from "@maggies/core";
import type { Collection, PostList } from "../api";
import { useApp, useLoad } from "../app-context";
import { Icon, SourceIcon } from "../components/Icon";
import { PostThumb } from "../components/PostThumb";
import { PostStatusChip } from "../components/StatusChip";
import { useYouTubeSync } from "./Overview";

const TABS = [
  { view: "all", label: "All posts" },
  { view: "youtube", label: "From YouTube" },
  { view: "custom", label: "Custom" },
  { view: "needs_recipe", label: "Needs a recipe" },
  { view: "scheduled", label: "Scheduled" },
] as const;

export function Posts() {
  const { me } = useApp();
  const [params, setParams] = useSearchParams();
  const view = params.get("view") ?? "all";
  const collection = params.get("collection") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const q = params.get("q") ?? "";
  const [search, setSearch] = useState(q);

  // Search as Maggie types, without a request per keystroke.
  useEffect(() => {
    if (search === q) return;
    const t = setTimeout(() => update({ q: search, page: "" }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const query = new URLSearchParams({ view, page: String(page) });
  if (q) query.set("q", q);
  if (collection) query.set("collection", collection);
  const { data, error, reload } = useLoad<PostList>(`/posts?${query}`);
  const { data: collections } = useLoad<Collection[]>("/collections");
  const { sync, syncing } = useYouTubeSync(reload);

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value && !(key === "view" && value === "all")) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: "q" in changes });
  }

  const tabHref = (v: string) => {
    const next = new URLSearchParams(params);
    next.delete("page");
    if (v === "all") next.delete("view");
    else next.set("view", v);
    const s = next.toString();
    return s ? `/posts?${s}` : "/posts";
  };

  const lastPage = data ? Math.max(1, Math.ceil(data.total / data.perPage)) : 1;

  return (
    <>
      <div className="page-head">
        <div className="page-head__titles">
          <h1 className="page-title">Posts</h1>
          <span className="page-sub">Every recipe and story on the site — from YouTube or written here.</span>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={sync} disabled={syncing}>
            <Icon name="sync" />
            {syncing ? "Importing…" : "Import from YouTube"}
          </button>
          <Link className="btn btn--primary" to="/posts/new">
            <Icon name="plus" strokeWidth={2.4} />
            New custom post
          </Link>
        </div>
      </div>

      <div className="tabs-bar">
        <nav className="tabs" aria-label="Post views">
          {TABS.map((tab) => (
            <Link key={tab.view} to={tabHref(tab.view)} aria-current={view === tab.view ? "page" : undefined}>
              {tab.label}
              {tab.view === "needs_recipe" && me?.counts.needsRecipe ? <span className="badge">{me.counts.needsRecipe}</span> : null}
            </Link>
          ))}
        </nav>
        <div className="filters">
          <label className="search">
            <Icon name="search" size={16} />
            <span className="visually-hidden">Search posts</span>
            <input
              className="input input--sm"
              type="search"
              placeholder="Search posts"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <label>
            <span className="visually-hidden">Collection</span>
            <select className="select select--sm" value={collection} onChange={(e) => update({ collection: e.target.value, page: "" })}>
              <option value="">All collections</option>
              {collections?.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <section className="panel" style={{ overflow: "hidden" }}>
        {error ? (
          <p className="empty error-text">{error}</p>
        ) : !data ? (
          <p className="loading">Loading…</p>
        ) : data.posts.length === 0 ? (
          <p className="empty">
            {q || collection ? "No posts match that search." : view === "needs_recipe" ? "Every video post has its recipe. Lovely." : "No posts here yet."}
          </p>
        ) : (
          <div className="table-wrap">
            <table className="ad-t" style={{ minWidth: 820 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: "40%" }}>
                    Post
                  </th>
                  <th scope="col">Source</th>
                  <th scope="col">Collection</th>
                  <th scope="col">Status</th>
                  <th scope="col">Date</th>
                  <th scope="col" className="right">
                    Views
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.posts.map((post) => (
                  <tr key={post.id}>
                    <th scope="row">
                      <span className="post-cell">
                        <PostThumb post={post} />
                        <Link to={`/posts/${post.id}`}>{post.title}</Link>
                      </span>
                    </th>
                    <td>
                      <span className="source">
                        <SourceIcon kind={post.video ? "video" : post.shorts.length ? "short" : "custom"} />
                        {sourceLabel(post)}
                      </span>
                    </td>
                    <td>{post.collection?.name ?? <span className="muted">—</span>}</td>
                    <td>
                      <PostStatusChip post={post} />
                    </td>
                    <td className="num">{formatShortDate(post.publishAt ?? post.createdAt)}</td>
                    <td className="num right">{post.viewCount ? formatCount(post.viewCount) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.total > 0 && (
          <div className="table-foot">
            <span className="muted">
              Showing {data.posts.length} of {data.total} post{data.total === 1 ? "" : "s"} · views are combined across the video and its
              Shorts
            </span>
            <span className="actions">
              <button type="button" className="btn btn--sm" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>
                Previous
              </button>
              <button type="button" className="btn btn--sm" disabled={page >= lastPage} onClick={() => update({ page: String(page + 1) })}>
                Next
              </button>
            </span>
          </div>
        )}
      </section>
    </>
  );
}
