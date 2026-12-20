import { z } from "zod";

/** Buy, sell & free: community classifieds between members. */
export const MARKET_CATEGORIES = [
  { slug: "furniture", name: "Furniture", icon: "🛋️" },
  { slug: "electronics", name: "Electronics", icon: "📱" },
  { slug: "home-kitchen", name: "Home & kitchen", icon: "🍳" },
  { slug: "kids-baby", name: "Kids & baby", icon: "🧸" },
  { slug: "clothing", name: "Indian clothing & jewelry", icon: "🥻" },
  { slug: "vehicles", name: "Cars & bikes", icon: "🚗" },
  { slug: "books-study", name: "Books & study", icon: "📚" },
  { slug: "sports-outdoor", name: "Sports & outdoor", icon: "🏏" },
  { slug: "puja-festival", name: "Puja & festival items", icon: "🪔" },
  { slug: "other", name: "Other", icon: "📦" },
] as const;
export type MarketCategory = (typeof MARKET_CATEGORIES)[number]["slug"];
const CATEGORY_SLUGS = MARKET_CATEGORIES.map((c) => c.slug) as [MarketCategory, ...MarketCategory[]];
export const marketCategoryName = (slug: string) => MARKET_CATEGORIES.find((c) => c.slug === slug)?.name ?? "Other";

export const MARKET_CONDITIONS = [
  { value: "NEW", label: "New" },
  { value: "LIKE_NEW", label: "Like new" },
  { value: "GOOD", label: "Good" },
  { value: "FAIR", label: "Fair" },
] as const;
export type MarketCondition = (typeof MARKET_CONDITIONS)[number]["value"];
export const MARKET_POST_STATUSES = ["ACTIVE", "SOLD", "REMOVED", "EXPIRED"] as const;
export type MarketPostStatus = (typeof MARKET_POST_STATUSES)[number];

/** Posts stay up this many days, then expire unless the seller renews them. */
export const MARKET_POST_DAYS = 30;
export const MARKET_MAX_PHOTOS = 4;
export const MARKET_MAX_ACTIVE_POSTS = 20;

const text = (max: number) => z.string().trim().max(max);
const money = z
  .union([z.number(), z.string()])
  .transform((v) => (typeof v === "string" ? v.replace(/[$,\s]/g, "") : String(v)))
  .refine((v) => v === "" || /^\d+(\.\d{1,2})?$/.test(v), "Enter an amount like 25 or 25.50")
  .transform((v) => (v === "" ? null : Number(v)))
  .refine((v) => v === null || v <= 500_000, "That's more than we allow here");
const flag = z.union([z.boolean(), z.literal("true"), z.literal("false"), z.literal("on")]).transform((v) => v === true || v === "true" || v === "on");

export const marketPostSchema = z
  .object({
    title: text(80).min(3, "Add a short title"),
    description: text(2000).min(10, "Describe the item in a sentence or two"),
    category: z.enum(CATEGORY_SLUGS),
    condition: z.enum(["NEW", "LIKE_NEW", "GOOD", "FAIR"]).default("GOOD"),
    free: flag.default(false),
    price: money.optional().transform((v) => v ?? null),
    negotiable: flag.default(false),
    market: z.string().trim().min(2).max(20),
    area: text(60).min(2, "Add your city or neighborhood"),
    pickupOnly: flag.default(true),
  })
  .superRefine((v, ctx) => {
    if (!v.free && (v.price === null || v.price <= 0)) ctx.addIssue({ code: "custom", path: ["price"], message: "Add a price, or mark it free" });
  });
export type MarketPostInput = z.infer<typeof marketPostSchema>;

export const marketStatusSchema = z.object({ status: z.enum(["ACTIVE", "SOLD"]) });

export const marketMessageSchema = z.object({ body: text(1000).min(1, "Write a message") });
export type MarketMessageInput = z.infer<typeof marketMessageSchema>;

export interface MarketPostDto {
  id: string;
  title: string;
  description: string;
  category: MarketCategory;
  categoryName: string;
  condition: MarketCondition;
  free: boolean;
  priceCents: number | null;
  negotiable: boolean;
  market: string;
  area: string;
  pickupOnly: boolean;
  status: MarketPostStatus;
  photoUrls: string[];
  sellerName: string;
  sellerSince: string;
  mine: boolean;
  createdAt: string;
  expiresAt: string;
}

export interface MarketThreadDto {
  id: string;
  postId: string;
  postTitle: string;
  postStatus: MarketPostStatus;
  photoUrl: string | null;
  /** The other person in the conversation. */
  withName: string;
  role: "buyer" | "seller";
  lastMessage: string;
  lastAt: string;
  unread: boolean;
}

export interface MarketMessageDto {
  id: string;
  body: string;
  mine: boolean;
  createdAt: string;
}
