import type { Metadata } from "next";
import Link from "next/link";
import { MARKETS } from "@desiconnect/contracts";
import { PageHeader } from "@/components/ui";
import { LOCAL_CITIES } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Desi services by city",
  description: "Indian restaurants, attorneys, realtors, doctors, events and more, city by city across Dallas–Fort Worth, New Jersey, Houston, Austin and San Antonio.",
  alternates: { canonical: "/local" },
};

export default function LocalIndex() {
  return (
    <div className="container-page py-10">
      <PageHeader title="Browse by city" description="Pick a city to see Desi businesses, events and jobs nearby." />
      {MARKETS.map((m) => (
        <section key={m.slug} aria-labelledby={`m-${m.slug}`} className="mt-8">
          <h2 id={`m-${m.slug}`} className="flex items-center gap-2 text-xl font-bold">
            {m.name}
            {m.live ? <Link href={`/${m.path}`} prefetch={false} className="text-sm font-semibold text-peacock-2 hover:underline dark:text-marigold">{m.name} home</Link> : null}
            {!m.live ? <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-semibold text-ink-2">Coming soon</span> : null}
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {LOCAL_CITIES.filter((c) => c.market === m.slug).map((c) => (
              <li key={c.slug}>
                <Link href={`/local/${c.slug}`} className="block rounded-2xl border border-line bg-surface p-4 font-semibold hover:border-peacock-2">
                  {c.name}, {c.state}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
