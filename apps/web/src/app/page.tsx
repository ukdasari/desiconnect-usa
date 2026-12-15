import type { Metadata } from "next";
import { SOCIAL_SAME_AS } from "@/lib/social-links";
import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowRight, MapPin } from "lucide-react";
import { LIVE_MARKETS, marketForLocation, type Market, type MarketStatsDto, type PartnerAdDto } from "@desiconnect/contracts";
import { AppStoreLink } from "@/components/app-store-link";
import { JsonLd } from "@/components/json-ld";
import { KolamPattern } from "@/components/kolam";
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
      <section className="relative isolate overflow-hidden bg-peacock text-white">
        <KolamPattern className="absolute inset-0 -z-10 h-full w-full text-[#7fb7b4]" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_40%,transparent_0%,var(--peacock)_70%)]" aria-hidden />
        <div className="container-page py-10 md:py-14">
          <div className="animate-settle max-w-3xl">
            <h1 className="text-[1.9rem] font-bold leading-[1.08] sm:text-[2.4rem] md:text-[2.8rem]">Your Desi community, city by city.</h1>
            <p className="mt-3 text-lg text-white/80">
              Restaurants, temples, grocery stores, trusted professionals, events and local sponsors. Pick your city to see what&rsquo;s near you.
            </p>
            <AppStoreLink tone="dark" className="mt-4" />
            {saved ? (
              <a href={`/${saved.path}`} className="mt-4 ml-3 inline-flex h-12 items-center gap-2 rounded-full bg-marigold px-6 text-base font-bold text-[#1b1206] hover:bg-marigold-strong hover:text-white">
                Continue to {saved.name} <ArrowRight className="size-5" aria-hidden />
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <section className="container-page mt-10" aria-labelledby="cities-heading">
        <h2 id="cities-heading" className="text-2xl font-bold md:text-3xl">Choose your city</h2>
        <ul className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {cities.map(({ m, stats, sponsors }) => (
            <li key={m.slug}>
              <a
                href={`/${m.path}`}
                className="group flex h-full flex-col rounded-3xl border border-line bg-surface p-6 transition-colors hover:border-peacock-2 md:p-7"
                aria-label={`${m.name}: open the ${m.name} site`}
              >
                <span className="flex items-start justify-between gap-4">
                  <span>
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-marigold-strong"><MapPin className="size-4" aria-hidden /> {m.stateName}</span>
                    <span className="mt-1 block font-display text-2xl font-bold group-hover:underline">{m.name}</span>
                  </span>
                  <ArrowRight className="mt-2 size-6 shrink-0 text-ink-2 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
                {stats.total ? (
                  <span className="mt-4 grid grid-cols-3 gap-3 text-center">
                    {[
                      [stats.food, "restaurants"],
                      [stats.community, "temples & groups"],
                      [stats.shopping, "grocery stores"],
                    ].map(([n, label]) => (
                      <span key={label as string} className="rounded-2xl bg-surface-2 px-2 py-3">
                        <span className="block font-display text-2xl font-bold">{n}</span>
                        <span className="block text-xs text-ink-2">{label}</span>
                      </span>
                    ))}
                  </span>
                ) : null}
                <span className="mt-4 block text-sm text-ink-2">{m.cities.slice(0, 8).map((c) => c.split(", ")[0]).join(" · ")}</span>
                <span className="mt-5 block border-t border-line pt-4">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-ink-2">Proudly supported by</span>
                  {sponsors.length ? (
                    <span className="mt-2 flex flex-wrap items-center gap-2">
                      {sponsors.slice(0, 6).map((p) =>
                        p.logo ? (
                          <span key={p.name} className="flex h-10 w-20 items-center justify-center rounded-lg border border-line bg-white px-1.5" style={p.tile ? { backgroundColor: p.tile, borderColor: p.tile } : p.dark ? { backgroundColor: "#17396e" } : undefined}>
                            <img src={imageSrc(p.logo)} alt={p.name} className="max-h-8 w-full object-contain" loading="lazy" />
                          </span>
                        ) : (
                          <span key={p.name} className="rounded-lg border border-line px-2 py-1 text-xs font-semibold">{p.name}</span>
                        ),
                      )}
                      {sponsors.length > 6 ? <span className="text-xs text-ink-2">+{sponsors.length - 6} more</span> : null}
                    </span>
                  ) : (
                    <span className="mt-1 block text-sm text-ink-2">Be the first {m.name} sponsor.</span>
                  )}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-page mt-12" aria-labelledby="all-heading">
        <h2 id="all-heading" className="text-2xl font-bold md:text-3xl">All {all.length} cities</h2>
        <p className="mt-1 text-ink-2">Every city has its own page. Listings are growing city by city; businesses can add themselves anywhere.</p>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {all.map(({ m, stats }) => (
            <li key={m.slug}>
              <a href={`/${m.path}`} className="group flex h-full flex-col rounded-2xl border border-line bg-surface px-4 py-3 hover:border-peacock-2">
                <span className="font-semibold group-hover:underline">{m.name}</span>
                <span className="text-xs text-ink-2">{m.stateName}</span>
                <span className="mt-1.5 text-xs font-semibold text-marigold-strong">{stats.total ? `${stats.total} ${stats.total === 1 ? "listing" : "listings"}` : "New: add your business"}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm text-ink-2">
          Want to sponsor a city or help bring listings to yours? <Link href="/contact" className="font-semibold text-ink underline">Contact us</Link>.
        </p>
      </section>
    </>
  );
}
