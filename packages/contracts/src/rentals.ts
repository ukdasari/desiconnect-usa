import { z } from "zod";
import { phoneSchema, uuidSchema } from "./schemas";

/**
 * Party Rentals: any business can rent out chairs, tables, decor, stages, DJ setups and more. Customers pick
 * dates, items and bundles, choose pickup or delivery and send a request; the seller confirms and collects
 * payment directly. Prices are per day; confirmed requests hold the items so they can't be double-booked.
 */
export const RENTAL_CATEGORIES = [
  { slug: "chairs", name: "Chairs" },
  { slug: "tables", name: "Tables" },
  { slug: "linens", name: "Linens & covers" },
  { slug: "decor", name: "Decor & centerpieces" },
  { slug: "stages", name: "Stages, mandaps & backdrops" },
  { slug: "stands", name: "Stands & displays" },
  { slug: "lighting", name: "Lighting" },
  { slug: "dj-sound", name: "DJ & sound" },
  { slug: "tents", name: "Tents & canopies" },
  { slug: "other", name: "Other" },
] as const;
export type RentalCategory = (typeof RENTAL_CATEGORIES)[number]["slug"];
const CATEGORY_SLUGS = RENTAL_CATEGORIES.map((c) => c.slug) as [RentalCategory, ...RentalCategory[]];
export const rentalCategoryName = (slug: string) => RENTAL_CATEGORIES.find((c) => c.slug === slug)?.name ?? "Other";

export const RENTAL_REQUEST_STATUSES = ["REQUESTED", "CONFIRMED", "DECLINED", "CANCELLED", "COMPLETED"] as const;
export type RentalRequestStatus = (typeof RENTAL_REQUEST_STATUSES)[number];
export const RENTAL_FULFILLMENT = ["PICKUP", "DELIVERY"] as const;
export type RentalFulfillment = (typeof RENTAL_FULFILLMENT)[number];

/** Longest rental one request can cover, and how far ahead people can book. */
export const RENTAL_MAX_DAYS = 14;
export const RENTAL_MAX_AHEAD_DAYS = 365;

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");
const dollars = (max: number) => z.coerce.number().min(0, "Can't be negative").max(max, `Up to $${max.toLocaleString()}`);
const optionalDollars = (max: number) => z.union([z.literal(""), z.null(), dollars(max)]).optional().transform((v) => (v === "" || v === null || v === undefined ? null : v));

