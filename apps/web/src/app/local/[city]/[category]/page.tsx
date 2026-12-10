import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ListingSummaryDto } from "@desiconnect/contracts";
import { JsonLd } from "@/components/json-ld";
import { ListingCard, ListingGrid } from "@/components/listing";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { apiOrNull } from "@/lib/api";
import { findCity, findLocalCategory, LOCAL_CITIES, siteUrl } from "@/lib/seo";
import { getMe } from "@/lib/session";

type Props = { params: Promise<{ city: string; category: string }> };

const SECTION_SEARCH: Record<string, string> = { events: "/events", jobs: "/jobs", "real-estate": "/real-estate" };

async function load(citySlug: string, categorySlug: string) {
  const city = findCity(citySlug);
  const category = findLocalCategory(categorySlug);
  if (!city || !category) return null;
  const res = await apiOrNull<ListingSummaryDto[]>("/search", {
    auth: false,
    query: { category: category.slug, city: city.name, state: city.state, radiusMiles: 15, pageSize: 30, sort: "distance" },
  });
  return { city, category, listings: res?.data ?? [] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const data = await load(p.city, p.category);
  if (!data) return { title: "Not found" };
  const { city, category, listings } = data;
  return {
    title: `${category.label} in ${city.name}, ${city.state}`,
    description: `${listings.length ? `${listings.length} ` : ""}${category.label.toLowerCase()} in and near ${city.name}, ${city.state}. ${category.tagline ?? ""}`.trim(),
    alternates: { canonical: `/local/${city.slug}/${category.slug}` },
    // Don't ask search engines to index empty pages.
    robots: listings.length ? undefined : { index: false, follow: true },
  };
}

export default async function LocalCategoryPage({ params }: Props) {
  const p = await params;
  const [data, me] = await Promise.all([load(p.city, p.category), getMe()]);
  if (!data) notFound();
  const { city, category, listings } = data;
  const back = `/local/${city.slug}/${category.slug}`;
  const searchHref = `${SECTION_SEARCH[category.slug] ?? "/search"}?${new URLSearchParams({ ...(SECTION_SEARCH[category.slug] ? {} : { category: category.slug }), city: city.name, state: city.state })}`;
  const base = siteUrl();
  return (
    <div className="container-page py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Cities", item: `${base}/local` },
            { "@type": "ListItem", position: 2, name: city.name, item: `${base}/local/${city.slug}` },
            { "@type": "ListItem", position: 3, name: category.label, item: `${base}${back}` },
          ],
        }}
      />
      <nav aria-label="Breadcrumb" className="mb-3 text-sm text-ink-2">
        <Link href="/local" className="hover:underline">Cities</Link>
        <span aria-hidden className="mx-2">/</span>
        <Link href={`/local/${city.slug}`} className="hover:underline">{city.name}</Link>
      </nav>
      <PageHeader title={`${category.label} in ${city.name}, ${city.state}`} description={category.tagline ?? undefined}>
        <ButtonLink href={searchHref} variant="secondary" size="sm">See all nearby</ButtonLink>
      </PageHeader>
      <section aria-labelledby="results-h" className="mt-6">
        <h2 id="results-h" className="text-sm font-normal text-ink-2">
          <span className="font-semibold text-ink">{listings.length} {listings.length === 1 ? "listing" : "listings"}</span> within 15 miles of {city.name}
        </h2>
        {listings.length ? (
          <ListingGrid className="mt-4">{listings.map((l) => <ListingCard key={l.id} listing={l} back={back} signedIn={!!me} />)}</ListingGrid>
        ) : (
          <div className="mt-4">
            <EmptyState title={`No ${category.label.toLowerCase()} listed in ${city.name} yet`} action={<ButtonLink href="/provider/onboarding" size="sm">List your business</ButtonLink>}>
              Know a good one? Ask them to list it here, or search the whole {city.marketName} area.
            </EmptyState>
          </div>
        )}
      </section>
      <h2 className="mt-10 text-lg font-bold">{category.label} in other cities</h2>
      <p className="mt-2 flex flex-wrap gap-2">
        {LOCAL_CITIES.filter((c) => c.slug !== city.slug && c.market === city.market).map((c) => (
          <Link key={c.slug} href={`/local/${c.slug}/${category.slug}`} className="rounded-full border border-line px-3 py-1.5 text-sm hover:border-ink-2">{c.name}</Link>
        ))}
      </p>
    </div>
  );
}
