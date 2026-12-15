export type PostStatus = "draft" | "scheduled" | "published";
export type VideoKind = "video" | "short";
export type CollectionTone = "tomato" | "green" | "neutral";
export type CollectionTheme = "tomato" | "cocoa" | "pepper" | "plain";

export interface Collection {
  slug: string;
  name: string;
  shortName: string;
  description: string;
  tone: CollectionTone;
  theme: CollectionTheme;
  icon: string;
  featured: boolean;
  sortOrder: number;
  startsOn: string | null;
  endsOn: string | null;
}

/** A chapter from a YouTube description. `at` is seconds from the start, or null when not yet known. */
export interface Chapter {
  at: number | null;
  title: string;
}

export interface Video {
  youtubeId: string;
  kind: VideoKind;
  title: string;
  description: string;
  publishedAt: string;
  thumbnailUrl: string | null;
  viewCount: number;
  durationSeconds: number;
  chapters: Chapter[];
  postId: string | null;
  syncedAt: string | null;
}

export interface Ingredient {
  amount: string;
  item: string;
}

export interface MethodStep {
  text: string;
  /** Seconds into the post's main video where this step is shown. */
  at: number | null;
}

export interface Recipe {
  prepMinutes: number | null;
  cookMinutes: number | null;
  serves: number | null;
  shoppingList: boolean;
  ingredients: Ingredient[];
  steps: MethodStep[];
}

export interface Post {
  id: string;
  slug: string;
  title: string;
  summary: string;
  bodyHtml: string;
  coverUrl: string | null;
  coverLabel: string | null;
  collectionSlug: string | null;
  status: PostStatus;
  publishAt: string | null;
  tags: string[];
  recipe: Recipe | null;
  featured: boolean;
  sponsored: boolean;
  sponsorName: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A post with the videos attached to it: at most one long video and any number of Shorts. */
export interface PostWithMedia extends Post {
  video: Video | null;
  shorts: Video[];
  collection: Collection | null;
  /** Views combined across the video and its Shorts. */
  viewCount: number;
  /** Visitors' star ratings; null until someone rates the post. */
  rating: RatingSummary | null;
}

export interface RatingSummary {
  /** Mean of the stars given, 1 to 5. */
  average: number;
  count: number;
}

export type ProductCategory = "wear" | "kitchen" | "pantry";
export type ProductStatus = "on_sale" | "coming_soon" | "hidden";

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  description: string;
  priceKobo: number | null;
  stock: number | null;
  status: ProductStatus;
  imageUrl: string | null;
  options: string[];
  badge: string | null;
  featured: boolean;
  sortOrder: number;
  waitlistCount?: number;
}

export type OrderStatus = "to_ship" | "shipped" | "delivered" | "cancelled";

export interface OrderItem {
  productId: string;
  name: string;
  option: string | null;
  quantity: number;
  priceKobo: number;
}

export interface Order {
  id: string;
  number: number;
  items: OrderItem[];
  totalKobo: number;
  status: OrderStatus;
  customerName: string | null;
  customerEmail: string | null;
  createdAt: string;
}

export type DealStage = "enquiry" | "proposal" | "confirmed" | "live" | "paid" | "lost";

export interface Deal {
  id: string;
  brand: string;
  product: string | null;
  contactName: string | null;
  email: string | null;
  format: string;
  budget: string | null;
  publishDate: string | null;
  message: string;
  stage: DealStage;
  valueKobo: number | null;
  filmDate: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type SupporterTier = "once" | "friend" | "family";

export interface Supporter {
  id: string;
  name: string;
  email: string | null;
  tier: SupporterTier;
  amountKobo: number;
  creditName: string | null;
  active: boolean;
  createdAt: string;
}

export type Settings = Record<string, string>;

export const PARTNERSHIP_FORMATS = [
  "Sponsored recipe",
  "Product integration",
  "Shorts & Reels bundle",
  "Series partner",
  "Not sure yet",
] as const;

export const DEAL_STAGES: { stage: DealStage; label: string }[] = [
  { stage: "enquiry", label: "Enquiry" },
  { stage: "proposal", label: "Proposal sent" },
  { stage: "confirmed", label: "Confirmed" },
  { stage: "live", label: "Live · awaiting payment" },
];

export const PRODUCT_CATEGORIES: { value: ProductCategory; label: string }[] = [
  { value: "wear", label: "Wear" },
  { value: "kitchen", label: "Kitchen" },
  { value: "pantry", label: "Pantry" },
];
