import type { Metadata } from "next";
import { SOCIAL_SAME_AS } from "@/lib/social-links";
import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowRight, MapPin, Search } from "lucide-react";
import { LIVE_MARKETS, marketForLocation, type Market, type MarketStatsDto, type PartnerAdDto } from "@desiconnect/contracts";
import { AppStoreLink } from "@/components/app-store-link";
import { JsonLd } from "@/components/json-ld";
import { apiOrNull } from "@/lib/api";
import { imageSrc, PARTNERS, type Partner } from "@/lib/partners";
import { siteUrl } from "@/lib/seo";
import { LOCATION_COOKIE } from "@/lib/session";

export const metadata: Metadata = {
  title: { absolute: "1StopDesi: the Desi community marketplace, city by city" },
  description: `Indian and South Asian restaurants, temples, grocery stores, services, events and sponsors in ${LIVE_MARKETS.length} US cities, from ${LIVE_MARKETS.slice(0, 4).map((m) => m.name).join(", ")} to ${LIVE_MARKETS[LIVE_MARKETS.length - 1]!.name}. Pick your city.`,
  alternates: { canonical: "/" },
};

interface CityStats {
  total: number;
  food: number;
  community: number;
  shopping: number;
}

function toStats(s: MarketStatsDto | undefined): CityStats {
  const n = (slug: string) => s?.byCategory[slug] ?? 0;
  return { total: s?.total ?? 0, food: n("food"), community: n("community"), shopping: n("shopping") };
}

function sponsorsFor(m: Market, ads: PartnerAdDto[]): Partner[] {
  return [
    ...PARTNERS.filter((p) => (p.market ?? "dfw") === m.slug),
    ...ads.filter((a) => a.market === m.slug).map((a) => ({ name: a.name, kind: "Partner", href: a.url, logo: a.logoUrl, tile: a.tileColor ?? undefined })),
  ];
}

