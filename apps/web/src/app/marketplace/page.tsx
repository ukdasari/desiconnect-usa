import type { Metadata } from "next";
import Link from "next/link";
import { MARKET_CATEGORIES, type MarketPostDto } from "@desiconnect/contracts";
import { Badge, ButtonLink, EmptyState, Input } from "@/components/ui";
import { api } from "@/lib/api";
import { relativeTime } from "@/lib/format";
import { getMarket } from "@/lib/market";
import { priceLabel } from "@/lib/marketplace";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Buy, sell & free",
  description: "Buy and sell furniture, kids' things, Indian clothes, cars and more with Desi families nearby, or give things away free.",
};

type Search = { category?: string; q?: string; free?: string; page?: string };

export default async function MarketplacePage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const market = await getMarket();
  const category = MARKET_CATEGORIES.some((c) => c.slug === sp.category) ? sp.category : undefined;
  const q = sp.q?.trim().slice(0, 80) || undefined;
  const free = sp.free === "1";
  const page = Math.max(1, Number(sp.page) || 1);
  const data = (
    await api<{ posts: MarketPostDto[]; total: number; pageSize: number }>("/marketplace", { query: { market: market.slug, category, q, free: free ? "1" : undefined, page } }).catch(() => ({ data: { posts: [], total: 0, pageSize: 24 } }))
  ).data;
  const href = (o: Partial<Search>) => {
    const p = new URLSearchParams();
    const merged = { category, q, free: free ? "1" : undefined, ...o };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return `/marketplace${s ? `?${s}` : ""}`;
  };
  const pages = Math.ceil(data.total / data.pageSize);
  const chip = (active: boolean) => cn("shrink-0 rounded-full border px-4 py-2 text-sm font-semibold", active ? "border-marigold bg-marigold/15" : "border-line hover:border-ink-2");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-leaf/15 via-surface to-marigold/20 p-6 sm:p-10">
        <img src="/categories/classifieds.webp" alt="" aria-hidden width={256} height={256} className="pointer-events-none absolute right-6 top-4 hidden size-32 object-contain md:block lg:size-40" />
        <p className="text-sm font-bold uppercase tracking-wide text-ink-2">Buy, sell &amp; free · {market.name}</p>
        <h1 className="mt-2 max-w-2xl font-display text-3xl font-bold sm:text-4xl">Pass it on to a Desi family nearby</h1>
        <p className="mt-2 max-w-2xl text-ink-2">Furniture, kids&apos; things, lehengas, cars and more. Message sellers privately; your phone and email stay hidden.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <form action="/marketplace" className="flex flex-1 gap-2">
            {category ? <input type="hidden" name="category" value={category} /> : null}
            {free ? <input type="hidden" name="free" value="1" /> : null}
            <label htmlFor="mq" className="sr-only">Search items</label>
            <Input id="mq" name="q" defaultValue={q} placeholder="Sofa, crib, saree, Camry…" />
            <button className="min-h-11 shrink-0 rounded-full bg-ink px-5 font-semibold text-surface">Search</button>
          </form>
          <ButtonLink href="/marketplace/new">+ Post an item</ButtonLink>
        </div>
      </section>

      <nav aria-label="Categories" className="mt-6 flex gap-2 overflow-x-auto pb-1">
        <Link href={href({ category: undefined, free: undefined, page: undefined })} aria-current={!category && !free ? "page" : undefined} className={chip(!category && !free)}>All</Link>
        <Link href={href({ free: free ? undefined : "1", page: undefined })} aria-current={free ? "page" : undefined} className={chip(free)}>🎁 Free</Link>
        {MARKET_CATEGORIES.map((c) => (
          <Link key={c.slug} href={href({ category: category === c.slug ? undefined : c.slug, page: undefined })} aria-current={category === c.slug ? "page" : undefined} className={chip(category === c.slug)}>{c.icon} {c.name}</Link>
        ))}
      </nav>

      {data.posts.length ? (
        <>
          <p className="mt-6 text-sm text-ink-2">{data.total} item{data.total === 1 ? "" : "s"}{q ? ` for "${q}"` : ""}</p>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {data.posts.map((p) => (
              <li key={p.id}>
                <Link href={`/marketplace/${p.id}`} className="block h-full overflow-hidden rounded-2xl border border-line bg-surface hover:border-marigold">
                  {p.photoUrls[0] ? (
                    <img src={p.photoUrls[0]} alt={p.title} className="aspect-square w-full object-cover" loading="lazy" />
                  ) : (
                    <div aria-hidden className="grid aspect-square place-items-center bg-leaf/10 text-5xl">{MARKET_CATEGORIES.find((c) => c.slug === p.category)?.icon ?? "📦"}</div>
                  )}
                  <div className="p-3">
                    <p className="flex items-center gap-2 font-bold">{p.free ? <Badge tone="leaf">Free</Badge> : priceLabel(p)}{p.negotiable ? <span className="text-xs font-normal text-ink-2">or best offer</span> : null}</p>
                    <p className="mt-0.5 line-clamp-2 text-sm font-semibold">{p.title}</p>
                    <p className="mt-1 text-xs text-ink-2">{p.area} · {relativeTime(p.createdAt)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {pages > 1 ? (
            <nav aria-label="Pages" className="mt-6 flex justify-center gap-3 text-sm font-semibold">
              {page > 1 ? <Link href={href({ page: String(page - 1) })} className="rounded-full border border-line px-4 py-2">← Newer</Link> : null}
              {page < pages ? <Link href={href({ page: String(page + 1) })} className="rounded-full border border-line px-4 py-2">Older →</Link> : null}
            </nav>
          ) : null}
        </>
      ) : (
        <div className="mt-8">
          <EmptyState title={q || category || free ? "Nothing matches yet" : `Be the first to post in ${market.name}`} action={<ButtonLink href="/marketplace/new">Post an item</ButtonLink>}>
            Moving, decluttering or outgrown baby gear? Post it in a minute: sell it, or give it to a family who needs it.
          </EmptyState>
        </div>
      )}
    </div>
  );
}
