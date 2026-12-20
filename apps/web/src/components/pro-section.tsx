import Link from "next/link";
import { Briefcase, Info, MapPin, ShieldCheck, Sparkles, type LucideIcon } from "lucide-react";
import { REGULATED_DISCLAIMER, type Market } from "@desiconnect/contracts";
import { getMarket, marketQuery } from "@/lib/market";
import { KolamPattern } from "@/components/kolam";
import { GetAlertsLink } from "@/components/get-alerts";
import { SearchView } from "@/components/search-view";
import { buttonClass } from "@/components/ui";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

type Params = Record<string, string | string[] | undefined>;

export interface ProArea {
  /** Value of the `area` query parameter ("" = everything in the section). */
  key: string;
  label: string;
  /** Category slug(s) searched for this area. */
  category: string;
  hint: string;
  icon: LucideIcon;
  tone: string;
}

export interface LicenseNote { lead: string; body: string; linkLabel: string; href: string }

/** Fills {area} and {short} in section copy with the visitor's market. */
export function forArea(text: string, m: Market): string {
  return text.replaceAll("{area}", m.name).replaceAll("{short}", m.shortName).replaceAll("{state}", m.stateName).replaceAll("{town}", m.slug === "dfw" ? "Frisco" : m.slug === "nj" ? "Edison" : m.center.city);
}

export interface ProSectionConfig {
  path: string;
  title: string;
  icon: LucideIcon;
  blurb: string;
  /** "attorneys listed" */
  countNoun: string;
  areaHeading: string;
  areaLabel: string;
  areas: ProArea[];
  aiPrompt: string;
  listCta: string;
  alertTopic: string;
  /** License-check note per state, with a general note for states without one. Text may use {area} and {state}. */
  license: { default: LicenseNote } & Partial<Record<string, LicenseNote>>;
  /** Shown before the general disclaimer (e.g. "For an emergency, call 911."). */
  notePrefix?: string;
  /** Further areas, listed compactly under the main tiles (no counts). */
  moreAreas?: ProArea[];
  moreLabel?: string;
  /** Tag filter chips for the chosen area (e.g. wedding services and event types). */
  tagFilters?: (areaKey: string) => { title: string; tags: readonly string[] }[];
  /** Quick links to related pages elsewhere on the site, shown under the tiles. */
  related?: { href: string; label: string }[];
  relatedLabel?: string;
}

export const TONES = {
  peacock: "bg-peacock-soft text-peacock-2 dark:text-marigold",
  haldi: "bg-haldi text-marigold-strong",
  leaf: "bg-leaf-soft text-leaf",
  kumkum: "bg-kumkum-soft text-kumkum",
};

