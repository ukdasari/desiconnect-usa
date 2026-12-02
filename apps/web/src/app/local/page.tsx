import type { Metadata } from "next";
import Link from "next/link";
import { PILOT_MARKET } from "@desiconnect/contracts";
import { PageHeader } from "@/components/ui";
import { LOCAL_CITIES } from "@/lib/seo";

export const metadata: Metadata = {
  title: `Desi services by city in ${PILOT_MARKET.name}`,
  description: `Indian restaurants, attorneys, realtors, doctors, events and more, city by city across ${PILOT_MARKET.name}.`,
  alternates: { canonical: "/local" },
};

export default function LocalIndex() {
  return (
    <div className="container-page py-10">
      <PageHeader title={`Browse by city`} description={`Pick a city in ${PILOT_MARKET.name} to see Desi businesses, events and jobs nearby.`} />
      <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {LOCAL_CITIES.map((c) => (
          <li key={c.slug}>
            <Link href={`/local/${c.slug}`} className="block rounded-2xl border border-line bg-surface p-4 font-semibold hover:border-peacock-2">
              {c.name}, {c.state}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
