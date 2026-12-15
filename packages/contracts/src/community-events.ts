import { z } from "zod";

// Real upcoming community events, kept in packages/database/prisma/seed/community-events.json.
// A scheduled research task updates that file; the API pulls it from GitHub every 12 hours
// (POST /internal/community-events/sync) and the database seed loads it too.

const isoWithOffset = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?([+-]\d{2}:\d{2}|Z)$/, "Use an ISO time with its UTC offset, e.g. 2027-01-16T08:00:00-06:00");

export const COMMUNITY_EVENT_SUBCATEGORIES = ["festivals", "concerts", "religious", "networking", "kids-family"] as const;

export const communityEventSchema = z
  .object({
    title: z.string().trim().min(4).max(160),
    organizer: z.string().trim().min(2).max(160),
    sub: z.enum(COMMUNITY_EVENT_SUBCATEGORIES),
    city: z.string().trim().min(2).max(80),
    state: z.string().regex(/^[A-Z]{2}$/),
    venue: z.string().trim().min(2).max(200),
    address: z.string().trim().max(200).optional(),
    startAt: isoWithOffset,
    endAt: isoWithOffset.optional(),
    isFree: z.boolean(),
    priceText: z.string().trim().max(80).optional(),
    languages: z.array(z.string().trim().min(2).max(40)).min(1).max(6),
    about: z.string().trim().min(10).max(600),
    /** Where the event was found, so people can check it with the organizer. Must be https. */
    source: z.string().url().max(500).refine((u) => u.startsWith("https://"), "The source must be an https link"),
  })
  .refine((e) => !e.endAt || Date.parse(e.endAt) >= Date.parse(e.startAt), { message: "endAt must be after startAt", path: ["endAt"] });

export type CommunityEvent = z.infer<typeof communityEventSchema>;

export const communityEventsFileSchema = z.array(communityEventSchema).max(300);
