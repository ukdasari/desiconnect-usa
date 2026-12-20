import { NextResponse } from "next/server";

const API_URL = (process.env.API_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Serves a rental item's photo from the API (same-origin, API address stays private). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return new NextResponse(null, { status: 404 });
  const res = await fetch(`${API_URL}/rentals/items/${id}/photo`, { next: { revalidate: 600 } }).catch(() => null);
  if (!res?.ok) return new NextResponse(null, { status: 404 });
  return new NextResponse(await res.arrayBuffer(), {
    headers: { "content-type": res.headers.get("content-type") ?? "image/jpeg", "cache-control": "public, max-age=600", "x-content-type-options": "nosniff" },
  });
}
