import { NextResponse } from "next/server";

const API_URL = (process.env.API_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Serves a partner ad's logo from the API (keeps the API address private and the image same-origin). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return new NextResponse(null, { status: 404 });
  const res = await fetch(`${API_URL}/partner-ads/${id}/logo`, { next: { revalidate: 3600 } }).catch(() => null);
  if (!res?.ok) return new NextResponse(null, { status: 404 });
  return new NextResponse(await res.arrayBuffer(), {
    headers: { "content-type": res.headers.get("content-type") ?? "image/png", "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff" },
  });
}