/** Listings in an area across the visitor's market (cached; used for the tiles). */
async function countFor(category: string, m: Market): Promise<number | null> {
  try {
    const res = await api<unknown[]>("/search", {
      auth: false,
      revalidate: 600,
      query: { category, kind: "SERVICE", ...marketQuery(m), pageSize: 1 },
    });
    return res.meta?.total ?? null;
  } catch {
    return null;
  }
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** A professionals section (Attorneys, Realtors, Medical): banner, specialty tiles, license note and results. */
export async function ProSection({ config: c, searchParams }: { config: ProSectionConfig; searchParams: Promise<Params> }) {
  const params = await searchParams;
  const allAreas = [...c.areas, ...(c.moreAreas ?? [])];
  const area = allAreas.find((a) => a.key === one(params.area)) ?? c.areas[0]!;
  const tag = one(params.tag)?.slice(0, 40) || undefined;
  const market = await getMarket();
  const counts = await Promise.all(c.areas.map((a) => countFor(a.category, market)));
  const license = c.license[market.state] ?? c.license.default;
  const Icon = c.icon;
  const headingId = `${c.path.slice(1)}-heading`;

  const href = (key: string, withTag?: string) => {
    const next = new URLSearchParams();
    for (const k of ["q", "city", "state", "zip", "radiusMiles", "language", "verifiedOnly", "sort"]) {
      const v = one(params[k]);
      if (v) next.set(k, v);
    }
    if (key) next.set("area", key);
    if (withTag) next.set("tag", withTag);
    const s = next.toString();
    return s ? `${c.path}?${s}` : c.path;
  };

  return (
    <>
      {/* ---- banner */}
      <section className="relative isolate overflow-hidden bg-peacock text-white" aria-labelledby={headingId}>
        <KolamPattern className="absolute inset-0 -z-10 h-full w-full text-[#7fb7b4]" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_15%_30%,transparent_0%,var(--peacock)_72%)]" aria-hidden />
        <div className="container-page py-7 md:py-9">
          <div className="max-w-4xl">
            <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-semibold">
                <MapPin className="size-3.5" aria-hidden /> {market.name}
              </span>
            </p>
            <h1 id={headingId} className="flex items-center gap-3 text-[1.6rem] font-bold leading-[1.1] sm:text-[2rem] md:text-[2.4rem]">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-marigold text-[#1b1206] md:size-10" aria-hidden>
                <Icon className="size-5" />
              </span>
              <span>{c.title}</span>
            </h1>
            <p className="mt-3 text-white/80 md:text-[1.05rem]">{forArea(c.blurb, market)}</p>
            {counts[0] ? (
              <p className="mt-4">
                <span className="font-display text-2xl font-bold text-marigold">{counts[0]}</span>{" "}
                <span className="text-white/80">{c.countNoun}</span>
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={`/ai?q=${encodeURIComponent(forArea(c.aiPrompt, market))}`} className={buttonClass("primary", "md")}>
                <Sparkles className="size-4" aria-hidden /> Ask Desi AI
              </Link>
              <Link
                href="/provider/onboarding"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-2.5 font-semibold text-white hover:bg-white/10"
              >
                <Briefcase className="size-4" aria-hidden /> {c.listCta}
              </Link>
              <GetAlertsLink topic={c.alertTopic} city={one(params.city) || undefined} state={one(params.city) ? one(params.state) || "TX" : undefined} onDark />
            </div>
          </div>
        </div>
      </section>

      <div className="container-page py-10">
        {/* ---- practice areas */}
        <section aria-labelledby="area-heading">
          <h2 id="area-heading" className="text-xl font-bold">{c.areaHeading}</h2>
          <nav aria-label={c.areaLabel} className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
            {c.areas.map((a, i) => {
              const active = a.key === area.key;
              const AreaIcon = a.icon;
              return (
                <Link
                  key={a.label}
                  href={href(a.key)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex min-w-0 items-center gap-3 rounded-2xl border p-3 transition-all",
                    active
                      ? "border-peacock bg-peacock text-white shadow-md dark:border-marigold dark:bg-surface-2"
                      : "border-line bg-surface hover:-translate-y-0.5 hover:border-ink-2 hover:shadow-sm",
                  )}
                >
                  <span className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-lg", active ? "bg-white/15 text-white" : a.tone)} aria-hidden>
                    <AreaIcon className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-baseline gap-x-2 leading-tight">
                      <span className="font-semibold">{a.label}</span>
                      {counts[i] ? <span className={cn("text-sm", active ? "text-white/75" : "text-ink-2")}>{counts[i]}</span> : null}
                    </span>
                    <span className={cn("mt-0.5 block truncate text-xs", active ? "text-white/75" : "text-ink-2")}>{forArea(a.hint, market)}</span>
                  </span>
                </Link>
              );
            })}
          </nav>
        </section>

        {c.moreAreas?.length ? (
          <details className="mt-4 rounded-2xl border border-line bg-surface p-4" open={c.moreAreas.some((a) => a.key === area.key)}>
            <summary className="cursor-pointer font-semibold">{c.moreLabel ?? "More categories"}</summary>
            <nav aria-label={`More ${c.areaLabel.toLowerCase()} categories`} className="mt-3 flex flex-wrap gap-2">
              {c.moreAreas.map((a) => (
                <Link key={a.key} href={href(a.key)} aria-current={a.key === area.key ? "page" : undefined} className={cn("rounded-full border px-3 py-1.5 text-sm font-medium", a.key === area.key ? "border-peacock bg-peacock text-white" : "border-line hover:border-ink-2")}>
                  {a.label}
                </Link>
              ))}
            </nav>
          </details>
        ) : null}

        {c.tagFilters
          ? c.tagFilters(area.key).map((g) => (
              <div key={g.title} className="mt-4">
                <p className="text-sm font-semibold">{g.title}</p>
                <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                  {g.tags.map((t) => {
                    const on = tag?.toLowerCase() === t.toLowerCase();
                    return (
                      <Link key={t} href={href(area.key, on ? undefined : t)} aria-current={on ? "true" : undefined} className={cn("shrink-0 rounded-full border px-3 py-1 text-sm", on ? "border-marigold bg-marigold/20 font-semibold" : "border-line bg-surface hover:border-ink-2")}>
                        {t}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))
          : null}

        {c.related?.length ? (
          <p className="mt-5 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-ink-2">{c.relatedLabel ?? "See also:"}</span>
            {c.related.map((r) => (
              <Link key={r.href} href={r.href} className="rounded-full border border-line bg-surface px-3 py-1 font-medium hover:border-ink-2">
                {r.label}
              </Link>
            ))}
          </p>
        ) : null}

        {/* ---- notices */}
        <div className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2">
          <p className="flex items-start gap-3 rounded-2xl border border-line bg-surface-2/60 px-4 py-3 text-sm text-ink-2">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-leaf" aria-hidden />
            <span>
              <span className="font-semibold text-ink">{license.lead}</span> {forArea(license.body, market)}{" "}
              <a href={license.href} {...(license.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="font-semibold text-ink underline">
                {license.linkLabel}
              </a>
              .
            </span>
          </p>
          <p className="flex items-start gap-3 rounded-2xl border border-line bg-surface-2/60 px-4 py-3 text-sm text-ink-2">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{c.notePrefix ? <strong className="text-ink">{c.notePrefix} </strong> : null}{REGULATED_DISCLAIMER}</span>
          </p>
        </div>

        <div className="mt-8">
          <SearchView
            path={c.path}
            searchParams={params}
            fixed={{ kind: "SERVICE", category: area.category }}
            keep={tag ? { area: area.key, tag } : { area: area.key }}
          />
        </div>
      </div>
    </>
  );
}
