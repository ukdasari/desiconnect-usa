// Real upcoming Desi community events (Dallas–Fort Worth, New Jersey and other markets), kept in
// community-events.json next to this file. A scheduled research task updates the JSON; production pulls
// it from GitHub every 12 hours (POST /internal/community-events/sync), and the seed loads it too.
//
// Rules for the JSON (enforced by communityEventSchema in @desiconnect/contracts):
// - Only events with a stated date and a public https source. Venue "Venue to be announced" when unknown.
// - Times are local, written with their UTC offset (Central −06:00/−05:00, Eastern −05:00/−04:00).
// - 1StopDesi is not the organizer; the listing says so and the organizer can claim it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { communityEventsFileSchema, type CommunityEvent } from "@desiconnect/contracts";

export type CommunityEventSeed = CommunityEvent;

export const COMMUNITY_EVENTS: CommunityEventSeed[] = communityEventsFileSchema.parse(
  JSON.parse(readFileSync(join(__dirname, "community-events.json"), "utf8")),
);
