import { Hono } from "hono";
import type { Context } from "hono";
import {
  DEAL_STAGES,
  PRODUCT_CATEGORIES,
  TIME_ZONE,
  sanitizeHtml,
  upcomingFridays,
  type DealStage,
  type PostStatus,
  type ProductCategory,
  type ProductStatus,
  type Recipe,
  type Video,
} from "@maggies/core";
import {
  attachVideo,
  countNeedsRecipe,
  countSubscribers,
  createDeal,
  createPost,
  createPostFromVideo,
  deletePost,
  detachVideo,
  getPostById,
  getSettings,
  isEmail,
  listAdminPosts,
  listAttachableShorts,
  listCollections,
  listDeals,
  listOrders,
  listProducts,
  listUnlinkedVideos,
  orderStatsSince,
  saveProduct,
  setSettings,
  suggestPostForShort,
  supporterSummary,
  updateDeal,
  updatePost,
  type AdminPostView,
  type DealInput,
  type PostInput,
  type ProductInput,
} from "@maggies/core/db";
import { syncYouTube } from "@maggies/core/youtube";
import { requireAccess } from "./auth";
import type { AppEnv } from "./env";

/* ------------------------------------------------------------------ input helpers */

type Json = Record<string, unknown>;

async function body(c: Context<AppEnv>): Promise<Json> {
  const data = await c.req.json().catch(() => null);
  return data && typeof data === "object" && !Array.isArray(data) ? (data as Json) : {};
}

const str = (v: unknown, max = 500): string | undefined => (typeof v === "string" ? v.slice(0, max) : undefined);
const nullableStr = (v: unknown, max = 500): string | null | undefined =>
  v === null ? null : typeof v === "string" ? v.trim().slice(0, max) || null : undefined;
const int = (v: unknown): number | null | undefined => {
  if (v === null || v === "") return null;
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : undefined;
};
const bool = (v: unknown): boolean | undefined => (typeof v === "boolean" ? v : undefined);
const isoDate = (v: unknown): string | null | undefined => {
  if (v === null || v === "") return null;
  if (typeof v !== "string") return undefined;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
};

function parseRecipe(v: unknown): Recipe | null | undefined {
  if (v === null) return null;
  if (!v || typeof v !== "object") return undefined;
  const r = v as Json;
  const ingredients = Array.isArray(r.ingredients)
    ? r.ingredients
        .map((i) => ({ amount: str((i as Json)?.amount, 60)?.trim() ?? "", item: str((i as Json)?.item, 300)?.trim() ?? "" }))
        .filter((i) => i.amount || i.item)
        .slice(0, 100)
    : [];
  const steps = Array.isArray(r.steps)
    ? r.steps
        .map((s) => ({ text: str((s as Json)?.text, 3000)?.trim() ?? "", at: int((s as Json)?.at) ?? null }))
        .filter((s) => s.text)
        .slice(0, 60)
    : [];
  return {
    prepMinutes: int(r.prepMinutes) ?? null,
    cookMinutes: int(r.cookMinutes) ?? null,
    serves: int(r.serves) ?? null,
    shoppingList: r.shoppingList !== false,
    ingredients,
    steps,
  };
}

const POST_STATUSES: PostStatus[] = ["draft", "scheduled", "published"];

