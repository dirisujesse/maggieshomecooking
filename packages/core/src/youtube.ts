/**
 * YouTube Data API v3 sync. Pulls the channel's uploads into the `videos` table, refreshes view
 * counts and channel stats, and starts a draft post for every new long video.
 *
 * Needs an API key (YOUTUBE_API_KEY) and the channel id (YOUTUBE_CHANNEL_ID, starts with "UC").
 */
import { createPostFromVideo, removeMistakenDrafts, setSettings, storedLongVideoIds, upsertVideos } from "./db";
import { parseChapters } from "./format";
import type { Video } from "./types";

const API = "https://www.googleapis.com/youtube/v3";

export interface YouTubeSyncOptions {
  apiKey: string;
  channelId: string;
  /** How many of the newest uploads to look at. By default, the whole channel while uploads are missing, else the newest 50. */
  maxVideos?: number;
  fetch?: typeof fetch;
}

export interface YouTubeSyncResult {
  checked: number;
  newVideos: number;
  newShorts: number;
  draftsCreated: number;
  channel: { videoCount: number; subscriberCount: number | null; viewCount: number };
}

interface ApiList<T> {
  items?: T[];
  nextPageToken?: string;
  error?: { message: string };
}

async function api<T>(f: typeof fetch, path: string, params: Record<string, string>): Promise<ApiList<T>> {
  const res = await f(`${API}/${path}?${new URLSearchParams(params)}`);
  const body = (await res.json()) as ApiList<T>;
  if (!res.ok) throw new Error(`YouTube API ${path} failed: ${body.error?.message ?? res.status}`);
  return body;
}

/** ISO-8601 duration ("PT4M28S") to seconds. */
export function parseDuration(iso: string): number {
  const m = iso.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return 0;
  const [, d, h, min, s] = m;
  return Number(d ?? 0) * 86400 + Number(h ?? 0) * 3600 + Number(min ?? 0) * 60 + Number(s ?? 0);
}

/**
 * The Data API has no "is this a Short" field, but every channel has a playlist of its Shorts:
 * the channel id with "UC" swapped for "UUSH". Returns null when that list can't be read, and
 * the caller falls back to length (Shorts are at most three minutes; most are under one).
 */
async function shortIds(f: typeof fetch, apiKey: string, channelId: string, max: number): Promise<Set<string> | null> {
  if (!channelId.startsWith("UC")) return null;
  const ids = new Set<string>();
  let pageToken: string | undefined;
  try {
    do {
      const page = await api<PlaylistItem>(f, "playlistItems", {
        part: "contentDetails",
        playlistId: `UUSH${channelId.slice(2)}`,
        maxResults: "50",
        key: apiKey,
        ...(pageToken ? { pageToken } : {}),
      });
      for (const item of page.items ?? []) ids.add(item.contentDetails.videoId);
      pageToken = page.nextPageToken;
    } while (pageToken && ids.size < max);
  } catch {
    return null;
  }
  return ids;
}

interface ChannelItem {
  contentDetails: { relatedPlaylists: { uploads: string } };
  statistics: { videoCount: string; subscriberCount?: string; hiddenSubscriberCount: boolean; viewCount: string };
}
interface PlaylistItem {
  contentDetails: { videoId: string };
}
interface VideoItem {
  id: string;
  snippet: {
    title: string;
    description: string;
    publishedAt: string;
    thumbnails: Record<string, { url: string; width: number; height: number }>;
  };
  contentDetails: { duration: string };
  statistics: { viewCount?: string };
}

