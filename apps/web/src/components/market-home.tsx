import { AppStoreLink } from "./app-store-link";
import { SOCIAL_SAME_AS } from "@/lib/social-links";
import Link from "next/link";
import { MapPin, Phone, Search } from "lucide-react";
import { type CategoryDto, type ListingSummaryDto } from "@desiconnect/contracts";
import { smartSearch } from "@/app/actions/engagement";
import { CategoryIcon } from "@/components/category-icon";
import { DesiAi } from "@/components/desi-ai";
import { KolamPattern } from "@/components/kolam";
import { ListingMini } from "@/components/listing";
import { ButtonLink, EmptyState } from "@/components/ui";
import { api } from "@/lib/api";
import { getLocation } from "@/lib/session";
import { getMarket } from "@/lib/market";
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

async function safeList(path: string, query: Record<string, string | number | undefined>) {
  try {
    return (await api<ListingSummaryDto[]>(path, { query, auth: false, revalidate: 60 })).data;
  } catch {
    return null;
  }
}

/** Categories that have their own section page. */
const SECTION_PAGES: Record<string, string> = { lawyers: "/attorneys", healthcare: "/medical", realtors: "/realtors", "event-services": "/event-management", kids: "/kids", "home-services": "/home-services", auto: "/auto" };

/** A city's home page (/dfw, /nj): search, categories with that city's counts, events, jobs and homes nearby. */
export async function MarketHome() {
  const [loc, t, market] = await Promise.all([getLocation(), getT(), getMarket()]);
  const mh = (href: string) => marketHref(market, href);
  const near = { city: loc.city, state: loc.state, zip: loc.zip, radiusMiles: 40 };
  const [categories, events, jobs, homes] = await Promise.all([
    api<CategoryDto[]>("/categories", { query: { market: market.slug }, auth: false, revalidate: 300 }).then((r) => r.data).catch(() => null),
    safeList("/events", { ...near, pageSize: 4 }),
    safeList("/jobs", { ...near, pageSize: 4, sort: "newest" }),
    safeList("/properties", { ...near, pageSize: 4, sort: "newest" }),
  ]);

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
      {/* Hero: the sentence search is the page's one bold element. */}
      <section className="relative isolate overflow-hidden bg-peacock text-white">
        <KolamPattern className="absolute inset-0 -z-10 h-full w-full text-[#7fb7b4]" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_40%,transparent_0%,var(--peacock)_70%)]" aria-hidden />
        <div className="container-page py-7 md:py-9">
          <div className="animate-settle max-w-4xl">
            <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-semibold">
                <MapPin className="size-3.5" aria-hidden /> {market.name}
              </span>
              <a href="/" className="text-white/75 underline-offset-2 hover:text-white hover:underline">
                Change city
              </a>
              <AppStoreLink tone="dark" className="ml-auto" />
            </p>
            <h1 className="text-[1.6rem] font-bold leading-[1.1] sm:text-[2rem] md:text-[2.4rem]">
              {t("home.title")}
            </h1>
            <p className="mt-2.5 max-w-3xl text-base text-white/80">
              {t("home.subtitle")}
            </p>

            <form action={smartSearch} className="mt-5 rounded-[1.4rem] bg-white p-1.5 text-ink shadow-[0_30px_60px_-30px_rgba(0,0,0,0.55)] dark:bg-surface">
              <div className="flex flex-col gap-1 md:flex-row md:items-center">
                <label className="flex flex-1 items-center gap-3 px-4 py-1">
                  <span className="shrink-0 font-display text-base font-semibold text-ink-2">{t("home.need")}</span>
                  <input
                    name="q"
                    required
                    maxLength={160}
                    placeholder={t("home.needPlaceholder")}
                    className="h-10 w-full bg-transparent text-base font-medium placeholder:text-ink-2/60 focus:outline-none"
                    aria-label="What do you need?"
                  />
                </label>
                <span className="hidden h-8 w-px bg-line md:block" aria-hidden />
                <label className="flex items-center gap-3 px-4 py-1 md:w-72">
                  <span className="shrink-0 font-display text-base font-semibold text-ink-2">{t("home.near")}</span>
                  <input
                    name="where"
                    maxLength={80}
                    defaultValue={loc.zip ?? loc.city ?? ""}
                    placeholder={market.slug === "nj" ? "Edison or 08820" : market.slug === "dfw" ? "Frisco or 75034" : market.center.city}
                    className="h-10 w-full bg-transparent text-base font-medium placeholder:text-ink-2/60 focus:outline-none"
                    aria-label="Near which city or ZIP code?"
                  />
                </label>
                <button className="inline-flex h-11 items-center justify-center gap-2 rounded-[1.1rem] bg-marigold px-6 text-base font-bold text-[#1b1206] hover:bg-marigold-strong hover:text-white">
                  <Search className="size-5" aria-hidden />
                  {t("home.search")}
                </button>
              </div>
            </form>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-white/70">{t("home.popular")}</span>
              {POPULAR.map((p) => (
                <Link key={p.href} href={mh(p.href)} className="rounded-full border border-white/25 px-3 py-1 text-white/90 hover:border-white hover:text-white">
                  {t(p.key)}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Category index */}
      <section className="container-page mt-14" aria-labelledby="browse-heading">
        <div className="flex items-end justify-between gap-4">
          <h2 id="browse-heading" className="text-2xl font-bold md:text-3xl">{t("home.browse")}</h2>
          <Link href={mh("/search")} className="text-sm font-semibold text-peacock-2 hover:underline dark:text-marigold">{t("home.searchEverything")}</Link>
        </div>
        {categories ? (
          <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3 lg:grid-cols-6 lg:gap-3">
            {/* 18 categories: 2, 3 or 6 across, so rows are always full. Laptop tiles stack icon over name. */}
            {categories.map((c) => (
              <li key={c.slug}>
                <Link
                  href={mh(SECTION_PAGES[c.slug] ?? `/c/${c.slug}`)}
                  className="group -mx-2 flex items-center gap-3 rounded-2xl px-2 py-3 hover:bg-surface lg:mx-0 lg:h-full lg:flex-col lg:justify-start lg:gap-2 lg:border lg:border-transparent lg:px-2 lg:py-4 lg:text-center lg:hover:border-line"
                >
                  <CategoryIcon icon={c.icon} slug={c.slug} />
                  <span className="min-w-0">
                    <span className="block font-semibold leading-tight group-hover:underline">{c.name}</span>
                    <span className="block text-xs text-ink-2">{c.slug === "emergency" ? "911, 988 and help lines" : `${c.listingCount} ${t("home.listed")}`}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6">
            <EmptyState title="Categories are unavailable right now">Refresh the page in a moment. Search and the emergency page still work.</EmptyState>
          </div>
        )}
      </section>

      {/* Events + Desi AI */}
      <section className="container-page mt-16 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_28rem]">
        <div>
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold md:text-3xl">Coming up near {loc.label}</h2>
            <Link href={mh("/events")} className="text-sm font-semibold text-peacock-2 hover:underline dark:text-marigold">All events</Link>
          </div>
          <div className="mt-5 space-y-2">
            {events?.length ? (
              events.map((e) => <ListingMini key={e.id} listing={e} />)
            ) : (
              <EmptyState title="No upcoming events nearby yet" action={<ButtonLink href="/provider/listings/new?category=festivals" variant="secondary" size="sm">Post an event</ButtonLink>}>
                Organizing something? Post it and we&rsquo;ll review it within a day.
              </EmptyState>
            )}
          </div>

          <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-2">
            <div>
              <div className="flex items-end justify-between">
                <h2 className="text-xl font-bold">New jobs</h2>
                <Link href={mh("/jobs")} className="text-sm font-semibold text-peacock-2 hover:underline dark:text-marigold">All jobs</Link>
              </div>
              <div className="mt-3 space-y-1">
                {jobs?.length ? jobs.map((j) => <ListingMini key={j.id} listing={j} />) : <p className="text-ink-2">No jobs posted near you yet.</p>}
              </div>
            </div>
            <div>
              <div className="flex items-end justify-between">
                <h2 className="text-xl font-bold">Homes and rooms</h2>
                <Link href={mh("/real-estate")} className="text-sm font-semibold text-peacock-2 hover:underline dark:text-marigold">All listings</Link>
              </div>
              <div className="mt-3 space-y-1">
                {homes?.length ? homes.map((h) => <ListingMini key={h.id} listing={h} />) : <p className="text-ink-2">No homes listed near you yet.</p>}
              </div>
            </div>
          </div>
        </div>
        <DesiAi town={market.slug === "dfw" ? "Frisco" : market.slug === "nj" ? "Edison" : market.center.city} />
      </section>

      {/* Emergency */}
      <section className="container-page mt-16" aria-labelledby="emergency-heading">
        <div className="flex flex-col gap-5 rounded-3xl border border-kumkum/30 bg-kumkum-soft p-6 md:flex-row md:items-center md:justify-between md:p-8">
          <div>
            <h2 id="emergency-heading" className="text-xl font-bold">If someone is in danger, call 911 first.</h2>
            <p className="mt-1 text-ink-2">For emotional distress or suicidal thoughts, call or text 988. It&rsquo;s free, confidential and open 24/7.</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <a href="tel:911" className="inline-flex h-11 items-center gap-2 rounded-full bg-kumkum px-5 font-bold text-white"><Phone className="size-4" aria-hidden />911</a>
            <a href="tel:988" className="inline-flex h-11 items-center gap-2 rounded-full border border-kumkum px-5 font-bold text-kumkum"><Phone className="size-4" aria-hidden />988</a>
            <Link href={mh("/emergency")} className="inline-flex h-11 items-center rounded-full px-4 font-semibold underline">Other help lines</Link>
          </div>
        </div>
      </section>

      {/* For providers: a real sequence, so numbered steps are appropriate. */}
      <section className="container-page mt-16" aria-labelledby="providers-heading">
        <div className="grid grid-cols-1 gap-8 rounded-3xl bg-surface p-6 md:grid-cols-[minmax(0,1fr)_1.4fr] md:p-10">
          <div>
            <h2 id="providers-heading" className="text-2xl font-bold md:text-3xl">Run a Desi business? Get found by the people looking for you.</h2>
            <p className="mt-3 text-ink-2">Listing is free while we launch in {market.name}.</p>
            <ButtonLink href="/provider/onboarding" className="mt-6">List your business</ButtonLink>
          </div>
          <ol className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {[
              ["Create your profile", "Add your services, languages and the area you cover."],
              ["Get verified", "Licensed professionals submit their license; we check it with the state."],
              ["Receive requests", "Customers send requests with their contact details. You reply from your dashboard."],
            ].map(([title, body], i) => (
              <li key={title} className="border-t-2 border-marigold pt-4">
                <p className="font-display text-sm font-bold text-marigold-strong">Step {i + 1}</p>
                <p className="mt-1 font-semibold">{title}</p>
                <p className="mt-1 text-sm text-ink-2">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
