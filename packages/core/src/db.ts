/**
 * Data access for the shared D1 database. Used by the website (read + public forms)
 * and by the admin studio's API (everything else).
 */
import type {
  Collection,
  Deal,
  DealStage,
  Order,
  Post,
  PostStatus,
  PostWithMedia,
  Product,
  ProductCategory,
  ProductStatus,
  RatingSummary,
  Recipe,
  Settings,
  Supporter,
  Video,
  VideoKind,
} from "./types";
import { slugify } from "./format";

type Row = Record<string, unknown>;

const json = <T>(value: unknown, fallback: T): T => {
  if (typeof value !== "string" || value === "") return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};
const str = (v: unknown) => (v == null ? null : String(v));
const num = (v: unknown) => (v == null ? null : Number(v));
const bool = (v: unknown) => Number(v) === 1;

export const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
const nowIso = () => new Date().toISOString();

/* ------------------------------------------------------------------ mappers */

export function toCollection(r: Row): Collection {
  return {
    slug: String(r.slug),
    name: String(r.name),
    shortName: String(r.short_name || r.name),
    description: String(r.description ?? ""),
    tone: (r.tone as Collection["tone"]) ?? "neutral",
    theme: (r.theme as Collection["theme"]) ?? "plain",
    icon: String(r.icon ?? "pot"),
    featured: bool(r.featured),
    sortOrder: Number(r.sort_order ?? 0),
    startsOn: str(r.starts_on),
    endsOn: str(r.ends_on),
  };
}

export function toVideo(r: Row): Video {
  return {
    youtubeId: String(r.youtube_id),
    kind: r.kind as Video["kind"],
    title: String(r.title),
    description: String(r.description ?? ""),
    publishedAt: String(r.published_at),
    thumbnailUrl: str(r.thumbnail_url),
    viewCount: Number(r.view_count ?? 0),
    durationSeconds: Number(r.duration_seconds ?? 0),
    chapters: json(r.chapters, []),
    postId: str(r.post_id),
    syncedAt: str(r.synced_at),
  };
}