export async function syncYouTube(db: D1Database, opts: YouTubeSyncOptions): Promise<YouTubeSyncResult> {
  const f = opts.fetch ?? fetch;

  const channel = await api<ChannelItem>(f, "channels", {
    part: "contentDetails,statistics",
    id: opts.channelId,
    key: opts.apiKey,
  });
  const ch = channel.items?.[0];
  if (!ch) throw new Error(`YouTube channel ${opts.channelId} was not found`);

  // While some uploads are missing here (the first sync, or after a change), read the whole
  // channel; after that, the newest 50 are enough.
  const stored = await db.prepare("SELECT COUNT(*) AS n FROM videos").first<{ n: number }>();
  const maxVideos = opts.maxVideos ?? ((stored?.n ?? 0) < Number(ch.statistics.videoCount) ? 1000 : 50);

  // Newest uploads first.
  const ids: string[] = [];
  let pageToken: string | undefined;
  do {
    const page = await api<PlaylistItem>(f, "playlistItems", {
      part: "contentDetails",
      playlistId: ch.contentDetails.relatedPlaylists.uploads,
      maxResults: "50",
      key: opts.apiKey,
      ...(pageToken ? { pageToken } : {}),
    });
    ids.push(...(page.items ?? []).map((i) => i.contentDetails.videoId));
    pageToken = page.nextPageToken;
  } while (pageToken && ids.length < maxVideos);

  // Shorts are often older than the newest long videos, so look further back for them.
  const shorts = await shortIds(f, opts.apiKey, opts.channelId, maxVideos * 4);

  const syncedAt = new Date().toISOString();
  const videos: Omit<Video, "postId">[] = [];
  for (let i = 0; i < Math.min(ids.length, maxVideos); i += 50) {
    const batch = await api<VideoItem>(f, "videos", {
      part: "snippet,contentDetails,statistics",
      id: ids.slice(i, i + 50).join(","),
      key: opts.apiKey,
    });
    for (const item of batch.items ?? []) {
      const seconds = parseDuration(item.contentDetails.duration);
      const thumbs = item.snippet.thumbnails;
      const thumb = thumbs.maxres ?? thumbs.standard ?? thumbs.high ?? thumbs.medium ?? thumbs.default;
      videos.push({
        youtubeId: item.id,
        kind: (shorts ? shorts.has(item.id) : seconds <= 60) ? "short" : "video",
        title: item.snippet.title,
        description: item.snippet.description,
        publishedAt: new Date(item.snippet.publishedAt).toISOString(),
        thumbnailUrl: thumb?.url ?? null,
        viewCount: Number(item.statistics.viewCount ?? 0),
        durationSeconds: seconds,
        chapters: parseChapters(item.snippet.description),
        syncedAt,
      });
    }
  }

  const wasLong = await storedLongVideoIds(db, videos.map((v) => v.youtubeId));
  const { inserted } = await upsertVideos(db, videos);
  // An earlier sync may have taken a Short for a long video and started a draft for it.
  await removeMistakenDrafts(
    db,
    videos.filter((v) => v.kind === "short" && wasLong.has(v.youtubeId)).map((v) => v.youtubeId),
  );
  const insertedSet = new Set(inserted);
  const fresh = videos.filter((v) => insertedSet.has(v.youtubeId));

  // Every new long video becomes a draft post, ready for the written recipe.
  let draftsCreated = 0;
  for (const v of fresh.filter((v) => v.kind === "video")) {
    if (await createPostFromVideo(db, v.youtubeId)) draftsCreated++;
  }

  const stats = {
    videoCount: Number(ch.statistics.videoCount),
    subscriberCount: ch.statistics.hiddenSubscriberCount ? null : Number(ch.statistics.subscriberCount ?? 0),
    viewCount: Number(ch.statistics.viewCount),
  };
  await setSettings(db, {
    channel_video_count: String(stats.videoCount),
    channel_subscriber_count: stats.subscriberCount == null ? "" : String(stats.subscriberCount),
    channel_view_count: String(stats.viewCount),
    youtube_last_synced_at: syncedAt,
  });

  return {
    checked: videos.length,
    newVideos: fresh.filter((v) => v.kind === "video").length,
    newShorts: fresh.filter((v) => v.kind === "short").length,
    draftsCreated,
    channel: stats,
  };
}
