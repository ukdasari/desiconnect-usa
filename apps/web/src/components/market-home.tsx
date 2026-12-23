import { AppStoreLink } from "./app-store-link";
import { SOCIAL_SAME_AS } from "@/lib/social-links";
import Link from "next/link";
import { ArrowRight, MapPin, MessageCircle, Phone, Search, Sparkles, Store } from "lucide-react";
import { LIVE_MARKETS, WEDDING_NAV, weddingCategory, type CategoryDto, type ListingSummaryDto, type MarketStatsDto } from "@desiconnect/contracts";
import { smartSearch } from "@/app/actions/engagement";
import { CategoryIcon, categoryPhoto } from "@/components/category-icon";
import { ListingCard, ListingMini } from "@/components/listing";
import { RestaurantCard } from "@/components/restaurant-card";
import { ButtonLink } from "@/components/ui";
import { api, apiOrNull } from "@/lib/api";
import { getLocation, getToken } from "@/lib/session";
import { getMarket, marketQuery } from "@/lib/market";
import { marketHref } from "@/lib/market-path";
import { JsonLd } from "@/components/json-ld";
import { siteUrl } from "@/lib/seo";
import { getT, type MessageKey } from "@/lib/i18n";

const POPULAR: { key: MessageKey; href: string }[] = [
  { key: "home.popular.immigration", href: "/c/immigration" },
  { key: "home.popular.tiffin", href: "/search?category=tiffin" },
  { key: "home.popular.tax", href: "/search?category=tax-preparation" },
  { key: "home.popular.rentals", href: "/real-estate?transactionType=RENT&maxPrice=2500" },
  { key: "home.popular.events", href: "/events" },
];

/** Categories that have their own section page. */
const SECTION_PAGES: Record<string, string> = { lawyers: "/attorneys", healthcare: "/medical", realtors: "/realtors", "event-services": "/event-management", kids: "/kids", "home-services": "/home-services", auto: "/auto", food: "/restaurants", "real-estate": "/real-estate", jobs: "/jobs", events: "/events", emergency: "/emergency" };

/** Photo tiles: real 1StopDesi campaign imagery, each opening a section that exists for every city. */
const DISCOVER = [
  { img: "/home/chef.webp", title: "Restaurants & tiffin", sub: "Biryani, dosa, halal, veg", href: "/restaurants", alt: "A chef serving biryani and samosas in a Desi restaurant kitchen" },
  { img: "/home/garba.webp", title: "Festivals & events", sub: "Garba, Diwali, concerts", href: "/events", alt: "Dancers in colorful chaniya cholis at a garba night under lanterns" },
  { img: "/home/grocery.webp", title: "Groceries & shopping", sub: "Indian stores near you", href: "/c/shopping", alt: "A woman with a shopping bag in an Indian grocery store" },
  { img: "/home/couple.webp", title: "Homes & realtors", sub: "Rent, buy, roommates", href: "/real-estate", alt: "A couple receiving house keys outside a brick home" },
];

async function safeList(path: string, query: Record<string, string | number | undefined>) {
  try {
    return (await api<ListingSummaryDto[]>(path, { query, auth: false, revalidate: 60 })).data;
  } catch {
    return null;
  }
}

function SectionHead({ id, title, href, link, sub }: { id: string; title: string; href?: string; link?: string; sub?: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 id={id} className="text-xl font-bold md:text-2xl">{title}</h2>
        {sub ? <p className="mt-0.5 text-sm text-ink-2">{sub}</p> : null}
      </div>
      {href ? (
        <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-peacock-2 hover:underline dark:text-marigold">
          {link} <ArrowRight className="size-4" aria-hidden />
        </Link>
      ) : null}
    </div>
  );
}