/** Whole days covered by a rental, inclusive: Sat→Sun is 2 days. */
export function rentalDays(startDate: string, endDate: string): number {
  return Math.round((Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86_400_000) + 1;
}

export const rentalItemSchema = z.object({
  name: z.string().trim().min(2, "Name the item").max(80),
  description: z.string().trim().max(1000).optional().default(""),
  category: z.enum(CATEGORY_SLUGS),
  pricePerDay: dollars(100_000),
  deposit: optionalDollars(100_000),
  quantity: z.coerce.number().int("Whole numbers only").min(1, "You need at least 1").max(10_000),
  active: z.preprocess((v) => v === undefined ? true : v === true || v === "true" || v === "on", z.boolean()).optional().default(true),
});
export type RentalItemInput = z.infer<typeof rentalItemSchema>;

export const rentalPackageSchema = z.object({
  name: z.string().trim().min(2, "Name the package").max(80),
  description: z.string().trim().max(1000).optional().default(""),
  pricePerDay: dollars(1_000_000),
  items: z.array(z.object({ itemId: uuidSchema, quantity: z.coerce.number().int().min(1).max(10_000) })).min(1, "Add at least one item").max(30),
  active: z.boolean().optional().default(true),
});
export type RentalPackageInput = z.infer<typeof rentalPackageSchema>;

export const rentalSettingsSchema = z
  .object({
    rentalsEnabled: z.boolean(),
    pickup: z.boolean(),
    delivery: z.boolean(),
    deliveryFee: optionalDollars(10_000),
    minimumOrder: optionalDollars(100_000),
    leadDays: z.coerce.number().int().min(0).max(60).default(2),
    pickupArea: z.string().trim().max(120).optional().default(""),
    notes: z.string().trim().max(1000).optional().default(""),
  })
  .refine((v) => !v.rentalsEnabled || v.pickup || v.delivery, { message: "Offer pickup, delivery or both", path: ["pickup"] });
export type RentalSettingsInput = z.infer<typeof rentalSettingsSchema>;

export const rentalRequestSchema = z
  .object({
    providerId: uuidSchema,
    startDate: dateOnly,
    endDate: dateOnly,
    fulfillment: z.enum(RENTAL_FULFILLMENT),
    address: z.string().trim().max(300).optional().default(""),
    eventType: z.string().trim().max(80).optional().default(""),
    notes: z.string().trim().max(1000).optional().default(""),
    phone: phoneSchema,
    lines: z
      .array(
        z
          .object({ itemId: uuidSchema.optional(), packageId: uuidSchema.optional(), quantity: z.coerce.number().int().min(1).max(10_000) })
          .refine((l) => Boolean(l.itemId) !== Boolean(l.packageId), "Each line is one item or one package"),
      )
      .min(1, "Add at least one item")
      .max(50),
  })
  .superRefine((v, ctx) => {
    const days = rentalDays(v.startDate, v.endDate);
    if (!(days >= 1)) ctx.addIssue({ code: "custom", path: ["endDate"], message: "Return date must be on or after the start date" });
    else if (days > RENTAL_MAX_DAYS) ctx.addIssue({ code: "custom", path: ["endDate"], message: `Rentals can be up to ${RENTAL_MAX_DAYS} days` });
    if (v.fulfillment === "DELIVERY" && v.address.length < 5) ctx.addIssue({ code: "custom", path: ["address"], message: "Add the delivery address" });
  });
export type RentalRequestInput = z.infer<typeof rentalRequestSchema>;

export const rentalDecisionSchema = z.object({
  status: z.enum(["CONFIRMED", "DECLINED", "COMPLETED", "CANCELLED"]),
  note: z.string().trim().max(500).optional().default(""),
});
export type RentalDecisionInput = z.infer<typeof rentalDecisionSchema>;

// ------------------------------------------------------------------ DTOs

export interface RentalItemDto {
  id: string;
  providerId: string;
  businessName: string;
  name: string;
  description: string;
  category: RentalCategory;
  categoryName: string;
  pricePerDayCents: number;
  depositCents: number | null;
  quantity: number;
  /** For the dates asked about; equals quantity when no dates were given. */
  available: number;
  photoUrl: string | null;
  active: boolean;
}

export interface RentalPackageDto {
  id: string;
  providerId: string;
  name: string;
  description: string;
  pricePerDayCents: number;
  items: { itemId: string; name: string; quantity: number }[];
  /** How many of this package can still go out on the dates asked about. */
  available: number;
  active: boolean;
}

export interface RentalShopSummaryDto {
  providerId: string;
  businessName: string;
  city: string | null;
  verified: boolean;
  pickup: boolean;
  delivery: boolean;
  deliveryFeeCents: number | null;
  itemCount: number;
  fromPricePerDayCents: number | null;
  categories: RentalCategory[];
  photoUrl: string | null;
}

export interface RentalShopDto extends RentalShopSummaryDto {
  minimumOrderCents: number | null;
  leadDays: number;
  pickupArea: string | null;
  notes: string | null;
  items: RentalItemDto[];
  packages: RentalPackageDto[];
}

export interface RentalSettingsDto {
  rentalsEnabled: boolean;
  pickup: boolean;
  delivery: boolean;
  deliveryFeeCents: number | null;
  minimumOrderCents: number | null;
  leadDays: number;
  pickupArea: string;
  notes: string;
}

export interface RentalRequestDto {
  id: string;
  providerId: string;
  businessName: string;
  status: RentalRequestStatus;
  startDate: string;
  endDate: string;
  days: number;
  fulfillment: RentalFulfillment;
  /** Shown to the seller; the customer sees their own. */
  address: string | null;
  eventType: string | null;
  notes: string | null;
  phone: string | null;
  customerName: string | null;
  lines: { name: string; quantity: number; unitPricePerDayCents: number; lineTotalCents: number; packageId: string | null; itemId: string | null }[];
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  sellerNote: string | null;
  createdAt: string;
}