function parsePostInput(b: Json): PostInput {
  const input: PostInput = {};
  const title = str(b.title, 200)?.trim();
  if (title) input.title = title;
  if (str(b.slug, 120) !== undefined) input.slug = str(b.slug, 120);
  if (str(b.summary, 600) !== undefined) input.summary = str(b.summary, 600)!.trim();
  if (str(b.bodyHtml, 200_000) !== undefined) input.bodyHtml = sanitizeHtml(str(b.bodyHtml, 200_000)!);
  if (nullableStr(b.coverUrl, 1000) !== undefined) input.coverUrl = nullableStr(b.coverUrl, 1000);
  if (nullableStr(b.coverLabel, 40) !== undefined) input.coverLabel = nullableStr(b.coverLabel, 40);
  if (nullableStr(b.collectionSlug, 80) !== undefined) input.collectionSlug = nullableStr(b.collectionSlug, 80);
  if (POST_STATUSES.includes(b.status as PostStatus)) input.status = b.status as PostStatus;
  if (isoDate(b.publishAt) !== undefined) input.publishAt = isoDate(b.publishAt);
  if (Array.isArray(b.tags))
    input.tags = [...new Set(b.tags.map((t) => str(t, 40)?.trim().toLowerCase()).filter((t): t is string => Boolean(t)))].slice(0, 20);
  const recipe = parseRecipe(b.recipe);
  if (recipe !== undefined) input.recipe = recipe;
  if (bool(b.featured) !== undefined) input.featured = bool(b.featured);
  if (bool(b.sponsored) !== undefined) input.sponsored = bool(b.sponsored);
  if (nullableStr(b.sponsorName, 120) !== undefined) input.sponsorName = nullableStr(b.sponsorName, 120);
  return input;
}

const DEAL_STAGE_VALUES: DealStage[] = ["enquiry", "proposal", "confirmed", "live", "paid", "lost"];

function parseDealInput(b: Json): DealInput {
  const input: DealInput = {};
  const brand = str(b.brand, 120)?.trim();
  if (brand) input.brand = brand;
  const format = str(b.format, 80)?.trim();
  if (format) input.format = format;
  for (const key of ["product", "contactName", "budget"] as const) {
    if (nullableStr(b[key], 200) !== undefined) input[key] = nullableStr(b[key], 200);
  }
  if (b.email === null || b.email === "") input.email = null;
  else if (isEmail(b.email)) input.email = b.email;
  if (str(b.message, 4000) !== undefined) input.message = str(b.message, 4000);
  if (str(b.notes, 4000) !== undefined) input.notes = str(b.notes, 4000);
  if (DEAL_STAGE_VALUES.includes(b.stage as DealStage)) input.stage = b.stage as DealStage;
  if (int(b.valueKobo) !== undefined) input.valueKobo = int(b.valueKobo);
  for (const key of ["publishDate", "filmDate"] as const) {
    const v = b[key];
    if (v === null || v === "") input[key] = null;
    else if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) input[key] = v;
  }
  return input;
}

const PRODUCT_STATUSES: ProductStatus[] = ["on_sale", "coming_soon", "hidden"];

function parseProductInput(b: Json): ProductInput {
  const input: ProductInput = {};
  const name = str(b.name, 120)?.trim();
  if (name) input.name = name;
  if (str(b.slug, 120) !== undefined) input.slug = str(b.slug, 120);
  if (PRODUCT_CATEGORIES.some((c) => c.value === b.category)) input.category = b.category as ProductCategory;
  if (str(b.description, 2000) !== undefined) input.description = str(b.description, 2000);
  if (int(b.priceKobo) !== undefined) input.priceKobo = int(b.priceKobo);
  if (int(b.stock) !== undefined) input.stock = int(b.stock);
  if (PRODUCT_STATUSES.includes(b.status as ProductStatus)) input.status = b.status as ProductStatus;
  if (nullableStr(b.imageUrl, 1000) !== undefined) input.imageUrl = nullableStr(b.imageUrl, 1000);
  if (Array.isArray(b.options))
    input.options = b.options.map((o) => str(o, 40)?.trim()).filter((o): o is string => Boolean(o)).slice(0, 20);
  if (nullableStr(b.badge, 60) !== undefined) input.badge = nullableStr(b.badge, 60);
  if (bool(b.featured) !== undefined) input.featured = bool(b.featured);
  if (int(b.sortOrder) !== undefined) input.sortOrder = int(b.sortOrder) ?? 100;
  return input;
}

/** First instant of the current month in Lagos, as an ISO string. */
function monthStartIso(now = new Date()): string {
  const [year, month] = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit" })
    .format(now)
    .split("-");
  // Lagos is UTC+1 all year.
  return new Date(Date.UTC(Number(year), Number(month) - 1, 1, -1)).toISOString();
}

const lagosDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date(iso));