export function toPost(r: Row): Post {
  return {
    id: String(r.id),
    slug: String(r.slug),
    title: String(r.title),
    summary: String(r.summary ?? ""),
    bodyHtml: String(r.body_html ?? ""),
    coverUrl: str(r.cover_url),
    coverLabel: str(r.cover_label),
    collectionSlug: str(r.collection_slug),
    status: r.status as PostStatus,
    publishAt: str(r.publish_at),
    tags: json(r.tags, []),
    recipe: json<Recipe | null>(r.recipe, null),
    featured: bool(r.featured),
    sponsored: bool(r.sponsored),
    sponsorName: str(r.sponsor_name),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function toProduct(r: Row): Product {
  return {
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    category: r.category as ProductCategory,
    description: String(r.description ?? ""),
    priceKobo: num(r.price_kobo),
    stock: num(r.stock),
    status: r.status as ProductStatus,
    imageUrl: str(r.image_url),
    options: json(r.options, []),
    badge: str(r.badge),
    featured: bool(r.featured),
    sortOrder: Number(r.sort_order ?? 0),
    ...(r.waitlist_count != null ? { waitlistCount: Number(r.waitlist_count) } : {}),
  };
}

export function toOrder(r: Row): Order {
  return {
    id: String(r.id),
    number: Number(r.number),
    items: json(r.items, []),
    totalKobo: Number(r.total_kobo),
    status: r.status as Order["status"],
    customerName: str(r.customer_name),
    customerEmail: str(r.customer_email),
    createdAt: String(r.created_at),
  };
}

export function toDeal(r: Row): Deal {
  return {
    id: String(r.id),
    brand: String(r.brand),
    product: str(r.product),
    contactName: str(r.contact_name),
    email: str(r.email),
    format: String(r.format),
    budget: str(r.budget),
    publishDate: str(r.publish_date),
    message: String(r.message ?? ""),
    stage: r.stage as DealStage,
    valueKobo: num(r.value_kobo),
    filmDate: str(r.film_date),
    notes: String(r.notes ?? ""),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function toSupporter(r: Row): Supporter {
  return {
    id: String(r.id),
    name: String(r.name),
    email: str(r.email),
    tier: r.tier as Supporter["tier"],
    amountKobo: Number(r.amount_kobo),
    creditName: str(r.credit_name),
    active: bool(r.active),
    createdAt: String(r.created_at),
  };
}

/* ------------------------------------------------------------------ settings */

export async function getSettings(db: D1Database): Promise<Settings> {
  const { results } = await db.prepare("SELECT key, value FROM settings").all<{ key: string; value: string }>();
  return Object.fromEntries(results.map((r) => [r.key, r.value]));
}

export async function setSettings(db: D1Database, values: Settings): Promise<void> {
  const stmt = db.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  );
  const entries = Object.entries(values);
  if (entries.length) await db.batch(entries.map(([k, v]) => stmt.bind(k, v)));
}

/* ------------------------------------------------------------------ collections */

export async function listCollections(db: D1Database): Promise<Collection[]> {
  const { results } = await db.prepare("SELECT * FROM collections ORDER BY sort_order, name").all<Row>();
  return results.map(toCollection);
}

/* ------------------------------------------------------------------ posts */

/** SQL that is true for posts visible on the website: published, or scheduled and due. */
export const LIVE_POST_SQL = "(p.status = 'published' OR (p.status = 'scheduled' AND p.publish_at <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')))";

async function attachMedia(db: D1Database, posts: Post[]): Promise<PostWithMedia[]> {
  if (!posts.length) return [];
  const ids = posts.map((p) => p.id);
  const placeholders = ids.map(() => "?").join(",");
  const [{ results: videoRows }, collections, { results: ratingRows }] = await Promise.all([
    db.prepare(`SELECT * FROM videos WHERE post_id IN (${placeholders}) ORDER BY published_at`).bind(...ids).all<Row>(),
    listCollections(db),
    db
      .prepare(`SELECT post_id, COUNT(*) AS n, AVG(stars) AS average FROM ratings WHERE post_id IN (${placeholders}) GROUP BY post_id`)
      .bind(...ids)
      .all<Row>(),
  ]);
  const ratings = new Map(ratingRows.map((r) => [String(r.post_id), toRating(r)]));
  const videos = videoRows.map(toVideo);
  const bySlug = new Map(collections.map((c) => [c.slug, c]));
  return posts.map((post) => {
    const mine = videos.filter((v) => v.postId === post.id);
    const video = mine.find((v) => v.kind === "video") ?? null;
    const shorts = mine.filter((v) => v.kind === "short");
    return {
      ...post,
      video,
      shorts,
      collection: post.collectionSlug ? (bySlug.get(post.collectionSlug) ?? null) : null,
      viewCount: mine.reduce((sum, v) => sum + v.viewCount, 0),
      rating: ratings.get(post.id) ?? null,
    };
  });
}

const toRating = (r: Row): RatingSummary | null =>
  Number(r.n) > 0 ? { average: Math.round(Number(r.average) * 10) / 10, count: Number(r.n) } : null;

/** Most new ratings one connection may leave on one post in a day. */
export const RATINGS_PER_CONNECTION_PER_DAY = 5;

export type RateResult = { ok: true; rating: RatingSummary } | { ok: false; reason: "not_found" | "too_many" };

/**
 * Records a visitor's stars for a live post. A visitor who rates again
 * changes their earlier rating. New voters from one connection are capped
 * per post per day, so one person can't flood a recipe with ratings.
 */
export async function ratePost(
  db: D1Database,
  input: { slug: string; voter: string; stars: number; ipKey: string | null },
): Promise<RateResult> {
  const stars = Math.round(input.stars);
  if (!(stars >= 1 && stars <= 5)) throw new Error("Stars must be between 1 and 5.");
  const post = await db
    .prepare(`SELECT p.id FROM posts p WHERE p.slug = ? AND ${LIVE_POST_SQL}`)
    .bind(input.slug)
    .first<{ id: string }>();
  if (!post) return { ok: false, reason: "not_found" };

  const existing = await db
    .prepare("SELECT 1 FROM ratings WHERE post_id = ? AND voter = ?")
    .bind(post.id, input.voter)
    .first();
  if (existing) {
    await db
      .prepare("UPDATE ratings SET stars = ?, updated_at = ? WHERE post_id = ? AND voter = ?")
      .bind(stars, nowIso(), post.id, input.voter)
      .run();
  } else {
    if (input.ipKey) {
      const same = await db
        .prepare("SELECT COUNT(*) AS n FROM ratings WHERE ip_key = ?")
        .bind(input.ipKey)
        .first<{ n: number }>();
      if ((same?.n ?? 0) >= RATINGS_PER_CONNECTION_PER_DAY) return { ok: false, reason: "too_many" };
    }
    const now = nowIso();
    await db
      .prepare(
        "INSERT INTO ratings (post_id, voter, stars, ip_key, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (post_id, voter) DO UPDATE SET stars = excluded.stars, updated_at = excluded.updated_at",
      )
      .bind(post.id, input.voter, stars, input.ipKey, now, now)
      .run();
  }
  const row = await db
    .prepare("SELECT COUNT(*) AS n, AVG(stars) AS average FROM ratings WHERE post_id = ?")
    .bind(post.id)
    .first<Row>();
  return { ok: true, rating: (row && toRating(row)) ?? { average: stars, count: 1 } };
}

/** The stars this visitor gave the post, if they have rated it. */
export async function getVoterStars(db: D1Database, postId: string, voter: string): Promise<number | null> {
  const row = await db
    .prepare("SELECT stars FROM ratings WHERE post_id = ? AND voter = ?")
    .bind(postId, voter)
    .first<{ stars: number }>();
  return row ? Number(row.stars) : null;
}

/** Removes every rating on a post, for the admin to clear spam. */
export async function clearRatings(db: D1Database, postId: string): Promise<void> {
  await db.prepare("DELETE FROM ratings WHERE post_id = ?").bind(postId).run();
}

export interface PublicPostQuery {
  collection?: string | null;
  q?: string | null;
  /** Only posts with a long video attached. */
  withVideo?: boolean;
  excludeId?: string;
  limit?: number;
  offset?: number;
}

export async function listLivePosts(db: D1Database, query: PublicPostQuery = {}): Promise<{ posts: PostWithMedia[]; total: number }> {
  const where = [LIVE_POST_SQL];
  const params: unknown[] = [];
  if (query.collection) {
    where.push("p.collection_slug = ?");
    params.push(query.collection);
  }
  if (query.q) {
    where.push("(p.title LIKE ? OR p.summary LIKE ? OR p.tags LIKE ?)");
    const like = `%${query.q}%`;
    params.push(like, like, like);
  }
  if (query.withVideo) where.push("EXISTS (SELECT 1 FROM videos v WHERE v.post_id = p.id AND v.kind = 'video')");
  if (query.excludeId) {
    where.push("p.id <> ?");
    params.push(query.excludeId);
  }
  const whereSql = where.join(" AND ");
  const limit = query.limit ?? 12;
  const offset = query.offset ?? 0;
  const [{ results }, countRow] = await Promise.all([
    db
      .prepare(`SELECT p.* FROM posts p WHERE ${whereSql} ORDER BY p.publish_at DESC LIMIT ? OFFSET ?`)
      .bind(...params, limit, offset)
      .all<Row>(),
    db.prepare(`SELECT COUNT(*) AS n FROM posts p WHERE ${whereSql}`).bind(...params).first<{ n: number }>(),
  ]);
  return { posts: await attachMedia(db, results.map(toPost)), total: countRow?.n ?? 0 };
}

export async function getFeaturedLivePost(db: D1Database): Promise<PostWithMedia | null> {
  const row = await db
    .prepare(`SELECT p.* FROM posts p WHERE ${LIVE_POST_SQL} ORDER BY p.featured DESC, p.publish_at DESC LIMIT 1`)
    .first<Row>();
  if (!row) return null;
  const [post] = await attachMedia(db, [toPost(row)]);
  return post ?? null;
}

export async function getLivePostBySlug(db: D1Database, slug: string): Promise<PostWithMedia | null> {
  const row = await db.prepare(`SELECT p.* FROM posts p WHERE p.slug = ? AND ${LIVE_POST_SQL}`).bind(slug).first<Row>();
  if (!row) return null;
  const [post] = await attachMedia(db, [toPost(row)]);
  return post ?? null;
}

/** Shorts for the website, each with the slug of the post it belongs to (if any). */
/** A video as the website lists it: its post's slug only once that post is live. */
export type ListedVideo = Video & { postSlug: string | null; collectionName: string | null };

/**
 * Lists synced videos or Shorts, newest first, whether or not their post is
 * published yet. A video whose post is live links to it; any other links to YouTube.
 */
export async function listLiveVideos(
  db: D1Database,
  query: { kind?: VideoKind; collection?: string | null; q?: string | null; limit?: number; offset?: number } = {},
): Promise<{ videos: ListedVideo[]; total: number }> {
  const where = ["v.kind = ?"];
  const params: unknown[] = [query.kind ?? "video"];
  if (query.collection) {
    where.push("p.collection_slug = ?");
    params.push(query.collection);
  }
  if (query.q) {
    where.push(`(v.title LIKE ? OR (${LIVE_POST_SQL} AND p.title LIKE ?))`);
    params.push(`%${query.q}%`, `%${query.q}%`);
  }
  const whereSql = where.join(" AND ");
  const from = "FROM videos v LEFT JOIN posts p ON p.id = v.post_id LEFT JOIN collections c ON c.slug = p.collection_slug";
  const [{ results }, countRow] = await Promise.all([
    db
      .prepare(
        `SELECT v.*, CASE WHEN ${LIVE_POST_SQL} THEN p.slug END AS post_slug, c.name AS collection_name ${from} WHERE ${whereSql} ORDER BY v.published_at DESC LIMIT ? OFFSET ?`,
      )
      .bind(...params, query.limit ?? 12, query.offset ?? 0)
      .all<Row>(),
    db.prepare(`SELECT COUNT(*) AS n ${from} WHERE ${whereSql}`).bind(...params).first<{ n: number }>(),
  ]);
  return {
    videos: results.map((r) => ({ ...toVideo(r), postSlug: str(r.post_slug), collectionName: str(r.collection_name) })),
    total: countRow?.n ?? 0,
  };
}

/** Shorts for the website; see {@link listLiveVideos}. */
export async function listLiveShorts(
  db: D1Database,
  query: { collection?: string | null; q?: string | null; limit?: number; offset?: number } = {},
): Promise<{ shorts: ListedVideo[]; total: number }> {
  const { videos, total } = await listLiveVideos(db, { ...query, kind: "short" });
  return { shorts: videos, total };
}

/* --- admin: posts --- */

export type AdminPostView = "all" | "youtube" | "custom" | "needs_recipe" | "scheduled";

const HAS_VIDEO_SQL = "EXISTS (SELECT 1 FROM videos v WHERE v.post_id = p.id)";
const NEEDS_RECIPE_SQL = `(${HAS_VIDEO_SQL} AND (p.recipe IS NULL OR p.recipe = ''))`;

/** A column the admin post list sorts by; a leading "-" sorts it in descending order. */
export type AdminPostSort = `${"" | "-"}${"date" | "title" | "collection" | "status" | "views" | "rating"}`;

const ADMIN_POST_ORDER: Record<string, string> = {
  date: "COALESCE(p.publish_at, p.created_at)",
  title: "p.title COLLATE NOCASE",
  collection: "(SELECT c.name FROM collections c WHERE c.slug = p.collection_slug) COLLATE NOCASE",
  status: "CASE p.status WHEN 'published' THEN 0 WHEN 'scheduled' THEN 1 ELSE 2 END",
  views: "(SELECT COALESCE(SUM(v.view_count), 0) FROM videos v WHERE v.post_id = p.id)",
  rating: "(SELECT COALESCE(AVG(r.stars), 0) FROM ratings r WHERE r.post_id = p.id)",
};

/** Turns a sort like "-views" into a safe ORDER BY clause, falling back to newest first. */
function orderBy(sort: string | null | undefined, columns: Record<string, string>, fallback: string): string {
  const desc = Boolean(sort?.startsWith("-"));
  const column = sort ? columns[sort.replace(/^-/, "")] : undefined;
  return column ? `${column} ${desc ? "DESC" : "ASC"}, ${fallback}` : fallback;
}

export async function listAdminPosts(
  db: D1Database,
  query: {
    view?: AdminPostView;
    q?: string | null;
    collection?: string | null;
    status?: PostStatus | null;
    sort?: AdminPostSort | string | null;
    limit?: number;
    offset?: number;
  } = {},
): Promise<{ posts: PostWithMedia[]; total: number }> {
  const where: string[] = ["1 = 1"];
  const params: unknown[] = [];
  switch (query.view) {
    case "youtube":
      where.push(HAS_VIDEO_SQL);
      break;
    case "custom":
      where.push(`NOT ${HAS_VIDEO_SQL}`);
      break;
    case "needs_recipe":
      where.push(NEEDS_RECIPE_SQL);
      break;
    case "scheduled":
      where.push("p.status = 'scheduled'");
      break;
  }
  if (query.q) {
    where.push("(p.title LIKE ? OR p.summary LIKE ?)");
    params.push(`%${query.q}%`, `%${query.q}%`);
  }
  if (query.collection) {
    where.push("p.collection_slug = ?");
    params.push(query.collection);
  }
  if (query.status) {
    where.push("p.status = ?");
    params.push(query.status);
  }
  const whereSql = where.join(" AND ");
  // Drafts without a date sort with their creation date.
  const order = orderBy(query.sort, ADMIN_POST_ORDER, "COALESCE(p.publish_at, p.created_at) DESC");
  const [{ results }, countRow] = await Promise.all([
    db
      .prepare(`SELECT p.* FROM posts p WHERE ${whereSql} ORDER BY ${order} LIMIT ? OFFSET ?`)
      .bind(...params, query.limit ?? 20, query.offset ?? 0)
      .all<Row>(),
    db.prepare(`SELECT COUNT(*) AS n FROM posts p WHERE ${whereSql}`).bind(...params).first<{ n: number }>(),
  ]);
  return { posts: await attachMedia(db, results.map(toPost)), total: countRow?.n ?? 0 };
}

export async function countNeedsRecipe(db: D1Database): Promise<number> {
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM posts p WHERE ${NEEDS_RECIPE_SQL}`).first<{ n: number }>();
  return row?.n ?? 0;
}

export async function getPostById(db: D1Database, id: string): Promise<PostWithMedia | null> {
  const row = await db.prepare("SELECT * FROM posts WHERE id = ?").bind(id).first<Row>();
  if (!row) return null;
  const [post] = await attachMedia(db, [toPost(row)]);
  return post ?? null;
}

export type PostInput = Partial<
  Pick<
    Post,
    | "slug"
    | "title"
    | "summary"
    | "bodyHtml"
    | "coverUrl"
    | "coverLabel"
    | "collectionSlug"
    | "status"
    | "publishAt"
    | "tags"
    | "recipe"
    | "featured"
    | "sponsored"
    | "sponsorName"
  >
>;

async function uniqueSlug(db: D1Database, base: string, exceptId?: string): Promise<string> {
  const root = slugify(base) || "post";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? root : `${root}-${i + 1}`;
    const clash = await db
      .prepare("SELECT id FROM posts WHERE slug = ? AND id <> ?")
      .bind(candidate, exceptId ?? "")
      .first<{ id: string }>();
    if (!clash) return candidate;
  }
  return `${root}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function createPost(db: D1Database, input: PostInput & { title: string }): Promise<PostWithMedia> {
  const id = newId("post");
  const slug = await uniqueSlug(db, input.slug || input.title);
  const now = nowIso();
  await db
    .prepare(
      `INSERT INTO posts (id, slug, title, summary, body_html, cover_url, cover_label, collection_slug, status, publish_at, tags, recipe, featured, sponsored, sponsor_name, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      slug,
      input.title,
      input.summary ?? "",
      input.bodyHtml ?? "",
      input.coverUrl ?? null,
      input.coverLabel ?? null,
      input.collectionSlug ?? null,
      input.status ?? "draft",
      input.publishAt ?? null,
      JSON.stringify(input.tags ?? []),
      input.recipe ? JSON.stringify(input.recipe) : null,
      input.featured ? 1 : 0,
      input.sponsored ? 1 : 0,
      input.sponsorName ?? null,
      now,
      now,
    )
    .run();
  return (await getPostById(db, id))!;
}

export async function updatePost(db: D1Database, id: string, input: PostInput): Promise<PostWithMedia | null> {
  const current = await getPostById(db, id);
  if (!current) return null;
  const next = { ...current, ...input };
  if (input.slug !== undefined || input.title !== undefined) {
    next.slug = await uniqueSlug(db, input.slug || current.slug || next.title, id);
  }
  // Publishing without a date publishes now.
  if (next.status === "published" && !next.publishAt) next.publishAt = nowIso();
  await db
    .prepare(
      `UPDATE posts SET slug = ?, title = ?, summary = ?, body_html = ?, cover_url = ?, cover_label = ?, collection_slug = ?, status = ?,
       publish_at = ?, tags = ?, recipe = ?, featured = ?, sponsored = ?, sponsor_name = ?, updated_at = ? WHERE id = ?`,
    )
    .bind(
      next.slug,
      next.title,
      next.summary,
      next.bodyHtml,
      next.coverUrl,
      next.coverLabel,
      next.collectionSlug,
      next.status,
      next.publishAt,
      JSON.stringify(next.tags ?? []),
      next.recipe ? JSON.stringify(next.recipe) : null,
      next.featured ? 1 : 0,
      next.sponsored ? 1 : 0,
      next.sponsorName,
      nowIso(),
      id,
    )
    .run();
  if (next.featured && !current.featured) {
    await db.prepare("UPDATE posts SET featured = 0 WHERE id <> ?").bind(id).run();
  }
  return getPostById(db, id);
}

/** Which of these uploads are stored as long videos now. */
export async function storedLongVideoIds(db: D1Database, ids: string[]): Promise<Set<string>> {
  const found = new Set<string>();
  for (let i = 0; i < ids.length; i += 90) {
    const chunk = ids.slice(i, i + 90);
    const { results } = await db
      .prepare(`SELECT youtube_id FROM videos WHERE kind = 'video' AND youtube_id IN (${chunk.map(() => "?").join(",")})`)
      .bind(...chunk)
      .all<{ youtube_id: string }>();
    results.forEach((r) => found.add(r.youtube_id));
  }
  return found;
}

/**
 * For uploads an earlier sync took for long videos that are really Shorts: removes the draft
 * the sync started for each, if nobody has edited it since (updated_at still equals created_at)
 * and it has no long video of its own. The Short stays, ready to attach to a post.
 */
export async function removeMistakenDrafts(db: D1Database, shortIds: string[]): Promise<number> {
  let removed = 0;
  for (const youtubeId of shortIds) {
    const row = await db
      .prepare(
        `SELECT p.id FROM posts p JOIN videos v ON v.post_id = p.id
         WHERE v.youtube_id = ? AND p.status = 'draft' AND p.updated_at = p.created_at
           AND NOT EXISTS (SELECT 1 FROM videos lv WHERE lv.post_id = p.id AND lv.kind = 'video')`,
      )
      .bind(youtubeId)
      .first<{ id: string }>();
    if (row) {
      await deletePost(db, row.id);
      removed++;
    }
  }
  return removed;
}

export async function deletePost(db: D1Database, id: string): Promise<void> {
  await db.batch([
    db.prepare("UPDATE videos SET post_id = NULL WHERE post_id = ?").bind(id),
    db.prepare("DELETE FROM posts WHERE id = ?").bind(id),
  ]);
}

/** Starts a draft post from a YouTube upload: title, description, chapters and thumbnail. */
export async function createPostFromVideo(db: D1Database, youtubeId: string): Promise<PostWithMedia | null> {
  const row = await db.prepare("SELECT * FROM videos WHERE youtube_id = ?").bind(youtubeId).first<Row>();
  if (!row) return null;
  const video = toVideo(row);
  if (video.postId) return getPostById(db, video.postId);
  const summary = video.description.split(/\n\s*\n/)[0]?.trim().slice(0, 280) ?? "";
  const body = video.chapters.length ? '<div data-type="video-chapters"></div>' : "";
  const post = await createPost(db, {
    title: video.title,
    summary,
    bodyHtml: summary ? `<p>${escapeHtml(summary)}</p>${body}` : body,
    coverUrl: video.thumbnailUrl,
    status: "draft",
    publishAt: video.publishedAt,
  });
  await attachVideo(db, post.id, youtubeId);
  return getPostById(db, post.id);
}

export async function attachVideo(db: D1Database, postId: string, youtubeId: string): Promise<void> {
  await db.prepare("UPDATE videos SET post_id = ? WHERE youtube_id = ?").bind(postId, youtubeId).run();
}

export async function detachVideo(db: D1Database, postId: string, youtubeId: string): Promise<void> {
  await db.prepare("UPDATE videos SET post_id = NULL WHERE youtube_id = ? AND post_id = ?").bind(youtubeId, postId).run();
}

/* ------------------------------------------------------------------ videos */

export async function listUnlinkedVideos(db: D1Database, limit = 10): Promise<Video[]> {
  const { results } = await db
    .prepare("SELECT * FROM videos WHERE post_id IS NULL ORDER BY published_at DESC LIMIT ?")
    .bind(limit)
    .all<Row>();
  return results.map(toVideo);
}

export async function countUnlinkedVideos(db: D1Database): Promise<number> {
  const row = await db.prepare("SELECT COUNT(*) AS n FROM videos WHERE post_id IS NULL").first<{ n: number }>();
  return row?.n ?? 0;
}

const STOP_WORDS = new Set(
  "the and for with how you your this that from into what why easy best every recipe recipes make making ever ultimate".split(" "),
);

/** Meaningful words of a title, lower-cased and singular-ish, for matching Shorts to posts. */
function titleWords(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9 ]+/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP_WORDS.has(w))
      .map((w) => (w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w)),
  );
}

/**
 * The post a new Short most likely belongs to: the post whose title, or whose videos' titles,
 * share the most words with the Short's title. Recent posts win ties. Null when nothing matches.
 */
export async function suggestPostForShort(db: D1Database, short: Video): Promise<{ id: string; title: string } | null> {
  const { results } = await db
    .prepare(
      `SELECT p.id, p.title, COALESCE(GROUP_CONCAT(v.title, ' '), '') AS video_titles
       FROM posts p LEFT JOIN videos v ON v.post_id = p.id
       GROUP BY p.id
       ORDER BY COALESCE(MAX(v.published_at), p.publish_at, p.created_at) DESC
       LIMIT 80`,
    )
    .all<{ id: string; title: string; video_titles: string }>();
  const wanted = titleWords(short.title);
  let best: { id: string; title: string } | null = null;
  let bestScore = 0;
  for (const row of results) {
    const words = titleWords(`${row.title} ${row.video_titles}`);
    let score = 0;
    for (const w of wanted) if (words.has(w)) score++;
    if (score > bestScore) {
      best = { id: row.id, title: row.title };
      bestScore = score;
    }
  }
  return best;
}

/** Shorts that are not part of a post yet, for "Attach a Short" in the editor. */
export async function listAttachableShorts(db: D1Database, limit = 30): Promise<Video[]> {
  const { results } = await db
    .prepare("SELECT * FROM videos WHERE kind = 'short' AND post_id IS NULL ORDER BY published_at DESC LIMIT ?")
    .bind(limit)
    .all<Row>();
  return results.map(toVideo);
}

export async function upsertVideos(db: D1Database, videos: Omit<Video, "postId">[]): Promise<{ inserted: string[] }> {
  if (!videos.length) return { inserted: [] };
  const ids = videos.map((v) => v.youtubeId);
  const existing = new Set<string>();
  for (let i = 0; i < ids.length; i += 90) {
    const chunk = ids.slice(i, i + 90);
    const { results } = await db
      .prepare(`SELECT youtube_id FROM videos WHERE youtube_id IN (${chunk.map(() => "?").join(",")})`)
      .bind(...chunk)
      .all<{ youtube_id: string }>();
    results.forEach((r) => existing.add(r.youtube_id));
  }
  const stmt = db.prepare(
    `INSERT INTO videos (youtube_id, kind, title, description, published_at, thumbnail_url, view_count, duration_seconds, chapters, synced_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(youtube_id) DO UPDATE SET kind = excluded.kind, title = excluded.title, description = excluded.description,
       published_at = excluded.published_at,
       thumbnail_url = excluded.thumbnail_url, view_count = excluded.view_count, duration_seconds = excluded.duration_seconds,
       chapters = excluded.chapters, synced_at = excluded.synced_at`,
  );
  await db.batch(
    videos.map((v) =>
      stmt.bind(
        v.youtubeId,
        v.kind,
        v.title,
        v.description,
        v.publishedAt,
        v.thumbnailUrl,
        v.viewCount,
        v.durationSeconds,
        JSON.stringify(v.chapters),
        v.syncedAt,
      ),
    ),
  );
  return { inserted: ids.filter((id) => !existing.has(id)) };
}

/* ------------------------------------------------------------------ products & orders */

export async function listProducts(db: D1Database, opts: { includeHidden?: boolean; category?: ProductCategory | null } = {}): Promise<Product[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (!opts.includeHidden) where.push("p.status <> 'hidden'");
  if (opts.category) {
    where.push("p.category = ?");
    params.push(opts.category);
  }
  const sql = `SELECT p.*, (SELECT COUNT(*) FROM product_waitlist w WHERE w.product_id = p.id) AS waitlist_count
    FROM products p ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY p.sort_order, p.name`;
  const { results } = await db.prepare(sql).bind(...params).all<Row>();
  return results.map(toProduct);
}

export async function getProductBySlug(db: D1Database, slug: string): Promise<Product | null> {
  const row = await db.prepare("SELECT * FROM products WHERE slug = ? AND status <> 'hidden'").bind(slug).first<Row>();
  return row ? toProduct(row) : null;
}

export type ProductInput = Partial<Omit<Product, "id" | "waitlistCount">> & { name?: string };

export async function saveProduct(db: D1Database, id: string | null, input: ProductInput): Promise<Product> {
  const current = id ? await db.prepare("SELECT * FROM products WHERE id = ?").bind(id).first<Row>() : null;
  const base: Product = current
    ? toProduct(current)
    : {
        id: newId("prod"),
        slug: "",
        name: input.name ?? "New product",
        category: "kitchen",
        description: "",
        priceKobo: null,
        stock: null,
        status: "hidden",
        imageUrl: null,
        options: [],
        badge: null,
        featured: false,
        sortOrder: 100,
      };
  const next = { ...base, ...input };
  next.slug = slugify(input.slug || next.slug || next.name);
  await db
    .prepare(
      `INSERT INTO products (id, slug, name, category, description, price_kobo, stock, status, image_url, options, badge, featured, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET slug = excluded.slug, name = excluded.name, category = excluded.category,
         description = excluded.description, price_kobo = excluded.price_kobo, stock = excluded.stock, status = excluded.status,
         image_url = excluded.image_url, options = excluded.options, badge = excluded.badge, featured = excluded.featured,
         sort_order = excluded.sort_order`,
    )
    .bind(
      next.id,
      next.slug,
      next.name,
      next.category,
      next.description,
      next.priceKobo,
      next.stock,
      next.status,
      next.imageUrl,
      JSON.stringify(next.options),
      next.badge,
      next.featured ? 1 : 0,
      next.sortOrder,
    )
    .run();
  return next;
}

/** Adds an email to a product's waitlist. False when it was already on it. */
export async function addToWaitlist(db: D1Database, productId: string, email: string): Promise<boolean> {
  const result = await db
    .prepare("INSERT INTO product_waitlist (product_id, email) VALUES (?, ?) ON CONFLICT DO NOTHING")
    .bind(productId, email.toLowerCase())
    .run();
  return result.meta.changes > 0;
}

/** Waitlist emails not yet told that the product is on sale. */
export async function pendingWaitlist(db: D1Database, productId: string, limit = 100): Promise<string[]> {
  const { results } = await db
    .prepare("SELECT email FROM product_waitlist WHERE product_id = ? AND notified_at IS NULL ORDER BY created_at LIMIT ?")
    .bind(productId, limit)
    .all<{ email: string }>();
  return results.map((r) => r.email);
}

export async function markWaitlistNotified(db: D1Database, productId: string, emails: string[]): Promise<void> {
  if (!emails.length) return;
  const now = nowIso();
  await db.batch(
    emails.map((email) =>
      db.prepare("UPDATE product_waitlist SET notified_at = ? WHERE product_id = ? AND email = ?").bind(now, productId, email),
    ),
  );
}

export async function listOrders(db: D1Database, limit = 10): Promise<Order[]> {
  const { results } = await db.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT ?").bind(limit).all<Row>();
  return results.map(toOrder);
}

export async function orderStatsSince(db: D1Database, sinceIso: string): Promise<{ count: number; totalKobo: number }> {
  const row = await db
    .prepare("SELECT COUNT(*) AS n, COALESCE(SUM(total_kobo), 0) AS total FROM orders WHERE created_at >= ? AND status <> 'cancelled'")
    .bind(sinceIso)
    .first<{ n: number; total: number }>();
  return { count: row?.n ?? 0, totalKobo: row?.total ?? 0 };
}

/* ------------------------------------------------------------------ deals */

export async function listDeals(db: D1Database): Promise<Deal[]> {
  const { results } = await db.prepare("SELECT * FROM deals ORDER BY created_at DESC").all<Row>();
  return results.map(toDeal);
}

export type DealInput = Partial<Omit<Deal, "id" | "createdAt" | "updatedAt">>;

export async function createDeal(db: D1Database, input: DealInput & { brand: string; format: string }): Promise<Deal> {
  const id = newId("deal");
  const now = nowIso();
  await db
    .prepare(
      `INSERT INTO deals (id, brand, product, contact_name, email, format, budget, publish_date, message, stage, value_kobo, film_date, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      input.brand,
      input.product ?? null,
      input.contactName ?? null,
      input.email ?? null,
      input.format,
      input.budget ?? null,
      input.publishDate ?? null,
      input.message ?? "",
      input.stage ?? "enquiry",
      input.valueKobo ?? null,
      input.filmDate ?? null,
      input.notes ?? "",
      now,
      now,
    )
    .run();
  const row = await db.prepare("SELECT * FROM deals WHERE id = ?").bind(id).first<Row>();
  return toDeal(row!);
}

export async function updateDeal(db: D1Database, id: string, input: DealInput): Promise<Deal | null> {
  const row = await db.prepare("SELECT * FROM deals WHERE id = ?").bind(id).first<Row>();
  if (!row) return null;
  const next = { ...toDeal(row), ...input };
  await db
    .prepare(
      `UPDATE deals SET brand = ?, product = ?, contact_name = ?, email = ?, format = ?, budget = ?, publish_date = ?, message = ?,
       stage = ?, value_kobo = ?, film_date = ?, notes = ?, updated_at = ? WHERE id = ?`,
    )
    .bind(
      next.brand,
      next.product,
      next.contactName,
      next.email,
      next.format,
      next.budget,
      next.publishDate,
      next.message,
      next.stage,
      next.valueKobo,
      next.filmDate,
      next.notes,
      nowIso(),
      id,
    )
    .run();
  return { ...next, updatedAt: nowIso() };
}

/* ------------------------------------------------------------------ supporters & newsletter */

export async function supporterSummary(db: D1Database, monthStartIso: string) {
  const [monthly, thisMonth, credits] = await Promise.all([
    db.prepare("SELECT COUNT(*) AS n FROM supporters WHERE active = 1 AND tier IN ('friend', 'family')").first<{ n: number }>(),
    db
      .prepare(
        `SELECT COALESCE(SUM(amount_kobo), 0) AS total FROM supporters
         WHERE (active = 1 AND tier IN ('friend', 'family')) OR (tier = 'once' AND created_at >= ?)`,
      )
      .bind(monthStartIso)
      .first<{ total: number }>(),
    db
      .prepare("SELECT credit_name FROM supporters WHERE active = 1 AND tier IN ('friend', 'family') AND credit_name IS NOT NULL ORDER BY created_at")
      .all<{ credit_name: string }>(),
  ]);
  return {
    monthlySupporters: monthly?.n ?? 0,
    thisMonthKobo: thisMonth?.total ?? 0,
    creditNames: credits.results.map((r) => r.credit_name),
  };
}

const newToken = () => crypto.randomUUID().replace(/-/g, "");

/**
 * Subscribes an email, or re-subscribes one that had unsubscribed.
 * `added` is false when the address was already subscribed.
 */
export async function addSubscriber(
  db: D1Database,
  email: string,
  source: string,
): Promise<{ added: boolean; unsubscribeToken: string }> {
  const address = email.toLowerCase();
  const existing = await db
    .prepare("SELECT unsubscribe_token, unsubscribed_at FROM newsletter_subscribers WHERE email = ?")
    .bind(address)
    .first<{ unsubscribe_token: string | null; unsubscribed_at: string | null }>();
  if (existing && !existing.unsubscribed_at && existing.unsubscribe_token) {
    return { added: false, unsubscribeToken: existing.unsubscribe_token };
  }
  const token = existing?.unsubscribe_token ?? newToken();
  await db
    .prepare(
      `INSERT INTO newsletter_subscribers (email, source, unsubscribe_token) VALUES (?, ?, ?)
       ON CONFLICT(email) DO UPDATE SET unsubscribed_at = NULL, unsubscribe_token = excluded.unsubscribe_token`,
    )
    .bind(address, source, token)
    .run();
  return { added: true, unsubscribeToken: token };
}

/** Unsubscribes by the token in an email's unsubscribe link. Returns the email, or null for an unknown token. */
export async function unsubscribe(db: D1Database, token: string): Promise<string | null> {
  const row = await db
    .prepare(
      `UPDATE newsletter_subscribers SET unsubscribed_at = COALESCE(unsubscribed_at, ?)
       WHERE unsubscribe_token = ? RETURNING email`,
    )
    .bind(nowIso(), token)
    .first<{ email: string }>();
  return row?.email ?? null;
}

export interface NewsletterIssue {
  id: string;
  subject: string;
  body: string;
  linkUrl: string | null;
  linkLabel: string | null;
  status: "sending" | "sent";
  sentCount: number;
  failedCount: number;
  lastEmail: string | null;
  createdAt: string;
  finishedAt: string | null;
}

const toIssue = (r: Row): NewsletterIssue => ({
  id: r.id as string,
  subject: r.subject as string,
  body: r.body as string,
  linkUrl: (r.link_url as string | null) ?? null,
  linkLabel: (r.link_label as string | null) ?? null,
  status: r.status as NewsletterIssue["status"],
  sentCount: Number(r.sent_count),
  failedCount: Number(r.failed_count),
  lastEmail: (r.last_email as string | null) ?? null,
  createdAt: r.created_at as string,
  finishedAt: (r.finished_at as string | null) ?? null,
});

export async function createIssue(
  db: D1Database,
  input: { subject: string; body: string; linkUrl: string | null; linkLabel: string | null },
): Promise<NewsletterIssue> {
  const row = await db
    .prepare("INSERT INTO newsletter_issues (id, subject, body, link_url, link_label) VALUES (?, ?, ?, ?, ?) RETURNING *")
    .bind(newId("issue"), input.subject, input.body, input.linkUrl, input.linkLabel)
    .first<Row>();
  return toIssue(row!);
}

export async function getIssue(db: D1Database, id: string): Promise<NewsletterIssue | null> {
  const row = await db.prepare("SELECT * FROM newsletter_issues WHERE id = ?").bind(id).first<Row>();
  return row ? toIssue(row) : null;
}

export async function listIssues(db: D1Database, limit = 10): Promise<NewsletterIssue[]> {
  const { results } = await db.prepare("SELECT * FROM newsletter_issues ORDER BY created_at DESC LIMIT ?").bind(limit).all<Row>();
  return results.map(toIssue);
}

/** The next subscribers an issue goes to, in email order after the last one sent. */
export async function issueRecipients(
  db: D1Database,
  issue: NewsletterIssue,
  limit: number,
): Promise<{ email: string; unsubscribeToken: string }[]> {
  const { results } = await db
    .prepare(
      `SELECT email, unsubscribe_token FROM newsletter_subscribers
       WHERE unsubscribed_at IS NULL AND email > ? ORDER BY email LIMIT ?`,
    )
    .bind(issue.lastEmail ?? "", limit)
    .all<{ email: string; unsubscribe_token: string }>();
  return results.map((r) => ({ email: r.email, unsubscribeToken: r.unsubscribe_token }));
}

export async function recordIssueBatch(
  db: D1Database,
  id: string,
  batch: { sent: number; failed: number; lastEmail: string | null; done: boolean },
): Promise<NewsletterIssue | null> {
  const row = await db
    .prepare(
      `UPDATE newsletter_issues SET sent_count = sent_count + ?, failed_count = failed_count + ?,
         last_email = COALESCE(?, last_email),
         status = CASE WHEN ? THEN 'sent' ELSE status END,
         finished_at = CASE WHEN ? THEN ? ELSE finished_at END
       WHERE id = ? RETURNING *`,
    )
    .bind(batch.sent, batch.failed, batch.lastEmail, batch.done ? 1 : 0, batch.done ? 1 : 0, nowIso(), id)
    .first<Row>();
  return row ? toIssue(row) : null;
}

export async function countSubscribers(db: D1Database): Promise<number> {
  const row = await db
    .prepare("SELECT COUNT(*) AS n FROM newsletter_subscribers WHERE unsubscribed_at IS NULL")
    .first<{ n: number }>();
  return row?.n ?? 0;
}

export interface Subscriber {
  email: string;
  source: string;
  createdAt: string;
  unsubscribedAt: string | null;
}

const SUBSCRIBER_ORDER: Record<string, string> = {
  email: "email COLLATE NOCASE",
  source: "source COLLATE NOCASE",
  date: "created_at",
};

/** Newsletter sign-ups for the admin, searchable and sortable. */
export async function listSubscribers(
  db: D1Database,
  query: { q?: string | null; status?: "active" | "unsubscribed" | null; sort?: string | null; limit?: number; offset?: number } = {},
): Promise<{ subscribers: Subscriber[]; total: number }> {
  const where = ["1 = 1"];
  const params: unknown[] = [];
  if (query.q) {
    where.push("(email LIKE ? OR source LIKE ?)");
    params.push(`%${query.q}%`, `%${query.q}%`);
  }
  if (query.status === "active") where.push("unsubscribed_at IS NULL");
  if (query.status === "unsubscribed") where.push("unsubscribed_at IS NOT NULL");
  const whereSql = where.join(" AND ");
  const order = orderBy(query.sort, SUBSCRIBER_ORDER, "created_at DESC");
  const [{ results }, countRow] = await Promise.all([
    db
      .prepare(`SELECT email, source, created_at, unsubscribed_at FROM newsletter_subscribers WHERE ${whereSql} ORDER BY ${order} LIMIT ? OFFSET ?`)
      .bind(...params, query.limit ?? 25, query.offset ?? 0)
      .all<Row>(),
    db.prepare(`SELECT COUNT(*) AS n FROM newsletter_subscribers WHERE ${whereSql}`).bind(...params).first<{ n: number }>(),
  ]);
  return {
    subscribers: results.map((r) => ({
      email: String(r.email),
      source: String(r.source ?? ""),
      createdAt: String(r.created_at),
      unsubscribedAt: str(r.unsubscribed_at),
    })),
    total: countRow?.n ?? 0,
  };
}

/* ------------------------------------------------------------------ helpers */

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function isEmail(value: unknown): value is string {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
