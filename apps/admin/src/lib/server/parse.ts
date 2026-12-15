/** Checks and trims what the pages send before it reaches the database. */
import {
  PRODUCT_CATEGORIES,
  TIME_ZONE,
  sanitizeHtml,
  type DealStage,
  type PostStatus,
  type ProductCategory,
  type ProductStatus,
  type Recipe,
} from "@maggies/core";
import { isEmail, type DealInput, type PostInput, type ProductInput } from "@maggies/core/db";

export type Json = Record<string, unknown>;

/** Reads the JSON `payload` field that the pages send with each form action. */
export async function payload(request: Request): Promise<Json> {
  const form = await request.formData();
  const raw = form.get("payload");
  if (typeof raw !== "string") return {};
  try {
    const data: unknown = JSON.parse(raw);
    return data && typeof data === "object" && !Array.isArray(data) ? (data as Json) : {};
  } catch {
    return {};
  }
}

export const str = (v: unknown, max = 500): string | undefined => (typeof v === "string" ? v.slice(0, max) : undefined);
export const nullableStr = (v: unknown, max = 500): string | null | undefined =>
  v === null ? null : typeof v === "string" ? v.trim().slice(0, max) || null : undefined;
export const int = (v: unknown): number | null | undefined => {
  if (v === null || v === "") return null;
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : undefined;
};
export const bool = (v: unknown): boolean | undefined => (typeof v === "boolean" ? v : undefined);
export const isoDate = (v: unknown): string | null | undefined => {
  if (v === null || v === "") return null;
  if (typeof v !== "string") return undefined;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
};

export function parseRecipe(v: unknown): Recipe | null | undefined {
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

export function parsePostInput(b: Json): PostInput {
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

export function parseDealInput(b: Json): DealInput {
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

export function parseProductInput(b: Json): ProductInput {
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
export function monthStartIso(now = new Date()): string {
  const [year, month] = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit" })
    .format(now)
    .split("-");
  // Lagos is UTC+1 all year.
  return new Date(Date.UTC(Number(year), Number(month) - 1, 1, -1)).toISOString();
}

export const lagosDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date(iso));