/* ------------------------------------------------------------------ YouTube queue */

interface QueueItem {
  video: Video;
  /** `edit`: a draft post already exists; `create`: start one; `attach`: add this Short to a post. */
  action: "edit" | "create" | "attach";
  post: { id: string; title: string } | null;
}

async function youtubeQueue(db: D1Database, limit = 6): Promise<{ items: QueueItem[]; total: number }> {
  const [drafts, unlinked] = await Promise.all([
    listAdminPosts(db, { view: "youtube", limit: 50 }),
    listUnlinkedVideos(db, 50),
  ]);
  const draftItems: QueueItem[] = drafts.posts
    .filter((p) => p.status === "draft")
    .map((p) => ({ video: (p.video ?? p.shorts[0])!, action: "edit" as const, post: { id: p.id, title: p.title } }))
    .filter((i) => i.video);
  const unlinkedItems: QueueItem[] = await Promise.all(
    unlinked.map(async (video) => {
      if (video.kind === "video") return { video, action: "create" as const, post: null };
      const post = await suggestPostForShort(db, video);
      return { video, action: post ? ("attach" as const) : ("create" as const), post };
    }),
  );
  const all = [...draftItems, ...unlinkedItems].sort((a, b) => b.video.publishedAt.localeCompare(a.video.publishedAt));
  return { items: all.slice(0, limit), total: all.length };
}

/* ------------------------------------------------------------------ routes */

const app = new Hono<AppEnv>().basePath("/api");

app.use("*", requireAccess);

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: err instanceof Error ? err.message : "Something went wrong." }, 500);
});

app.get("/me", async (c) => {
  const db = c.env.DB;
  const [settings, queue, needsRecipe] = await Promise.all([getSettings(db), youtubeQueue(db, 0), countNeedsRecipe(db)]);
  return c.json({
    email: c.get("user").email,
    ownerName: settings.owner_name || "Maggie",
    siteUrl: (c.env.SITE_URL ?? "").replace(/\/$/, ""),
    mediaKitUrl: settings.media_kit_url || null,
    counts: { youtubeQueue: queue.total, needsRecipe },
  });
});

