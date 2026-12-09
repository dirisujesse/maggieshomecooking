import type { Collection, Deal, Order, PostWithMedia, Product, Settings, Video } from "@maggies/core";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
  });
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new ApiError(data.error ?? `Request failed (${res.status})`, res.status);
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>("PUT", path, body),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  del: <T = void>(path: string) => request<T>("DELETE", path),
};

export interface Me {
  email: string;
  ownerName: string;
  siteUrl: string;
  mediaKitUrl: string | null;
  counts: { youtubeQueue: number; needsRecipe: number };
}

export interface QueueItem {
  video: Video;
  action: "edit" | "create" | "attach";
  post: { id: string; title: string } | null;
}

export interface Overview {
  ownerName: string;
  nextUpload: string;
  stats: {
    channelVideos: number | null;
    withoutPost: number;
    postsPublished: number;
    customPublished: number;
    videoPublished: number;
    ordersThisMonth: number;
    revenueThisMonthKobo: number;
    openDeals: number;
    pipelineKobo: number;
  };
  queue: QueueItem[];
  comingUp: { date: string; title: string; detail: string; postId: string | null; tone: "tomato" | "cocoa" }[];
  orders: Order[];
  enquiry: Deal | null;
  lastSyncedAt: string | null;
}

export interface PostList {
  posts: PostWithMedia[];
  total: number;
  page: number;
  perPage: number;
}

export interface SupporterSummary {
  monthlySupporters: number;
  thisMonthKobo: number;
  creditNames: string[];
}

export interface SyncResult {
  checked: number;
  newVideos: number;
  newShorts: number;
  draftsCreated: number;
}

export type { Collection, Deal, Order, PostWithMedia, Product, Settings, Video };
