import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { marketByPath } from "@desiconnect/contracts";
import { MarketHome } from "@/components/market-home";
import { siteUrl } from "@/lib/seo";

/**
 * A market's home page: 1stopdesi.com/nj, 1stopdesi.com/dallas. The proxy makes the market the visitor's area
 * for this request (and remembers it), so the shared home page renders that market's listings and counts.
 */
export async function generateMetadata({ params }: { params: Promise<{ market: string }> }): Promise<Metadata> {
  const market = marketByPath((await params).market);
  if (!market) notFound();
  const title = `Desi services, events and jobs in ${market.name}`;
  const description = `Indian and South Asian restaurants, temples, grocery stores, attorneys, doctors, realtors, events and community organizations across ${market.name}.`;
  return { title, description, alternates: { canonical: `${siteUrl()}/${market.path}` }, openGraph: { title, description, url: `${siteUrl()}/${market.path}` } };
}

export default async function MarketHomePage({ params }: { params: Promise<{ market: string }> }) {
  if (!marketByPath((await params).market)) notFound();
  return <MarketHome />;
}
