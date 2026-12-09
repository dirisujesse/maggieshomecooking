import type { Chapter, PostWithMedia, Video } from "./types";

/** Maggie cooks and publishes from Nigeria, so dates are shown in Lagos time. */
export const TIME_ZONE = "Africa/Lagos";

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE });
const shortDateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: TIME_ZONE });
const longDayFmt = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: TIME_ZONE });
const countFmt = new Intl.NumberFormat("en-GB");

/** "14 Nov 2026" */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return dateFmt.format(new Date(iso));
}

/** "6 Dec" */
export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return shortDateFmt.format(new Date(iso));
}

/** "Wednesday 9 December" */
export function formatLongDay(date: Date): string {
  return longDayFmt.format(date).replace(",", "");
}

/** "1,237" */
export function formatCount(n: number): string {
  return countFmt.format(n);
}

/** "₦12,500", or a fallback when the price has not been set yet. */
export function formatNaira(kobo: number | null | undefined, fallback = "Price to come"): string {
  if (kobo == null) return fallback;
  const naira = kobo / 100;
  return `₦${countFmt.format(Number.isInteger(naira) ? naira : Number(naira.toFixed(2)))}`;
}

/** 268 → "4:28", 3725 → "1:02:05" */
export function formatTimestamp(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/** "4:28" → 268, "1:02:05" → 3725. Returns null for anything that is not a timestamp. */
export function parseTimestamp(text: string): number | null {
  const match = text.trim().match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const [, h, m, s] = match;
  return Number(h ?? 0) * 3600 + Number(m) * 60 + Number(s);
}

export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/** Reads chapters from a YouTube description: lines that start with a timestamp. */
export function parseChapters(description: string): Chapter[] {
  const chapters: Chapter[] = [];
  for (const line of description.split(/\r?\n/)) {
    const match = line.trim().match(/^((?:\d{1,2}:)?\d{1,2}:\d{2})\s*[-–—:|]?\s*(.+)$/);
    if (!match) continue;
    const at = parseTimestamp(match[1]!);
    if (at == null) continue;
    chapters.push({ at, title: match[2]!.trim() });
  }
  // YouTube only treats a list as chapters when it starts at 0:00 and has at least three entries.
  return chapters.length >= 3 && chapters[0]!.at === 0 ? chapters : [];
}

/** "Video", "Short", "Video + 1 Short", "2 Shorts", or "Custom". */
export function sourceLabel(post: Pick<PostWithMedia, "video" | "shorts">): string {
  const shorts = post.shorts.length;
  const shortsLabel = `${shorts} Short${shorts === 1 ? "" : "s"}`;
  if (post.video) return shorts ? `Video + ${shortsLabel}` : "Video";
  if (shorts === 1) return "Short";
  if (shorts > 1) return shortsLabel;
  return "Custom";
}

export function youtubeWatchUrl(video: Pick<Video, "youtubeId" | "kind">, at?: number | null): string {
  if (video.kind === "short") return `https://www.youtube.com/shorts/${video.youtubeId}`;
  return `https://www.youtube.com/watch?v=${video.youtubeId}${at ? `&t=${at}s` : ""}`;
}

export function youtubeEmbedUrl(youtubeId: string, at?: number | null): string {
  const params = new URLSearchParams({ autoplay: "1", rel: "0", modestbranding: "1" });
  if (at) params.set("start", String(at));
  return `https://www.youtube-nocookie.com/embed/${youtubeId}?${params}`;
}

/** "Good morning" / "Good afternoon" / "Good evening" in Lagos time. */
export function greeting(now = new Date()): string {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: TIME_ZONE }).format(now));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** The next `count` Fridays after `from` (Lagos time), as YYYY-MM-DD strings. */
export function upcomingFridays(from: Date, count: number): string[] {
  const local = new Date(from.toLocaleString("en-US", { timeZone: TIME_ZONE }));
  const days = (5 - local.getDay() + 7) % 7 || 7;
  const first = new Date(Date.UTC(local.getFullYear(), local.getMonth(), local.getDate() + days));
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(first);
    d.setUTCDate(first.getUTCDate() + i * 7);
    return d.toISOString().slice(0, 10);
  });
}

export function minutesLabel(minutes: number | null): string {
  if (minutes == null) return "—";
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

/** "Saved 2 minutes ago" style relative time. */
export function relativeTime(iso: string, now = new Date()): string {
  const seconds = Math.round((now.getTime() - new Date(iso).getTime()) / 1000);
  if (seconds < 45) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  return `on ${formatDate(iso)}`;
}