/** 1stopdesi.com: pick a city. Each city has its own pages, listings and sponsors (/dfw, /nj). */
export default async function CityChooser() {
  const raw = (await cookies()).get(LOCATION_COOKIE)?.value;
  let saved: Market | null = null;
  try {
    const loc = raw ? (JSON.parse(raw) as { city?: string; state?: string }) : null;
    if (loc?.city || loc?.state) saved = marketForLocation(loc.city, loc.state);
  } catch {
    saved = null;
  }
  const [allStats, ads] = await Promise.all([
    apiOrNull<MarketStatsDto[]>("/markets/stats", { auth: false, revalidate: 300 }).then((r) => r?.data ?? []).catch(() => []),
    apiOrNull<PartnerAdDto[]>("/partner-ads", { auth: false, revalidate: 300 }).then((r) => r?.data ?? []).catch(() => []),
  ]);
  const all = LIVE_MARKETS.map((m) => ({ m, stats: toStats(allStats.find((x) => x.market === m.slug)), sponsors: sponsorsFor(m, ads) }));
  // Cities with listings get a full card; every city is in the grid below.
  const cities = all.filter((c) => c.stats.food + c.stats.community + c.stats.shopping > 0 || c.sponsors.length > 0);
  const base = siteUrl();

  return (
    <>
      <JsonLd
        data={[
          { "@context": "https://schema.org", "@type": "Organization", name: "1StopDesi", url: base, logo: `${base}/icon.png`, email: "support@1stopdesi.com", sameAs: SOCIAL_SAME_AS },
          { "@context": "https://schema.org", "@type": "WebSite", name: "1StopDesi", url: base },
        ]}
      />
      {/* Search-first hero: works before a city is picked (search covers every city). */}
      <section className="container-page pt-4 md:pt-6" aria-labelledby="chooser-title">
        <div className="grid grid-cols-1 overflow-hidden rounded-3xl bg-peacock text-white lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="animate-settle p-5 sm:p-7 lg:p-9">
            <h1 id="chooser-title" className="text-[1.6rem] font-bold leading-[1.1] sm:text-[2rem] lg:text-[2.3rem]">Your Desi community, city by city.</h1>
            <p className="mt-2 max-w-2xl text-[0.95rem] text-white/80">
              Restaurants, temples, grocery stores, trusted professionals, events, weddings and jobs in {LIVE_MARKETS.length} US cities.
            </p>
            <form action="/search" role="search" className="mt-5 flex flex-col gap-1 rounded-2xl bg-white p-1.5 text-ink shadow-[0_24px_50px_-28px_rgba(0,0,0,0.6)] sm:flex-row sm:items-center dark:bg-surface">
              <label className="flex flex-1 items-center gap-2.5 px-3 py-1">
                <Search className="size-5 shrink-0 text-ink-2" aria-hidden />
                <input name="q" maxLength={160} placeholder="Biryani, immigration attorney, Telugu tutor…" aria-label="What are you looking for?" className="h-10 w-full bg-transparent text-base font-medium placeholder:text-ink-2/60 focus:outline-none" />
              </label>
              <button className="inline-flex h-11 items-center justify-center rounded-xl bg-marigold px-6 text-base font-bold text-[#1b1206] hover:bg-marigold-strong hover:text-white">Search</button>
            </form>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {saved ? (
                <a href={`/${saved.path}`} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-peacock hover:bg-marigold hover:text-[#1b1206]">
                  Continue to {saved.name} <ArrowRight className="size-4" aria-hidden />
                </a>
              ) : null}
              <AppStoreLink tone="dark" />
            </div>
          </div>
          <div className="hidden grid-cols-3 gap-1.5 p-1.5 sm:grid sm:h-48 lg:h-[17rem] lg:grid-cols-2 lg:grid-rows-2 lg:self-center lg:pl-0">
            {[
              { src: "/home/family.webp", alt: "A family sharing Indian dishes at a restaurant", cls: "lg:row-span-2" },
              { src: "/home/garba.webp", alt: "Garba dancers at a festival night" },
              { src: "/home/grocery.webp", alt: "A shopper in an Indian grocery store" },
            ].map((p) => (
              <img key={p.src} src={p.src} alt={p.alt} className={`h-full w-full rounded-2xl object-cover ${p.cls ?? ""}`} />
            ))}
          </div>
        </div>
      </section>

      <section className="container-page mt-8" aria-labelledby="cities-heading">
        <h2 id="cities-heading" className="text-xl font-bold md:text-2xl">Choose your city</h2>
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {cities.map(({ m, stats, sponsors }) => (
            <li key={m.slug}>
              <a
                href={`/${m.path}`}
                className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-4 transition hover:border-peacock-2 hover:shadow-[0_12px_30px_-22px_rgba(14,59,67,0.55)]"
                aria-label={`${m.name}: open the ${m.name} site`}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block font-display text-lg font-bold leading-tight group-hover:underline">{m.name}</span>
                    <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-marigold-strong"><MapPin className="size-3.5" aria-hidden /> {m.stateName}</span>
                  </span>
                  <ArrowRight className="mt-1 size-5 shrink-0 text-ink-2 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
                {stats.total ? (
                  <span className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                    {[
                      [stats.food, "restaurants"],
                      [stats.community, "temples & groups"],
                      [stats.shopping, "grocery stores"],
                    ].map(([n, label]) => (
                      <span key={label as string}><strong className="font-display">{n}</strong> <span className="text-ink-2">{label}</span></span>
                    ))}
                  </span>
                ) : null}
                <span className="mt-1.5 line-clamp-1 text-xs text-ink-2">{m.cities.slice(0, 8).map((c) => c.split(", ")[0]).join(" · ")}</span>
                <span className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
                  {sponsors.length ? (
                    <>
                      {sponsors.slice(0, 5).map((p) =>
                        p.logo ? (
                          <span key={p.name} className="flex h-8 w-16 items-center justify-center rounded-md border border-line bg-white px-1" style={p.tile ? { backgroundColor: p.tile, borderColor: p.tile } : p.dark ? { backgroundColor: "#17396e" } : undefined}>
                            <img src={imageSrc(p.logo)} alt={p.name} className="max-h-6 w-full object-contain" loading="lazy" />
                          </span>
                        ) : (
                          <span key={p.name} className="rounded-md border border-line px-2 py-1 text-xs font-semibold">{p.name}</span>
                        ),
                      )}
                      {sponsors.length > 5 ? <span className="text-xs text-ink-2">+{sponsors.length - 5}</span> : null}
                    </>
                  ) : (
                    <span className="text-xs text-ink-2">Be the first {m.name} sponsor</span>
                  )}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-page mt-8" aria-labelledby="all-heading">
        <h2 id="all-heading" className="text-xl font-bold md:text-2xl">All {all.length} cities</h2>
        <p className="mt-0.5 text-sm text-ink-2">Every city has its own page. Businesses can add themselves anywhere.</p>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
          {all.map(({ m, stats }) => (
            <li key={m.slug}>
              <a href={`/${m.path}`} className="group flex h-full items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2 hover:border-peacock-2">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold group-hover:underline">{m.name}</span>
                  <span className="block text-xs text-ink-2">{m.stateName}</span>
                </span>
                <span className={`shrink-0 text-xs font-semibold ${stats.total ? "text-ink" : "text-marigold-strong"}`}>{stats.total || "New"}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ink-2">
          Want to sponsor a city or bring listings to yours? <Link href="/contact" className="font-semibold text-ink underline">Contact us</Link>.
        </p>
      </section>
    </>
  );
}
