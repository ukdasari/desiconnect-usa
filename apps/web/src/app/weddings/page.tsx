import { redirect } from "next/navigation";

/** Short address for the Wedding & Event Services page. */
export default async function WeddingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) if (typeof v === "string") sp.set(k, v);
  const s = sp.toString();
  redirect(`/event-management${s ? `?${s}` : ""}`);
}
