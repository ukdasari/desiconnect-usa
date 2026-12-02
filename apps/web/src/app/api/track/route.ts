import { NextResponse, type NextRequest } from "next/server";
import { api } from "@/lib/api";

const EVENTS = new Set(["view", "contact", "share"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless/i;

/** Counts listing views, contact taps and shares (sent with navigator.sendBeacon). Always answers 204. */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { listingId?: string; event?: string };
    const ua = req.headers.get("user-agent") ?? "";
    if (body.listingId && UUID.test(body.listingId) && body.event && EVENTS.has(body.event) && !BOT.test(ua)) {
      await api(`/listings/${body.listingId}/track`, { method: "POST", body: { event: body.event } });
    }
  } catch {
    // Counting is best-effort.
  }
  return new NextResponse(null, { status: 204 });
}
