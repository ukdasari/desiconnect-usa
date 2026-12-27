import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORIES } from "@desiconnect/contracts";
import { getMarket } from "@/lib/market";
import { getT } from "@/lib/i18n";
import { marketHref } from "@/lib/market-path";
import { SearchView } from "@/components/search-view";
import { GetAlertsLink } from "@/components/get-alerts";
import { ButtonLink, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Events" };

const SUBS = CATEGORIES.find((c) => c.slug === "events")?.subcategories ?? [];
const chip =
  "rounded-full border border-line px-3.5 py-1.5 text-sm font-medium hover:border-ink-2 aria-[current=page]:border-peacock aria-[current=page]:bg-peacock aria-[current=page]:text-white";

export default async function EventsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const [market, t] = await Promise.all([getMarket(), getT()]);
  const active = typeof sp.category === "string" ? sp.category : "";
  // Chip links keep the current location filters and drop only category and page.
  const hrefFor = (slug: string) => {
    const qs = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" && k !== "category" && k !== "page" ? [[k, v]] : [])));
    if (slug) qs.set("category", slug);
    return marketHref(market, qs.toString() ? `/events?${qs}` : "/events");
  };
  return (
    <div className="container-page py-10">
      <PageHeader title="Events" description="Festivals, concerts, pujas, networking and family events, soonest first. RSVP in one step.">
        <GetAlertsLink topic="events" />
        <ButtonLink href="/provider/listings/new?category=festivals" variant="secondary">Post an event</ButtonLink>
      </PageHeader>
      <nav aria-label="Event types" className="mt-5 flex flex-wrap gap-2">
        <Link href={hrefFor("")} aria-current={!active ? "page" : undefined} className={chip}>{t("cat.all")}</Link>
        {SUBS.map((s) => (
          <Link key={s.slug} href={hrefFor(s.slug)} aria-current={active === s.slug ? "page" : undefined} className={chip}>{t.cat(s.slug, s.name)}</Link>
        ))}
      </nav>
      <SearchView path="/events" searchParams={sp} fixed={{ kind: "EVENT" }} />
    </div>
  );
}
