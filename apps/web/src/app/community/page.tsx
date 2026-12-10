import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import type { ListingSummaryDto } from "@desiconnect/contracts";
import { ListingCard, ListingGrid, ListingMini } from "@/components/listing";
import { ButtonLink, EmptyState } from "@/components/ui";
import { apiOrNull } from "@/lib/api";
import { getMe } from "@/lib/session";
import { getMarket, marketQuery } from "@/lib/market";
import { marketHref } from "@/lib/market-path";

export async function generateMetadata(): Promise<Metadata> {
  const market = await getMarket();
  return {
    title: `Community: associations, temples and groups in ${market.name}`,
    description: `Telugu, Tamil, Gujarati and other associations, temples, cultural groups and volunteer organizations in ${market.name}, with their upcoming events.`,
    alternates: { canonical: marketHref(market, "/community") },
  };
}

export default async function CommunityPage() {
  const market = await getMarket();
  const [orgs, events, me] = await Promise.all([
    apiOrNull<ListingSummaryDto[]>("/search", { auth: false, revalidate: 300, query: { category: "community", ...marketQuery(market), pageSize: 30, sort: "relevance" } }).then((r) => r?.data ?? []).catch(() => []),
    apiOrNull<ListingSummaryDto[]>("/events", { auth: false, revalidate: 300, query: { ...marketQuery(market), pageSize: 6 } }).then((r) => r?.data ?? []).catch(() => []),
    getMe(),
  ]);
  return (
    <div className="container-page py-10">
      <section className="relative overflow-hidden rounded-[2rem] bg-peacock px-6 py-10 text-white md:px-10">
        <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold"><Users className="size-3.5" aria-hidden /> {market.name}</p>
        <h1 className="mt-4 text-[2.1rem] font-bold leading-[1.05] sm:text-5xl">Community</h1>
        <p className="mt-3 max-w-2xl text-white/85">Associations, temples, cultural groups and volunteer organizations, and what they&rsquo;re putting on next. Run a community group? List it free and post your events.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/provider/onboarding">List your association</ButtonLink>
          <ButtonLink href="/provider/listings/new" variant="secondary" className="border-white/30 bg-transparent text-white hover:bg-white/10">Post an event</ButtonLink>
        </div>
      </section>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="orgs-h" className="min-w-0">
          <h2 id="orgs-h" className="text-xl font-bold">Associations and groups</h2>
          {orgs.length ? (
            <ListingGrid className="mt-3 grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3">{orgs.map((l) => <ListingCard key={l.id} listing={l} back="/community" signedIn={!!me} />)}</ListingGrid>
          ) : (
            <div className="mt-3"><EmptyState title="No groups listed yet" action={<ButtonLink href="/provider/onboarding" size="sm">List your association</ButtonLink>}>Associations, temples and volunteer groups can list themselves free and post events.</EmptyState></div>
          )}
        </section>
        <aside aria-labelledby="events-h">
          <div className="flex items-center justify-between">
            <h2 id="events-h" className="text-xl font-bold">Coming up</h2>
            <Link href="/events" className="text-sm font-semibold underline">All events</Link>
          </div>
          {events.length ? (
            <ul className="mt-3 space-y-3">{events.map((e) => <li key={e.id}><ListingMini listing={e} /></li>)}</ul>
          ) : (
            <p className="mt-3 text-sm text-ink-2">No upcoming events yet.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