app.get("/overview", async (c) => {
  const db = c.env.DB;
  const now = new Date();
  const fridays = upcomingFridays(now, 2);
  const horizon = new Date(now.getTime() + 30 * 86_400_000).toISOString();
  const [settings, queue, published, monthOrders, orders, deals, collections, upcoming, needsRecipe] = await Promise.all([
    getSettings(db),
    youtubeQueue(db, 6),
    db
      .prepare(
        `SELECT COUNT(*) AS total,
           SUM(CASE WHEN EXISTS (SELECT 1 FROM videos v WHERE v.post_id = p.id) THEN 1 ELSE 0 END) AS from_video
         FROM posts p WHERE p.status = 'published'`,
      )
      .first<{ total: number; from_video: number | null }>(),
    orderStatsSince(db, monthStartIso(now)),
    listOrders(db, 5),
    listDeals(db),
    listCollections(db),
    db
      .prepare(
        `SELECT id, title, status, publish_at FROM posts
         WHERE status IN ('scheduled', 'draft') AND publish_at >= ? AND publish_at <= ? ORDER BY publish_at`,
      )
      .bind(now.toISOString(), horizon)
      .all<{ id: string; title: string; status: PostStatus; publish_at: string }>(),
    countNeedsRecipe(db),
  ]);

  const open = deals.filter((d) => ["enquiry", "proposal", "confirmed", "live"].includes(d.stage));
  const comingUp = [
    ...fridays.map((date) => {
      const post = upcoming.results.find((p) => lagosDay(p.publish_at) === date);
      return {
        date,
        title: "Friday upload",
        detail: post ? `${post.title}${post.status === "draft" ? " · draft post ready" : " · scheduled"}` : "Nothing scheduled yet",
        postId: post?.id ?? null,
        tone: "tomato" as const,
      };
    }),
    ...collections
      .filter((col) => col.startsOn && col.startsOn > lagosDay(now.toISOString()) && col.startsOn <= horizon.slice(0, 10))
      .map((col) => ({
        date: col.startsOn!,
        title: `${col.name} begins`,
        detail: col.endsOn
          ? `Daily recipes until ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(col.endsOn))}`
          : col.description,
        postId: null,
        tone: "cocoa" as const,
      })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const total = published?.total ?? 0;
  const fromVideo = published?.from_video ?? 0;
  return c.json({
    ownerName: settings.owner_name || "Maggie",
    nextUpload: fridays[0],
    stats: {
      channelVideos: Number(settings.channel_video_count) || null,
      withoutPost: queue.total + needsRecipe,
      postsPublished: total,
      customPublished: total - fromVideo,
      videoPublished: fromVideo,
      ordersThisMonth: monthOrders.count,
      revenueThisMonthKobo: monthOrders.totalKobo,
      openDeals: open.length,
      pipelineKobo: open.reduce((sum, d) => sum + (d.valueKobo ?? 0), 0),
    },
    queue: queue.items,
    comingUp,
    orders,
    enquiry: deals.find((d) => d.stage === "enquiry") ?? null,
    lastSyncedAt: settings.youtube_last_synced_at || null,
  });
});

/* posts */

const VIEWS: AdminPostView[] = ["all", "youtube", "custom", "needs_recipe", "scheduled"];

app.get("/posts", async (c) => {
  const view = VIEWS.includes(c.req.query("view") as AdminPostView) ? (c.req.query("view") as AdminPostView) : "all";
  const page = Math.max(1, Number(c.req.query("page")) || 1);
  const perPage = 20;
  const result = await listAdminPosts(c.env.DB, {
    view,
    q: c.req.query("q")?.slice(0, 80) || null,
    collection: c.req.query("collection") || null,
    limit: perPage,
    offset: (page - 1) * perPage,
  });
  return c.json({ ...result, page, perPage });
});

app.post("/posts", async (c) => {
  const input = parsePostInput(await body(c));
  const post = await createPost(c.env.DB, { ...input, title: input.title ?? "Untitled post" });
  return c.json(post, 201);
});

app.get("/posts/:id", async (c) => {
  const post = await getPostById(c.env.DB, c.req.param("id"));
  return post ? c.json(post) : c.json({ error: "Post not found." }, 404);
});

app.put("/posts/:id", async (c) => {
  const post = await updatePost(c.env.DB, c.req.param("id"), parsePostInput(await body(c)));
  return post ? c.json(post) : c.json({ error: "Post not found." }, 404);
});

app.delete("/posts/:id", async (c) => {
  await deletePost(c.env.DB, c.req.param("id"));
  return c.body(null, 204);
});

app.post("/posts/from-video/:youtubeId", async (c) => {
  const post = await createPostFromVideo(c.env.DB, c.req.param("youtubeId"));
  return post ? c.json(post, 201) : c.json({ error: "Video not found. Try syncing YouTube first." }, 404);
});

app.post("/posts/:id/videos", async (c) => {
  const youtubeId = str((await body(c)).youtubeId, 20);
  if (!youtubeId) return c.json({ error: "Choose a video to attach." }, 400);
  const db = c.env.DB;
  const id = c.req.param("id");
  const video = await db.prepare("SELECT kind FROM videos WHERE youtube_id = ?").bind(youtubeId).first<{ kind: string }>();
  if (!video) return c.json({ error: "Video not found." }, 404);
  if (video.kind === "video") {
    const existing = await db
      .prepare("SELECT youtube_id FROM videos WHERE post_id = ? AND kind = 'video'")
      .bind(id)
      .first<{ youtube_id: string }>();
    if (existing && existing.youtube_id !== youtubeId) return c.json({ error: "This post already has a main video." }, 409);
  }
  await attachVideo(db, id, youtubeId);
  const post = await getPostById(db, id);
  return post ? c.json(post) : c.json({ error: "Post not found." }, 404);
});

app.delete("/posts/:id/videos/:youtubeId", async (c) => {
  await detachVideo(c.env.DB, c.req.param("id"), c.req.param("youtubeId"));
  const post = await getPostById(c.env.DB, c.req.param("id"));
  return post ? c.json(post) : c.json({ error: "Post not found." }, 404);
});

/* videos & YouTube */

app.get("/videos/shorts", async (c) => c.json(await listAttachableShorts(c.env.DB, 40)));

app.post("/youtube/sync", async (c) => {
  const { YOUTUBE_API_KEY: apiKey, YOUTUBE_CHANNEL_ID: channelId } = c.env;
  if (!apiKey || !channelId) {
    return c.json({ error: "YouTube isn’t connected yet. Add YOUTUBE_API_KEY and YOUTUBE_CHANNEL_ID to the dashboard’s settings." }, 400);
  }
  const result = await syncYouTube(c.env.DB, { apiKey, channelId, maxVideos: 50 });
  return c.json(result);
});

app.get("/youtube/queue", async (c) => {
  const db = c.env.DB;
  const [queue, settings] = await Promise.all([youtubeQueue(db, 200), getSettings(db)]);
  return c.json({
    ...queue,
    lastSyncedAt: settings.youtube_last_synced_at || null,
    connected: Boolean(c.env.YOUTUBE_API_KEY && c.env.YOUTUBE_CHANNEL_ID),
  });
});

app.get("/collections", async (c) => c.json(await listCollections(c.env.DB)));

/* sponsorships */

app.get("/deals", async (c) => c.json(await listDeals(c.env.DB)));

app.post("/deals", async (c) => {
  const input = parseDealInput(await body(c));
  if (!input.brand) return c.json({ error: "Add the brand’s name." }, 400);
  const deal = await createDeal(c.env.DB, { ...input, brand: input.brand, format: input.format ?? "Not sure yet" });
  return c.json(deal, 201);
});

app.patch("/deals/:id", async (c) => {
  const deal = await updateDeal(c.env.DB, c.req.param("id"), parseDealInput(await body(c)));
  return deal ? c.json(deal) : c.json({ error: "Deal not found." }, 404);
});

app.get("/deal-stages", (c) => c.json(DEAL_STAGES));

/* shop */

app.get("/products", async (c) => c.json(await listProducts(c.env.DB, { includeHidden: true })));

app.post("/products", async (c) => {
  const input = parseProductInput(await body(c));
  return c.json(await saveProduct(c.env.DB, null, input), 201);
});

app.patch("/products/:id", async (c) => {
  const db = c.env.DB;
  const exists = await db.prepare("SELECT id FROM products WHERE id = ?").bind(c.req.param("id")).first();
  if (!exists) return c.json({ error: "Product not found." }, 404);
  return c.json(await saveProduct(db, c.req.param("id"), parseProductInput(await body(c))));
});

app.get("/orders", async (c) => c.json(await listOrders(c.env.DB, 50)));

/* audience & settings */

app.get("/supporters/summary", async (c) => c.json(await supporterSummary(c.env.DB, monthStartIso())));

app.get("/newsletter/summary", async (c) => {
  const db = c.env.DB;
  const [total, recent] = await Promise.all([
    countSubscribers(db),
    db
      .prepare("SELECT email, source, created_at FROM newsletter_subscribers ORDER BY created_at DESC LIMIT 20")
      .all<{ email: string; source: string; created_at: string }>(),
  ]);
  return c.json({ total, recent: recent.results });
});

app.get("/settings", async (c) => c.json(await getSettings(c.env.DB)));

app.put("/settings", async (c) => {
  const b = await body(c);
  const values: Record<string, string> = {};
  for (const [key, value] of Object.entries(b)) {
    // Sync bookkeeping is written by the server only.
    if (!/^[a-z][a-z0-9_]{1,60}$/.test(key) || key.startsWith("youtube_")) continue;
    if (typeof value === "string" || typeof value === "number") values[key] = String(value).slice(0, 2000);
  }
  await setSettings(c.env.DB, values);
  return c.json(await getSettings(c.env.DB));
});

app.notFound((c) => c.json({ error: "Not found." }, 404));

export default app;
