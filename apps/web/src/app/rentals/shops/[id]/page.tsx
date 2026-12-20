import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { RentalShopDto } from "@desiconnect/contracts";
import { RentalOrderForm } from "@/components/rentals";
import { Badge } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { datesQuery, isDate, money } from "@/lib/rentals";
import { getMe } from "@/lib/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function load(id: string, start?: string, end?: string) {
  if (!UUID.test(id)) notFound();
  try {
    return (await api<RentalShopDto>(`/rentals/shops/${id}`, { query: { start, end } })).data;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const shop = await load(id);
  return { title: `${shop.businessName} · Party rentals`, description: `Rent ${shop.items.slice(0, 4).map((i) => i.name.toLowerCase()).join(", ")} and more from ${shop.businessName}${shop.city ? ` in ${shop.city}` : ""}.` };
}

export default async function RentalShopPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ start?: string; end?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const start = isDate(sp.start) ? sp.start : undefined;
  const end = isDate(sp.end) ? sp.end : start;
  const [shop, me] = await Promise.all([load(id, start, end), getMe()]);
  const back = `/rentals/shops/${id}${datesQuery(start, end)}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav aria-label="Breadcrumb" className="text-sm text-ink-2"><Link href={`/rentals${datesQuery(start, end)}`} className="hover:underline">Party rentals</Link> / {shop.businessName}</nav>
      <header className="mt-3">
        <h1 className="font-display text-3xl font-bold">{shop.businessName}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-2">
          {shop.city ? <span>{shop.city}</span> : null}
          {shop.verified ? <Badge tone="leaf">Verified business</Badge> : null}
          {shop.pickup ? <Badge>Pickup{shop.pickupArea ? ` · ${shop.pickupArea}` : ""}</Badge> : null}
          {shop.delivery ? <Badge tone="peacock">Delivery{shop.deliveryFeeCents ? ` · ${money(shop.deliveryFeeCents)}` : ""}</Badge> : null}
          {shop.minimumOrderCents ? <Badge tone="marigold">Min order {money(shop.minimumOrderCents)}</Badge> : null}
        </p>
        {shop.notes ? <p className="mt-3 max-w-3xl whitespace-pre-line text-sm">{shop.notes}</p> : null}
        <p className="mt-2 text-sm"><Link href={`/providers/${shop.providerId}`} className="font-semibold text-peacock hover:underline">Business profile &amp; reviews</Link></p>
      </header>
      {shop.items.length ? (
        <RentalOrderForm shop={shop} start={start} end={end} signedIn={Boolean(me)} back={back} defaultPhone={me?.phone} />
      ) : (
        <p className="mt-8 text-ink-2">This shop hasn&apos;t added items yet.</p>
      )}
    </div>
  );
}
