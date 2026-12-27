import { getT } from "@/lib/i18n";
import Link from "next/link";
import {
  getCategory,
  type ListingKind,
  type ListingSummaryDto,
} from "@desiconnect/contracts";
import { api, ApiError } from "@/lib/api";
import { getLocation, getMe } from "@/lib/session";
import { getMarket } from "@/lib/market";
import { marketHref } from "@/lib/market-path";
import { ListingCard, ListingGrid } from "./listing";
import { RestaurantCard } from "./restaurant-card";
import { Alert, Button, EmptyState, Input } from "./ui";

type Params = Record<string, string | string[] | undefined>;

interface Props {
  path: string;
  searchParams: Params;
  /** Fixed filters for section pages (e.g. kind=JOB on /jobs). */
  fixed?: { kind?: ListingKind; category?: string };
  /** "cards" shows restaurant cards in a grid instead of rows. */
  layout?: "rows" | "cards";
  /** Page-level query values the filter form must keep (for example the practice area on /attorneys). */
  keep?: Record<string, string>;
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function SearchView({ path, searchParams, fixed = {}, layout = "rows", keep = {} }: Props) {
  const [me, savedLoc, t, market] = await Promise.all([getMe(), getLocation(), getT(), getMarket()]);
  // Links carry the region path (/nj/restaurants?...) so copied links open in the same region.
  const mp = (href: string) => marketHref(market, href);
  const p = (k: string) => one(searchParams[k]);
  const hasLocationParam = ["city", "state", "zip"].some((k) => p(k));
  const category = fixed.category ?? p("category");
  const kind = fixed.kind ?? getCategory(category)?.kind;

  const query: Record<string, string | undefined> = {
    q: p("q") || undefined,
    category: category || undefined,
    kind: fixed.kind,
    city: hasLocationParam ? p("city") || undefined : savedLoc.city,
    state: hasLocationParam ? p("state") || undefined : savedLoc.state,
    zip: hasLocationParam ? p("zip") || undefined : savedLoc.zip,
    radiusMiles: p("radiusMiles") || "40",
    language: p("language") || undefined,
    tag: p("tag") || undefined,
    verifiedOnly: p("verifiedOnly") || undefined,
    from: p("from") || undefined,
    to: p("to") || undefined,
    employmentType: p("employmentType") || undefined,
    workArrangement: p("workArrangement") || undefined,
    transactionType: p("transactionType") || undefined,
    propertyType: p("propertyType") || undefined,
    minPrice: p("minPrice") || undefined,
    maxPrice: p("maxPrice") || undefined,
    minBeds: p("minBeds") || undefined,
    // Events list soonest first; everything else by best match.
    sort: p("sort") || (kind === "EVENT" ? "start_date" : undefined),
    page: p("page") || "1",
    pageSize: "15",
  };
  if (p("anywhere") === "1") Object.assign(query, { city: undefined, state: undefined, zip: undefined });
  const nationwide = !query.city && !query.state && !query.zip;

  let results: ListingSummaryDto[] = [];
  let meta: { total: number; page: number; totalPages: number; locationNote?: string | null } = { total: 0, page: 1, totalPages: 1 };
  let error: ApiError | null = null;
  try {
    const res = await api<ListingSummaryDto[]>("/search", { query });
    results = res.data;
    meta = res.meta as typeof meta;
  } catch (err) {
    if (err instanceof ApiError) error = err;
    else throw err;
  }

  const qs = new URLSearchParams(Object.entries(searchParams).flatMap(([k, v]) => (v === undefined ? [] : [[k, one(v)]])));
  // Refining keywords keeps the ZIP, city, radius and other filters; only q and page reset.
  const carry: Record<string, string> = Object.fromEntries([...qs].filter(([k, v]) => v && k !== "q" && k !== "page"));
  if (category && !fixed.category) carry.category = category;
  const back = mp(`${path}${qs.toString() ? `?${qs}` : ""}`);
  const pageHref = (n: number) => {
    const next = new URLSearchParams(qs);
    next.set("page", String(n));
    return mp(`${path}?${next}`);
  };

  return (
    <div className="mt-8 grid gap-6">
      {/* Only the Explore page gets a search box; listing pages show their results straight away. */}
      {path === "/search" ? (
        <form action={mp(path)} method="get" role="search" className="flex max-w-2xl gap-2">
          {Object.entries({ ...carry, ...keep }).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
          <label htmlFor="f-q" className="sr-only">{t("search.keywords")}</label>
          <Input id="f-q" name="q" defaultValue={p("q")} placeholder="Tiffin, tax preparer, garba…" className="flex-1" />
          <Button type="submit">{t("search.show")}</Button>
        </form>
      ) : null}

      <section aria-label="Results" aria-live="polite">
        {error ? (
          <Alert tone="danger" title="Search isn't available right now">{error.message}</Alert>
        ) : (
          <>
            <h2 className="text-sm font-normal text-ink-2">
              <span className="font-semibold text-ink">{meta.total.toLocaleString("en-US")} {meta.total === 1 ? t("search.result") : t("search.results")}</span>
              {meta.locationNote ? ` ${meta.locationNote.charAt(0).toLowerCase()}${meta.locationNote.slice(1)}` : ` ${t("search.across")}`}
            </h2>
            {results.length ? (
              layout === "cards" ? (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {results.map((l) => <RestaurantCard key={l.id} listing={l} back={back} signedIn={!!me} />)}
                </div>
              ) : (
                <ListingGrid className="mt-4">
                  {results.map((l) => <ListingCard key={l.id} listing={l} back={back} signedIn={!!me} />)}
                </ListingGrid>
              )
            ) : (
              <div className="mt-4">
                <EmptyState
                  title={t("search.nothing")}
                  action={
                    nationwide ? (
                      p("q") ? <Link href={mp(`${path}?${new URLSearchParams(Object.fromEntries([...qs].filter(([k]) => k !== "q" && k !== "page")))}`)} className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-ink-2">{t("search.clearKeywords")}</Link> : null
                    ) : (
                      <>
                        {Number(query.radiusMiles) < 100 ? <Link href={mp(`${path}?${new URLSearchParams({ ...Object.fromEntries(qs), radiusMiles: "100", page: "1" })}`)} className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-ink-2">{t("search.within100")}</Link> : null}
                        <Link href={mp(`${path}?${new URLSearchParams({ ...Object.fromEntries(qs), anywhere: "1", page: "1" })}`)} className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-ink-2">{t("search.wholeUsa")}</Link>
                      </>
                    )
                  }
                >
                  {nationwide
                    ? t("search.noneUsa")
                    : t("search.tryWider")}
                </EmptyState>
              </div>
            )}
            {meta.totalPages > 1 ? (
              <nav aria-label="Pagination" className="mt-6 flex items-center justify-between">
                {meta.page > 1 ? <Link href={pageHref(meta.page - 1)} className="rounded-full border border-line px-4 py-2 text-sm font-semibold">{t("search.previous")}</Link> : <span />}
                <span className="text-sm text-ink-2">{t("search.pageOf", { page: meta.page, total: meta.totalPages })}</span>
                {meta.page < meta.totalPages ? <Link href={pageHref(meta.page + 1)} className="rounded-full border border-line px-4 py-2 text-sm font-semibold">{t("search.next")}</Link> : <span />}
              </nav>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
