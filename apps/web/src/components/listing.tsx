import Link from "next/link";
import { ArrowRight, Bath, BedDouble, Briefcase, Heart, Languages, MapPin, Navigation, Ruler, Ticket } from "lucide-react";
import { categoryAccent } from "@desiconnect/ui";
import type { ListingSummaryDto } from "@desiconnect/contracts";
import { toggleFavorite } from "@/app/actions/engagement";
import { cn } from "@/lib/cn";
import { dateBlock, enumText, formatEventWhen, listingHref, money, placeLabel, salary } from "@/lib/format";
import { CategoryIcon } from "./category-icon";
import { DemoBadge, FeaturedBadge, VerificationBadge } from "./ui";

export function FavoriteButton({ listing, back, signedIn }: { listing: Pick<ListingSummaryDto, "id" | "isFavorite" | "title">; back: string; signedIn: boolean }) {
  const on = !!listing.isFavorite;
  if (!signedIn) {
    return (
      <Link href={`/login?next=${encodeURIComponent(back)}`} className="inline-flex size-10 items-center justify-center rounded-full text-ink-2 hover:bg-surface-2" aria-label={`Sign in to save ${listing.title}`}>
        <Heart className="size-5" aria-hidden />
      </Link>
    );
  }
  return (
    <form action={toggleFavorite}>
      <input type="hidden" name="listingId" value={listing.id} />
      <input type="hidden" name="on" value={on ? "false" : "true"} />
      <input type="hidden" name="back" value={back} />
      <button
        className={cn("inline-flex size-10 items-center justify-center rounded-full hover:bg-surface-2", on ? "text-kumkum" : "text-ink-2")}
        aria-label={on ? `Remove ${listing.title} from saved` : `Save ${listing.title}`}
        aria-pressed={on}
      >
        <Heart className={cn("size-5", on && "fill-current")} aria-hidden />
      </button>
    </form>
  );
}

function Meta({ icon: Icon, children }: { icon: typeof MapPin; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="size-3.5 shrink-0 text-ink-2/80" aria-hidden />
      {children}
    </span>
  );
}

/** One result row. The layout adapts to the listing kind so jobs, rentals and services each show what matters. */
export function ListingRow({ listing, back, signedIn }: { listing: ListingSummaryDto; back: string; signedIn: boolean }) {
  const l = listing;
  return (
    <article className="group relative flex gap-4 border-b border-line py-5 last:border-b-0">
      {l.event ? <DateBlock iso={l.event.startAt} state={l.location?.state} /> : <CategoryIcon icon={l.category.icon} slug={l.category.slug} />}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {l.provider ? <VerificationBadge status={l.provider.verification} /> : null}
          {l.featured ? <FeaturedBadge /> : null}
          {l.isDemo ? <DemoBadge /> : null}
          <span className="text-xs font-medium text-ink-2">{l.subcategory?.name ?? l.category.name}</span>
        </div>
        <h3 className="mt-1 text-lg font-semibold leading-snug">
          <Link href={listingHref(l)} className="after:absolute after:inset-0 hover:underline">
            {l.title}
          </Link>
        </h3>
        {l.provider ? <p className="text-sm text-ink-2">{l.provider.businessName}</p> : null}
        {l.job ? <p className="text-sm text-ink-2">{l.job.company}</p> : null}
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-2">
          <Meta icon={MapPin}>
            {l.job?.workArrangement === "REMOTE" ? "Remote" : placeLabel(l.location)}
            {l.distanceMiles !== null ? <span className="text-ink-2/80">({l.distanceMiles} mi)</span> : null}
          </Meta>
          {l.event ? <Meta icon={Ticket}>{formatEventWhen(l.event.startAt, l.event.endAt, l.location?.state)}</Meta> : null}
          {l.job ? <Meta icon={Briefcase}>{enumText(l.job.employmentType)}, {enumText(l.job.workArrangement).toLowerCase()}</Meta> : null}
          {l.property ? (
            <>
              {l.property.beds !== null ? <Meta icon={BedDouble}>{l.property.beds} bd</Meta> : null}
              {l.property.baths !== null ? <Meta icon={Bath}>{l.property.baths} ba</Meta> : null}
              {l.property.sqft ? <Meta icon={Ruler}>{l.property.sqft.toLocaleString("en-US")} sq ft</Meta> : null}
            </>
          ) : null}
          {l.languages.length ? <Meta icon={Languages}>{l.languages.slice(0, 4).join(", ")}</Meta> : null}
        </div>
        <Price listing={l} className="mt-2 text-left sm:hidden" />
      </div>
      <div className="relative z-10 flex shrink-0 flex-col items-end justify-between gap-2">
        <FavoriteButton listing={l} back={back} signedIn={signedIn} />
        <Price listing={l} className="hidden text-right sm:block" />
      </div>
    </article>
  );
}

