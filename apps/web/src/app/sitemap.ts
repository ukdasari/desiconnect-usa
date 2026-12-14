import type { MetadataRoute } from "next";
import { LIVE_MARKETS, type SitemapDto } from "@desiconnect/contracts";
import { apiOrNull } from "@/lib/api";
import { citySlug, LOCAL_CITIES, siteUrl } from "@/lib/seo";

// Built on request (the API isn't reachable at build time), cached for an hour.
export const dynamic = "force-dynamic";
export const revalidate = 3600;

const STATIC = ["", "/search", "/community", "/restaurants", "/events", "/jobs", "/real-estate", "/attorneys", "/realtors", "/medical", "/event-management", "/kids", "/home-services", "/auto", "/emergency", "/ai", "/contact", "/privacy", "/terms", "/local"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const data = await apiOrNull<SitemapDto>("/sitemap", { auth: false }).then((r) => r?.data).catch(() => undefined);
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [...STATIC, ...LIVE_MARKETS.map((m) => `/${m.path}`)].map((p) => ({ url: `${base}${p}`, lastModified: now, changeFrequency: "daily", priority: p === "" ? 1 : 0.8 }));
  if (!data) return entries;
  for (const c of data.categories) entries.push({ url: `${base}/c/${c}`, changeFrequency: "daily", priority: 0.7 });
  for (const l of data.listings) entries.push({ url: `${base}/listings/${l.slug}`, lastModified: l.updatedAt, changeFrequency: "weekly", priority: 0.6 });
  for (const p of data.providers) entries.push({ url: `${base}/providers/${p.id}`, lastModified: p.updatedAt, changeFrequency: "weekly", priority: 0.5 });
  // City and city + category landing pages, only where real listings exist (no empty pages).
  const known = new Set(LOCAL_CITIES.map((c) => c.slug));
  const combos = new Set<string>();
  for (const l of data.listings) {
    const city = citySlug(l.city);
    if (!known.has(city)) continue;
    combos.add(city);
    combos.add(`${city}/${l.category}`);
  }
  for (const c of combos) entries.push({ url: `${base}/local/${c}`, changeFrequency: "daily", priority: c.includes("/") ? 0.7 : 0.6 });
  return entries;
}