/** A city's home page (/dfw, /nj): search first, then everything a Desi family looks for, all from live listings. */
export async function MarketHome() {
  const [loc, t, market, token] = await Promise.all([getLocation(), getT(), getMarket(), getToken()]);
  const signedIn = Boolean(token);
  const mh = (href: string) => marketHref(market, href);
  const near = { city: loc.city, state: loc.state, zip: loc.zip, radiusMiles: 40 };
  const [categories, events, restaurants, recent, jobs, homes, stats] = await Promise.all([
    api<CategoryDto[]>("/categories", { query: { market: market.slug }, auth: false, revalidate: 300 }).then((r) => r.data).catch(() => null),
    safeList("/events", { ...near, pageSize: 4 }),
    safeList("/search", { category: "restaurants", ...marketQuery(market), pageSize: 8 }),
    safeList("/search", { kind: "SERVICE", ...marketQuery(market), sort: "newest", pageSize: 6 }),
    safeList("/jobs", { ...near, pageSize: 3, sort: "newest" }),
    safeList("/properties", { ...near, pageSize: 3, sort: "newest" }),
    apiOrNull<MarketStatsDto[]>("/markets/stats", { auth: false, revalidate: 300 }).then((r) => r?.data ?? []).catch(() => [] as MarketStatsDto[]),
  ]);

  // Busy categories lead; empty ones stay one tap away instead of filling the page with "0 listed".
  const cats = (categories ?? []).filter((c) => c.slug !== "emergency");
  const busy = [...cats].filter((c) => c.listingCount > 0).sort((a, b) => b.listingCount - a.listingCount);
  const quiet = cats.filter((c) => c.listingCount === 0);
  const shown = busy.slice(0, 12);
  const more = [...busy.slice(12), ...quiet];
  const cities = LIVE_MARKETS.map((m) => ({ m, total: stats.find((s) => s.market === m.slug)?.total ?? 0 })).sort((a, b) => b.total - a.total);
  const town = market.slug === "dfw" ? "Frisco" : market.slug === "nj" ? "Edison" : market.center.city;

  const base = siteUrl();
  return (
    <>
      <JsonLd
        data={[
          { "@context": "https://schema.org", "@type": "Organization", name: "1StopDesi", url: base, logo: `${base}/icon.png`, email: "support@1stopdesi.com", sameAs: SOCIAL_SAME_AS },
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "1StopDesi",
            url: base,
            potentialAction: { "@type": "SearchAction", target: `${base}/search?q={search_term_string}`, "query-input": "required name=search_term_string" },
          },
        ]}
      />

      {/* Hero: search is the centre of the page; photos show what 1StopDesi covers without pushing content down. */}
      <section className="container-page pt-4 md:pt-6" aria-labelledby="home-title">
        <div className="grid grid-cols-1 gap-4 overflow-hidden rounded-3xl bg-peacock text-white lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-0">
          <div className="animate-settle p-5 sm:p-7 lg:p-9">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 font-semibold">
                <MapPin className="size-3.5" aria-hidden /> {market.name}
              </span>
              <a href="/" className="text-white/75 underline-offset-2 hover:text-white hover:underline">Change city</a>
            </p>
            <h1 id="home-title" className="mt-3 text-[1.55rem] font-bold leading-[1.12] sm:text-[1.9rem] lg:text-[2.2rem]">{t("home.title")}</h1>
            <p className="mt-2 line-clamp-2 max-w-2xl text-[0.95rem] text-white/80 sm:line-clamp-none">{t("home.subtitle")}</p>

            <form action={smartSearch} role="search" className="mt-5 rounded-2xl bg-white p-1.5 text-ink shadow-[0_24px_50px_-28px_rgba(0,0,0,0.6)] dark:bg-surface">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center">
                <label className="flex flex-1 items-center gap-2.5 px-3 py-1">
                  <Search className="size-5 shrink-0 text-ink-2" aria-hidden />
                  <input
                    name="q"
                    required
                    maxLength={160}
                    placeholder={t("home.needPlaceholder")}
                    className="h-10 w-full bg-transparent text-base font-medium placeholder:text-ink-2/60 focus:outline-none"
                    aria-label="What do you need?"
                  />
                </label>
                <span className="hidden h-7 w-px bg-line sm:block" aria-hidden />
                <label className="flex items-center gap-2.5 border-t border-line px-3 py-1 sm:w-48 sm:border-0">
                  <MapPin className="size-5 shrink-0 text-ink-2" aria-hidden />
                  <input
                    name="where"
                    maxLength={80}
                    defaultValue={loc.zip ?? loc.city ?? ""}
                    placeholder={market.slug === "nj" ? "Edison or 08820" : market.slug === "dfw" ? "Frisco or 75034" : market.center.city}
                    className="h-10 w-full bg-transparent text-base font-medium placeholder:text-ink-2/60 focus:outline-none"
                    aria-label="Near which city or ZIP code?"
                  />
                </label>
                <button className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-marigold px-6 text-base font-bold text-[#1b1206] hover:bg-marigold-strong hover:text-white">
                  {t("home.search")}
                </button>
              </div>
            </form>

            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 text-sm [scrollbar-width:none] sm:flex-wrap sm:overflow-visible">
              <span className="shrink-0 py-1 text-white/70">{t("home.popular")}</span>
              {POPULAR.map((p) => (
                <Link key={p.href} href={mh(p.href)} className="shrink-0 rounded-full border border-white/25 px-3 py-1 text-white/90 hover:border-white hover:text-white">
                  {t(p.key)}
                </Link>
              ))}
            </div>
          </div>
          {/* Photo mosaic (tablet and up only, so phones see search and categories first). */}
          <div className="relative hidden grid-cols-2 grid-rows-2 gap-1.5 p-1.5 sm:grid sm:h-56 lg:h-auto lg:min-h-[19rem] lg:pl-0">
            {[
              { src: "/home/family.webp", alt: "A family laughing over a spread of Indian dishes at a restaurant", cls: "row-span-2" },
              { src: "/home/wedding.webp", alt: "A bride and groom celebrating at a Desi wedding with fireworks" },
              { src: "/home/garba.webp", alt: "Garba dancers at a festival night" },
            ].map((p) => (
              <img key={p.src} src={p.src} alt={p.alt} className={`h-full w-full rounded-2xl object-cover ${p.cls ?? ""}`} />
            ))}
          </div>
        </div>
      </section>

      {/* Categories: the busiest first, compact tiles. */}
      <section className="container-page mt-8" aria-labelledby="browse-heading">
        <SectionHead id="browse-heading" title={t("home.browse")} href={mh("/search")} link={t("home.searchEverything")} />
        {cats.length ? (
          <>
            <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
              {shown.map((c, i) => (
                <li key={c.slug} className={i >= 8 ? "hidden sm:block" : undefined}>
                  <Link href={mh(SECTION_PAGES[c.slug] ?? `/c/${c.slug}`)} className="group flex h-full items-center gap-3 rounded-2xl border border-line bg-surface px-3 py-2.5 transition hover:border-peacock-2/50 hover:shadow-[0_10px_24px_-18px_rgba(14,59,67,0.5)]">
                    <CategoryIcon icon={c.icon} slug={c.slug} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold group-hover:underline">{c.name}</span>
                      <span className="block text-xs text-ink-2">{c.listingCount} {t("home.listed")}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {more.length || shown.length > 8 ? (
              <details className="group mt-2">
                <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-full px-1 py-1 text-sm font-semibold text-peacock-2 hover:underline dark:text-marigold">
                  More categories <span aria-hidden className="transition group-open:rotate-90">›</span>
                </summary>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {[...shown.slice(8).map((c) => ({ c, phoneOnly: true })), ...more.map((c) => ({ c, phoneOnly: false }))].map(({ c, phoneOnly }) => (
                    <li key={c.slug} className={phoneOnly ? "sm:hidden" : undefined}>
                      <Link href={mh(SECTION_PAGES[c.slug] ?? `/c/${c.slug}`)} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3.5 text-sm hover:border-ink-2">
                        {categoryPhoto(c.slug) ? (
                          <img src={categoryPhoto(c.slug)!} alt="" aria-hidden width={256} height={256} loading="lazy" className="size-8 shrink-0 rounded-full bg-surface-2 object-contain p-0.5" />
                        ) : (
                          <CategoryIcon icon={c.icon} slug={c.slug} size="sm" className="rounded-full" />
                        )}
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </>
        ) : (
          <p className="mt-4 text-ink-2">Categories are unavailable right now. Search and the emergency page still work.</p>
        )}
      </section>

      {/* Discover by photo */}
      <section className="container-page mt-8" aria-label="Explore 1StopDesi">
        <ul className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
          {DISCOVER.map((d) => (
            <li key={d.href}>
              <Link href={mh(d.href)} className="group relative block aspect-[4/3] overflow-hidden rounded-2xl md:aspect-[5/4]">
                <img src={d.img} alt={d.alt} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" aria-hidden />
                <span className="absolute inset-x-3 bottom-2.5 text-white">
                  <span className="block text-[0.95rem] font-bold leading-tight md:text-lg">{d.title}</span>
                  <span className="hidden text-xs text-white/80 sm:block">{d.sub}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Events */}
      {events?.length ? (
        <section className="container-page mt-10" aria-labelledby="events-heading">
          <SectionHead id="events-heading" title={`Coming up near ${loc.label}`} href={mh("/events")} link="All events" />
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {events.map((e) => <ListingCard key={e.id} listing={e} back="/" signedIn={signedIn} />)}
          </div>
        </section>
      ) : null}

      {/* Restaurants */}
      {restaurants?.length ? (
        <section className="container-page mt-10" aria-labelledby="food-heading">
          <SectionHead id="food-heading" title={`Desi restaurants in ${market.name}`} sub="Featured places first, then the best matches near you" href={mh("/restaurants")} link="All restaurants" />
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {restaurants.map((l, i) => (
              <div key={l.id} className={i >= 4 ? "hidden md:contents" : "contents"}>
                <RestaurantCard listing={l} back="/" signedIn={signedIn} />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Weddings */}
      <section className="container-page mt-10" aria-labelledby="wedding-heading">
        <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-line bg-surface md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.6fr)]">
          <img src="/home/wedding.webp" alt="A bride and groom laughing at their wedding celebration" loading="lazy" className="h-44 w-full object-cover object-[50%_30%] md:h-full" />
          <div className="p-5 md:p-7">
            <p className="text-sm font-semibold text-kumkum">Weddings &amp; events</p>
            <h2 id="wedding-heading" className="mt-1 text-xl font-bold md:text-2xl">Plan the whole wedding in one place</h2>
            <p className="mt-1 text-sm text-ink-2">From Nischitartham to the reception: vendors for every ritual, filtered by the event you&rsquo;re planning.</p>
            <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {WEDDING_NAV.map((k) => {
                const w = weddingCategory(k)!;
                return (
                  <li key={k}>
                    <Link href={mh(`/event-management?area=${k}`)} className="block rounded-xl border border-line px-3 py-2 text-sm font-semibold hover:border-kumkum/50 hover:bg-kumkum-soft">
                      {w.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <ButtonLink href={mh("/weddings")} size="sm">See all 30 wedding services</ButtonLink>
              <ButtonLink href="/rentals" variant="secondary" size="sm">Party rentals</ButtonLink>
            </div>
          </div>
        </div>
      </section>

      {/* Recently added + jobs + homes */}
      <section className="container-page mt-10 grid grid-cols-1 gap-8 lg:grid-cols-3" aria-label="New on 1StopDesi">
        {recent?.length ? (
          <div>
            <SectionHead id="recent-heading" title="Recently added" href={mh("/search?sort=newest")} link="See more" />
            <div className="mt-3 space-y-1">{recent.slice(0, 4).map((l) => <ListingMini key={l.id} listing={l} />)}</div>
          </div>
        ) : null}
        <div>
          <SectionHead id="jobs-heading" title="New jobs" href={mh("/jobs")} link="All jobs" />
          <div className="mt-3 space-y-1">
            {jobs?.length ? jobs.map((j) => <ListingMini key={j.id} listing={j} />) : <p className="text-sm text-ink-2">No jobs posted near you yet. <Link href="/provider/listings/new?category=jobs" className="font-semibold underline">Post a job</Link></p>}
          </div>
        </div>
        <div>
          <SectionHead id="homes-heading" title="Homes and rooms" href={mh("/real-estate")} link="All listings" />
          <div className="mt-3 space-y-1">
            {homes?.length ? homes.map((h) => <ListingMini key={h.id} listing={h} />) : <p className="text-sm text-ink-2">No homes listed near you yet.</p>}
          </div>
        </div>
      </section>

      {/* Explore by city */}
      <section className="container-page mt-10" aria-labelledby="cities-heading">
        <SectionHead id="cities-heading" title="Explore by city" sub={`${LIVE_MARKETS.length} cities, each with its own listings and events`} href="/" link="All cities" />
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-wrap md:overflow-visible">
          {cities.map(({ m, total }) => (
            <li key={m.slug} className="shrink-0">
              <a
                href={`/${m.path}`}
                aria-current={m.slug === market.slug ? "page" : undefined}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${m.slug === market.slug ? "border-peacock bg-peacock text-white" : "border-line bg-surface hover:border-ink-2"}`}
              >
                {m.name}
                {total ? <span className={`text-xs font-medium ${m.slug === market.slug ? "text-white/75" : "text-ink-2"}`}>{total}</span> : null}
              </a>
            </li>
          ))}
        </ul>
      </section>

      {/* Business, app and Desi AI */}
      <section className="container-page mt-10 grid grid-cols-1 gap-3 md:grid-cols-3" aria-label="Get more from 1StopDesi">
        <div className="relative overflow-hidden rounded-3xl bg-ink text-white">
          <img src="/home/owner.webp" alt="A smiling Desi restaurant owner at his door" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-45" />
          <div className="relative flex h-full flex-col p-5">
            <Store className="size-6 text-marigold" aria-hidden />
            <h2 className="mt-2 text-lg font-bold">Run a Desi business?</h2>
            <p className="mt-1 text-sm text-white/85">Create a free profile, get verified, and receive requests from people looking for you.</p>
            <ButtonLink href="/provider/onboarding" size="sm" className="mt-4 self-start">List your business</ButtonLink>
          </div>
        </div>
        <div className="relative overflow-hidden rounded-3xl bg-peacock text-white">
          <img src="/home/phone.webp" alt="A woman smiling at the 1StopDesi app on her phone" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-35" />
          <div className="relative flex h-full flex-col p-5">
            <Sparkles className="size-6 text-marigold" aria-hidden />
            <h2 className="mt-2 text-lg font-bold">1StopDesi on your phone</h2>
            <p className="mt-1 text-sm text-white/85">Saved places, event reminders and messages, everywhere you go. Free on the App Store.</p>
            <AppStoreLink tone="dark" className="mt-4 self-start" />
          </div>
        </div>
        <div className="flex flex-col rounded-3xl border border-line bg-surface p-5">
          <MessageCircle className="size-6 text-peacock-2 dark:text-marigold" aria-hidden />
          <h2 className="mt-2 text-lg font-bold">Ask Desi AI</h2>
          <p className="mt-1 text-sm text-ink-2">Describe what you need in your own words, like &ldquo;a pediatrician near {town} who speaks Tamil.&rdquo; Answers come only from 1StopDesi listings.</p>
          <ButtonLink href={mh("/ai")} variant="secondary" size="sm" className="mt-4 self-start">Ask Desi AI</ButtonLink>
        </div>
      </section>

      {/* Emergency: always one glance away, without taking a full screen. */}
      <section className="container-page mt-6" aria-labelledby="emergency-heading">
        <div className="flex flex-col gap-3 rounded-2xl border border-kumkum/30 bg-kumkum-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">
            <strong id="emergency-heading">If someone is in danger, call 911.</strong> <span className="text-ink-2">Emotional distress or suicidal thoughts: call or text 988, free and 24/7.</span>
          </p>
          <div className="flex shrink-0 gap-2">
            <a href="tel:911" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-kumkum px-4 text-sm font-bold text-white"><Phone className="size-4" aria-hidden />911</a>
            <a href="tel:988" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-kumkum px-4 text-sm font-bold text-kumkum"><Phone className="size-4" aria-hidden />988</a>
            <Link href={mh("/emergency")} className="inline-flex h-9 items-center px-2 text-sm font-semibold underline">More help</Link>
          </div>
        </div>
      </section>
    </>
  );
}
