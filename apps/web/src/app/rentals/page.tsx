import type { Metadata } from "next";
import Link from "next/link";
import { RENTAL_CATEGORIES, type RentalItemDto, type RentalShopSummaryDto } from "@desiconnect/contracts";
import { Alert, Badge, ButtonLink, EmptyState, Input } from "@/components/ui";
import { api } from "@/lib/api";
import { getMarket } from "@/lib/market";
import { categoryIcon, datesQuery, isDate, money } from "@/lib/rentals";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Party rentals: chairs, tables, decor, DJ",
  description: "Rent chairs, tables, stage decor, stands, lighting and DJ sound from local desi businesses. Pick your dates, see what's free, and request pickup or delivery.",
};

type Search = { category?: string; q?: string; start?: string; end?: string };

export default async function RentalsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const market = await getMarket();
  // Dates in the user's market (US Central is close enough for a date picker floor).
  const today = new Date(Date.now() - 6 * 3600_000).toISOString().slice(0, 10);
  let start = isDate(sp.start) ? sp.start : undefined;
  let end = isDate(sp.end) ? sp.end : start;
  let dateError: string | null = null;
  if (start && start < today) dateError = "The start date has already passed. Pick today or a later date.";
  else if (start && end && end < start) dateError = "The return date is before the start date. Pick a return date on or after the start.";
  else if (!start && end) dateError = "Pick a start date as well as a return date.";
  if (dateError) { start = undefined; end = undefined; }
  const category = RENTAL_CATEGORIES.some((c) => c.slug === sp.category) ? sp.category : undefined;
  const q = sp.q?.trim().slice(0, 80) || undefined;
  const { shops, items } = (
    await api<{ shops: RentalShopSummaryDto[]; items: RentalItemDto[] }>("/rentals", { query: { market: market.slug, category, q, start, end } }).catch(() => ({ data: { shops: [], items: [] } }))
  ).data;
  const dq = datesQuery(start, end);
  const chip = (slug?: string) => {
    const p = new URLSearchParams();
    if (slug) p.set("category", slug);
    if (q) p.set("q", q);
    if (start) p.set("start", start);
    if (end) p.set("end", end);
    const s = p.toString();
    return `/rentals${s ? `?${s}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <section className="rounded-3xl bg-gradient-to-br from-marigold/25 via-surface to-peacock/15 p-6 sm:p-10">
        <p className="text-sm font-bold uppercase tracking-wide text-ink-2">Party rentals · {market.name}</p>
        <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Chairs, tables, decor &amp; DJ for your event</h1>
        <p className="mt-2 max-w-2xl text-ink-2">Pick your dates, see what&apos;s free, and send one request. The shop confirms and you pay them directly. No payment online.</p>
        <form action="/rentals" className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_10rem_auto]">
          {category ? <input type="hidden" name="category" value={category} /> : null}
          <label className="sr-only" htmlFor="rq">Search rentals</label>
          <Input id="rq" name="q" defaultValue={q} placeholder="Chiavari chairs, mandap, backdrop, DJ…" />
          <label className="sr-only" htmlFor="rs">Start date</label>
          <Input id="rs" name="start" type="date" min={today} defaultValue={dateError ? sp.start : start} aria-label="Start date" aria-invalid={dateError ? true : undefined} />
          <label className="sr-only" htmlFor="re">Return date</label>
          <Input id="re" name="end" type="date" min={start ?? today} defaultValue={dateError ? sp.end : end} aria-label="Return date" aria-invalid={dateError ? true : undefined} />
          <button className="min-h-11 rounded-full bg-marigold px-6 font-semibold text-[#1b1206]">Search</button>
        </form>
        {dateError ? <div className="mt-3"><Alert tone="danger" title="Check your dates">{dateError}</Alert></div> : null}
      </section>

      <nav aria-label="Rental categories" className="mt-6 flex gap-2 overflow-x-auto pb-1">
        <Link href={chip()} aria-current={!category ? "page" : undefined} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-semibold", !category ? "border-marigold bg-marigold/15" : "border-line hover:border-ink-2")}>All</Link>
        {RENTAL_CATEGORIES.map((c) => (
          <Link key={c.slug} href={chip(c.slug)} aria-current={category === c.slug ? "page" : undefined} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-semibold", category === c.slug ? "border-marigold bg-marigold/15" : "border-line hover:border-ink-2")}>{c.name}</Link>
        ))}
      </nav>

      {!shops.length ? (
        <div className="mt-8">
          <EmptyState title={`No rental shops in ${market.name} yet`} action={<ButtonLink href="/provider/rentals">Open a rental shop</ButtonLink>}>
            Own chairs, tables, decor or DJ gear? List them here and take requests from families planning events.
          </EmptyState>
        </div>
      ) : (
        <>
          <section aria-labelledby="shops-h" className="mt-8">
            <h2 id="shops-h" className="text-xl font-bold">Rental shops</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {shops.map((s) => (
                <li key={s.providerId}>
                  <Link href={`/rentals/shops/${s.providerId}${dq}`} className="block h-full rounded-2xl border border-line bg-surface p-5 hover:border-marigold">
                    <div className="flex items-start gap-4">
                      {s.photoUrl ? (
                        <img src={s.photoUrl} alt="" className="h-16 w-16 rounded-xl object-cover" loading="lazy" />
                      ) : <div aria-hidden className="grid h-16 w-16 place-items-center rounded-xl bg-marigold/15 text-2xl">🎉</div>}
                      <div className="min-w-0">
                        <p className="font-bold">{s.businessName}</p>
                        <p className="text-sm text-ink-2">{[s.city, `${s.itemCount} item${s.itemCount === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}</p>
                        {s.fromPricePerDayCents != null ? <p className="mt-1 text-sm font-semibold">From {money(s.fromPricePerDayCents)}/day</p> : null}
                      </div>
                    </div>
                    <p className="mt-3 flex flex-wrap gap-1.5">
                      {s.pickup ? <Badge>Pickup</Badge> : null}
                      {s.delivery ? <Badge tone="peacock">Delivery{s.deliveryFeeCents ? ` ${money(s.deliveryFeeCents)}` : ""}</Badge> : null}
                      {s.categories.slice(0, 3).map((c) => <Badge key={c} tone="marigold">{RENTAL_CATEGORIES.find((x) => x.slug === c)?.name ?? c}</Badge>)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="items-h" className="mt-10">
            <h2 id="items-h" className="text-xl font-bold">{q || category ? "Matching items" : "Popular items"}{start ? " for your dates" : ""}</h2>
            {items.length ? (
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {items.map((i) => (
                  <li key={i.id}>
                    <Link href={`/rentals/shops/${i.providerId}${dq}#items-h`} className="block h-full overflow-hidden rounded-2xl border border-line bg-surface hover:border-marigold">
                      {i.photoUrl ? (
                        <img src={i.photoUrl} alt={i.name} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                      ) : <div aria-hidden className="grid aspect-[4/3] place-items-center bg-marigold/10 text-4xl">{categoryIcon(i.category)}</div>}
                      <div className="p-4">
                        <p className="font-semibold">{i.name}</p>
                        <p className="text-sm text-ink-2">{i.businessName}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-bold">{money(i.pricePerDayCents)}/day</span>
                          {start ? (i.available > 0 ? <Badge tone="leaf">{i.available} free</Badge> : <Badge tone="kumkum">Booked</Badge>) : null}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-ink-2">Nothing matches. Try another word or category.</p>}
          </section>
        </>
      )}
    </div>
  );
}
