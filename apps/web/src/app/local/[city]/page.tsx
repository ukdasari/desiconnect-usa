import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CategoryDto } from "@desiconnect/contracts";
import { CategoryIcon } from "@/components/category-icon";
import { TexasDmvTip } from "@/components/texas-dmv-tip";
import { PageHeader } from "@/components/ui";
import { apiOrNull } from "@/lib/api";
import { findCity, LOCAL_CATEGORIES, LOCAL_CITIES } from "@/lib/seo";

type Props = { params: Promise<{ city: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const city = findCity((await params).city);
  if (!city) return { title: "City not found" };
  return {
    title: `Desi businesses, events and jobs in ${city.name}, ${city.state}`,
    description: `Indian restaurants, attorneys, realtors, doctors, tutors, events and jobs in ${city.name}, ${city.state}, from the 1StopDesi community directory.`,
    alternates: { canonical: `/local/${city.slug}` },
  };
}

export default async function CityPage({ params }: Props) {
  const city = findCity((await params).city);
  if (!city) notFound();
  const categories = (await apiOrNull<CategoryDto[]>("/categories", { auth: false }).catch(() => null))?.data ?? [];
  const icon = (slug: string) => categories.find((c) => c.slug === slug)?.icon ?? "sparkles";
  return (
    <div className="container-page py-10">
      <nav aria-label="Breadcrumb" className="mb-3 text-sm text-ink-2"><Link href="/local" className="hover:underline">Cities</Link></nav>
      <PageHeader title={`Desi ${city.name}, ${city.state}`} description={`Businesses, events, jobs and homes from the community in and around ${city.name}.`} />
      <TexasDmvTip state={city.state} className="mt-6" />
      <h2 className="mt-8 text-xl font-bold">What are you looking for?</h2>
      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {LOCAL_CATEGORIES.map((c) => (
          <li key={c.slug}>
            <Link href={`/local/${city.slug}/${c.slug}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-peacock-2">
              <CategoryIcon icon={icon(c.slug)} slug={c.slug} />
              <span>
                <span className="block font-semibold">{c.label}</span>
                <span className="block text-sm text-ink-2">in {city.name}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 text-lg font-bold">Nearby cities</h2>
      <p className="mt-2 flex flex-wrap gap-2">
        {LOCAL_CITIES.filter((c) => c.slug !== city.slug && c.market === city.market).map((c) => (
          <Link key={c.slug} href={`/local/${c.slug}`} className="rounded-full border border-line px-3 py-1.5 text-sm hover:border-ink-2">{c.name}</Link>
        ))}
      </p>
    </div>
  );
}