function directionsUrl(l: ListingSummaryDto) {
  const q = [l.title, l.location.addressLine, l.location.city, l.location.state].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/** Result tile: a tinted band with the category icon (or the date, for events), then the name and the one or two facts that matter. */
export function ListingCard({ listing: l, back, signedIn }: { listing: ListingSummaryDto; back: string; signedIn: boolean }) {
  const color = categoryAccent[l.category.slug] ?? "#15525c";
  const remote = l.job?.workArrangement === "REMOTE";
  const detail = l.event
    ? l.event.venue
    : l.job
      ? `${l.job.company} · ${enumText(l.job.employmentType)}`
      : l.property
        ? [l.property.beds !== null ? `${l.property.beds} bd` : null, l.property.baths !== null ? `${l.property.baths} ba` : null, l.property.sqft ? `${l.property.sqft.toLocaleString("en-US")} sq ft` : null].filter(Boolean).join(" · ")
        : l.provider?.businessName && l.provider.businessName !== l.title
          ? l.provider.businessName
          : null;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-24px_rgba(14,59,67,0.45)]">
      <div className="relative flex h-24 items-center justify-center" style={{ backgroundColor: `color-mix(in srgb, ${color} 10%, transparent)` }}>
        {l.event ? (
          <DateBlock iso={l.event.startAt} state={l.location?.state} className="shadow-sm" />
        ) : (
          <CategoryIcon icon={l.category.icon} slug={l.category.slug} sub={l.subcategory?.slug} size="xl" className="bg-surface shadow-sm" />
        )}
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color }}>{l.subcategory?.name ?? l.category.name}</span>
          {l.provider ? <VerificationBadge status={l.provider.verification} /> : null}
          {l.featured ? <FeaturedBadge /> : null}
          {l.isDemo ? <DemoBadge /> : null}
        </div>
        <h3 className="mt-0.5 line-clamp-2 text-[15px] font-bold leading-snug">
          <Link href={listingHref(l)} className="after:absolute after:inset-0 after:z-0 hover:underline">
            {l.title}
          </Link>
        </h3>
        {detail ? <p className="mt-0.5 line-clamp-1 text-xs text-ink-2">{detail}</p> : null}
        <p className="mt-1 flex items-start gap-1 text-xs text-ink-2">
          <MapPin className="mt-px size-3.5 shrink-0" aria-hidden />
          <span className="line-clamp-2">
            {remote ? "Remote" : placeLabel(l.location)}
            {l.distanceMiles !== null && !remote ? <span className="text-ink-2/80"> · {l.distanceMiles} mi</span> : null}
          </span>
        </p>
        {l.languages.length ? (
          <p className="mt-1 flex items-start gap-1 text-xs text-ink-2">
            <Languages className="mt-px size-3.5 shrink-0" aria-hidden />
            <span className="line-clamp-1">{l.languages.slice(0, 3).join(", ")}</span>
          </p>
        ) : null}
        <Price listing={l} className="mt-1 text-xs" />
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-peacock-2 group-hover:gap-1.5 dark:text-marigold">
            Details <ArrowRight className="size-3.5 transition-all" aria-hidden />
          </span>
          {!remote && !l.job ? (
            <a
              href={directionsUrl(l)}
              target="_blank"
              rel="noopener noreferrer"
              className="relative z-10 inline-flex size-8 items-center justify-center rounded-full border border-line text-ink-2 hover:border-ink-2 hover:text-ink"
              aria-label={`Directions to ${l.title} (opens Google Maps)`}
              title="Directions"
            >
              <Navigation className="size-3.5" aria-hidden />
            </a>
          ) : null}
        </div>
      </div>
      {/* Last in the DOM so the listing name is the card's first link; shown top-right. */}
      <div className="absolute right-1.5 top-1.5 z-10 scale-90 rounded-full bg-surface/90 backdrop-blur">
        <FavoriteButton listing={l} back={back} signedIn={signedIn} />
      </div>
    </article>
  );
}

/** Grid wrapper so every page lays tiles out the same way. */
export function ListingGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5", className)}>{children}</div>;
}

function Price({ listing: l, className }: { listing: ListingSummaryDto; className?: string }) {
  const text = l.property
    ? `${money(l.property.price)}${l.property.transactionType === "SALE" ? "" : "/mo"}`
    : l.job
      ? salary(l.job)
      : l.priceText;
  if (!text) return null;
  return <p className={cn("text-sm font-semibold sm:max-w-40", className)}>{text}</p>;
}

export function DateBlock({ iso, state, className }: { iso: string; state?: string | null; className?: string }) {
  const d = dateBlock(iso, state);
  return (
    <div className={cn("flex w-14 shrink-0 flex-col items-center overflow-hidden rounded-xl border border-line bg-surface text-center", className)} aria-hidden>
      <span className="w-full bg-kumkum py-0.5 text-[0.7rem] font-bold text-white">{d.month}</span>
      <span className="font-display text-2xl font-bold leading-tight">{d.day}</span>
      <span className="pb-1 text-[0.7rem] text-ink-2">{d.weekday}</span>
    </div>
  );
}

/** Compact item for homepage strips. */
export function ListingMini({ listing: l }: { listing: ListingSummaryDto }) {
  return (
    <Link href={listingHref(l)} className="group flex gap-3 rounded-2xl p-2 -mx-2 hover:bg-surface-2">
      {l.event ? <DateBlock iso={l.event.startAt} state={l.location?.state} /> : <CategoryIcon icon={l.category.icon} slug={l.category.slug} size="md" />}
      <div className="min-w-0">
        <p className="font-semibold leading-snug group-hover:underline">{l.title}</p>
        <p className="mt-0.5 text-sm text-ink-2">
          {l.event ? `${l.event.venue}, ${l.location.city}` : l.job ? `${l.job.company}, ${l.job.workArrangement === "REMOTE" ? "Remote" : l.location.city}` : placeLabel(l.location)}
        </p>
        <p className="mt-0.5 text-sm font-medium">
          {l.property ? `${money(l.property.price)}${l.property.transactionType === "SALE" ? "" : " / month"}` : l.job ? salary(l.job) : l.priceText}
        </p>
      </div>
    </Link>
  );
}
