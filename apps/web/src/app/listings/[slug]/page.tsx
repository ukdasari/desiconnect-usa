import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Building2, CalendarDays, Globe, Languages, Mail, MapPin, MessageCircle, Phone, Users, ShieldCheck } from "lucide-react";
import { CATEGORY_NOTICES, isUnclaimedListing, REGULATED_DISCLAIMER, whatsappHref, type ListingDetailDto, type SlotsDto } from "@desiconnect/contracts";
import { BookingPicker } from "@/components/booking";
import { BuyTicketsForm } from "@/components/payments-ui";
import { CategoryIcon } from "@/components/category-icon";
import { InquiryForm, ReportForm, ReviewForm, RsvpForm } from "@/components/forms";
import { FavoriteButton } from "@/components/listing";
import { Alert, Badge, ButtonLink, DemoBadge, FeaturedBadge, VerificationBadge } from "@/components/ui";
import { apiOrNull } from "@/lib/api";
import { enumText, formatDate, formatEventWhen, money, salary } from "@/lib/format";
import { getMe } from "@/lib/session";
import { blockProvider, unblockProvider } from "@/app/actions/profile";
import { JsonLd } from "@/components/json-ld";
import { ContactLink, ShareButtons, TrackView } from "@/components/listing-activity";
import { siteUrl } from "@/lib/seo";
import { listingStructuredData } from "@/lib/structured-data";

type Props = { params: Promise<{ slug: string }>; searchParams?: Promise<{ review?: string }> };

async function load(slug: string) {
  return (await apiOrNull<ListingDetailDto>(`/listings/${encodeURIComponent(slug)}`))?.data ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = await load((await params).slug);
  if (!l) return { title: "Listing not found" };
  const place = `${l.location.city}, ${l.location.state}`;
  return {
    title: l.event || l.job ? l.title : `${l.title} · ${place}`,
    description: l.excerpt,
    alternates: { canonical: `/listings/${l.slug}` },
    openGraph: { title: l.title, description: l.excerpt, url: `/listings/${l.slug}`, type: "website" },
    // Sample data and listings that aren't public shouldn't show up in search engines.
    robots: l.isDemo || l.status !== "PUBLISHED" ? { index: false, follow: false } : undefined,
  };
}

const CTA: Record<string, { heading: string; button: string; placeholder: string }> = {
  SERVICE: { heading: "Get a price", button: "Ask for a price", placeholder: "Describe the job: what needs doing, size or quantity, address area, and anything that helps them price it." },
  PROPERTY: { heading: "Contact the owner", button: "Send message", placeholder: "Introduce yourself, your move-in date and any questions about the property." },
  EVENT: { heading: "Ask the organizer", button: "Send question", placeholder: "Ask about parking, food, accessibility or group tickets." },
  JOB: { heading: "Ask the employer", button: "Send question", placeholder: "Ask about the role, visa sponsorship or the interview process." },
  RESOURCE: { heading: "Contact", button: "Send message", placeholder: "How can they help?" },
};

export default async function ListingPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const reviewOpen = (await searchParams)?.review === "1";
  const [listing, me] = await Promise.all([load(slug), getMe()]);
  if (!listing) notFound();
  const l = listing;
  const slots =
    l.provider?.bookingEnabled && l.status === "PUBLISHED" && me?.id !== l.ownerId
      ? ((await apiOrNull<SlotsDto>(`/listings/${l.id}/slots`, { auth: false }).catch(() => null))?.data ?? null)
      : null;
  const back = `/listings/${l.slug}`;
  const isOwner = me?.id === l.ownerId;
  const cta = CTA[l.kind] ?? CTA.SERVICE!;
  const unclaimed = isUnclaimedListing(l);
  const notice = l.subcategory ? CATEGORY_NOTICES[l.subcategory.slug] : undefined;
  const waHref = l.provider?.whatsapp ? whatsappHref(l.provider.whatsapp, `Hi, I found ${l.title} on 1StopDesi.`) : null;
  const full = !!(l.event?.capacity && l.event.registeredCount >= l.event.capacity);

  const structured = !l.isDemo && l.status === "PUBLISHED" ? listingStructuredData(l, `${siteUrl()}${back}`) : null;

  return (
    <div className="container-page py-5 md:py-8">
      {structured ? <JsonLd data={structured} /> : null}
      {!isOwner && l.status === "PUBLISHED" && !l.isDemo ? <TrackView listingId={l.id} /> : null}
      {l.isBlocked ? (
        <Alert tone="warning" title={l.provider ? "You blocked this business" : "You blocked this listing"} className="mb-6">
          {l.provider ? "Their listings are hidden from you and they can’t message you." : "It’s hidden from your results."}{" "}
          <form action={unblockProvider} className="inline">
            <input type="hidden" name="id" value={l.id} />
            <input type="hidden" name="back" value={`/listings/${l.slug}`} />
            <button className="font-semibold underline">Unblock</button>
          </form>
        </Alert>
      ) : null}
      <nav aria-label="Breadcrumb" className="text-sm text-ink-2">
        <Link href={`/c/${l.category.slug}`} className="hover:underline">{l.category.name}</Link>
        {l.subcategory ? (
          <>
            <span aria-hidden className="mx-2">/</span>
            <Link href={`/c/${l.category.slug}?category=${l.subcategory.slug}`} className="hover:underline">{l.subcategory.name}</Link>
          </>
        ) : null}
      </nav>

      {isOwner && l.status !== "PUBLISHED" ? (
        <Alert className="mt-4" tone={l.status === "REJECTED" ? "danger" : "warning"} title={`Only you can see this listing (${enumText(l.status).toLowerCase()})`}>
          {l.rejectionReason ? <>Moderator note: {l.rejectionReason}. </> : null}
          <Link href={`/provider/listings/${l.id}`}>Manage this listing</Link>
        </Alert>
      ) : null}
      {l.isDemo ? (
        <Alert className="mt-4" tone="info" title="This is demonstration content">
          It shows how listings work on 1StopDesi. The business, contact details and any license number are not real.
        </Alert>
      ) : null}

      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <article>
          <div className="flex items-start gap-4">
            <CategoryIcon icon={l.category.icon} slug={l.category.slug} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {l.provider ? <VerificationBadge status={l.provider.verification} /> : null}
                {l.featured ? <FeaturedBadge /> : null}
          {l.isDemo ? <DemoBadge /> : null}
              </div>
              <h1 className="mt-1.5 text-2xl font-bold leading-tight md:text-[2rem]">{l.title}</h1>
              {l.provider ? (
                <p className="mt-2 text-ink-2">
                  by <Link href={`/providers/${l.provider.id}`} className="font-semibold text-ink hover:underline">{l.provider.businessName}</Link>
                </p>
              ) : l.job ? (
                <p className="mt-2 text-ink-2">{l.job.company}</p>
              ) : null}
            </div>
            <FavoriteButton listing={l} back={back} signedIn={!!me} />
          </div>
          {l.kind === "SERVICE" && (l.contactPhone || l.website || waHref || l.location.addressLine) ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {l.contactPhone ? (
                <ContactLink listingId={l.id} href={`tel:${l.contactPhone}`} className="inline-flex h-10 items-center gap-2 rounded-full bg-peacock px-4 text-sm font-semibold text-white hover:bg-peacock-2">
                  <Phone className="size-4" aria-hidden /> Call
                </ContactLink>
              ) : null}
              {l.location.addressLine ? (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([l.title, l.location.addressLine, l.location.city, l.location.state].join(", "))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-semibold hover:border-peacock-2"
                >
                  <MapPin className="size-4" aria-hidden /> Directions
                </a>
              ) : null}
              {l.website ? (
                <ContactLink listingId={l.id} href={l.website} rel="noopener noreferrer nofollow" target="_blank" className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-semibold hover:border-peacock-2">
                  <Globe className="size-4" aria-hidden /> Website
                </ContactLink>
              ) : null}
              {waHref ? (
                <a href={waHref} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-semibold hover:border-peacock-2">
                  WhatsApp
                </a>
              ) : null}
            </div>
          ) : null}
          {l.status === "PUBLISHED" ? (
            <div className="mt-3">
              <ShareButtons listingId={l.isDemo ? undefined : l.id} title={l.title} url={`${siteUrl()}${back}`} />
            </div>
          ) : null}

          <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-2 md:p-5">
            {l.event ? (
              <>
                <Fact icon={CalendarDays} label="When">{formatEventWhen(l.event.startAt, l.event.endAt, l.location?.state)}</Fact>
                <Fact icon={MapPin} label="Where">{l.event.venue}, {l.location.city}, {l.location.state}</Fact>
                <Fact icon={Users} label="Attending">
                  {l.event.registeredCount}{l.event.capacity ? ` of ${l.event.capacity} spots` : " registered"}
                </Fact>
                <Fact label="Tickets">{l.event.isFree ? "Free" : (l.priceText ?? "Paid")}</Fact>
              </>
            ) : null}
            {l.job ? (
              <>
                <Fact icon={Building2} label="Company">{l.job.company}</Fact>
                <Fact label="Type">{enumText(l.job.employmentType)}, {enumText(l.job.workArrangement).toLowerCase()}</Fact>
                <Fact label="Pay">{salary(l.job) ?? "Not listed"}</Fact>
                <Fact icon={MapPin} label="Location">{l.job.workArrangement === "REMOTE" ? "Remote (USA)" : `${l.location.city}, ${l.location.state}`}</Fact>
              </>
            ) : null}
            {l.property ? (
              <>
                <Fact label={l.property.transactionType === "SALE" ? "Price" : "Rent"}>
                  {money(l.property.price)}{l.property.transactionType === "SALE" ? "" : " / month"}
                </Fact>
                <Fact label="Home">
                  {enumText(l.property.propertyType)}
                  {l.property.beds !== null ? `, ${l.property.beds} bed` : ""}
                  {l.property.baths !== null ? `, ${l.property.baths} bath` : ""}
                  {l.property.sqft ? `, ${l.property.sqft.toLocaleString("en-US")} sq ft` : ""}
                </Fact>
                <Fact icon={MapPin} label="Area">{l.location.city}, {l.location.state}</Fact>
                <Fact label="Available">{l.property.availableFrom ? formatDate(l.property.availableFrom) : "Ask the owner"}</Fact>
              </>
            ) : null}
            {l.kind === "SERVICE" ? (
              <>
                {l.location.addressLine ? (
                  <Fact icon={MapPin} label="Address">
                    {l.location.addressLine}, {l.location.city}, {l.location.state}{" "}
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([l.title, l.location.addressLine, l.location.city, l.location.state].join(", "))}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-1 whitespace-nowrap text-sm font-semibold text-peacock-2 underline dark:text-marigold"
                    >
                      Get directions
                    </a>
                  </Fact>
                ) : (
                  <Fact icon={MapPin} label="Based in">{l.location.city}, {l.location.state}</Fact>
                )}
                {l.priceText ? <Fact label="Pricing">{l.priceText}</Fact> : null}
              </>
            ) : null}
            {l.languages.length ? <Fact icon={Languages} label="Languages">{l.languages.join(", ")}</Fact> : null}
          </dl>

          <section className="mt-6">
            <h2 className="text-xl font-bold">About</h2>
            <p className="prose-measure mt-3 whitespace-pre-line leading-relaxed">{l.description}</p>
            {l.job?.skills.length || l.tags.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {(l.job?.skills.length ? l.job.skills : l.tags).map((t) => <Badge key={t}>{t}</Badge>)}
              </div>
            ) : null}
          </section>

          {notice ? <Alert className="mt-8" tone="info" title={notice.title}>{notice.body}</Alert> : null}

          {l.regulated ? (
            <section className="mt-8">
              <h2 className="text-xl font-bold">Licenses and verification</h2>
              {l.credentials.length ? (
                <ul className="mt-3 divide-y divide-line rounded-3xl border border-line bg-surface">
                  {l.credentials.map((c) => (
                    <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                      <div>
                        <p className="font-semibold">{enumText(c.type)}</p>
                        <p className="text-sm text-ink-2">
                          {c.jurisdiction} license {c.licenseNumber}
                          {c.issuingAuthority ? `, ${c.issuingAuthority}` : ""}
                          {c.expiresAt ? `, expires ${formatDate(c.expiresAt)}` : ""}
                        </p>
                      </div>
                      {c.reviewStatus === "VERIFIED" ? (
                        <Badge tone="leaf"><BadgeCheck className="size-3.5" aria-hidden />Checked {c.reviewedAt ? formatDate(c.reviewedAt) : ""}</Badge>
                      ) : (
                        <Badge tone="marigold">Not yet checked</Badge>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-ink-2">This provider hasn&rsquo;t submitted a license yet.</p>
              )}
              <p className="mt-3 text-sm text-ink-2">{REGULATED_DISCLAIMER}</p>
            </section>
          ) : null}

          <section className="mt-10">
            <h2 className="text-xl font-bold">Reviews</h2>
            {l.ratingCount ? (
              <p className="mt-1 text-ink-2">{l.ratingAverage} out of 5 from {l.ratingCount} {l.ratingCount === 1 ? "review" : "reviews"}</p>
            ) : (
              <p className="mt-1 text-ink-2">No reviews yet. Reviews appear after moderation; we never add ratings that customers didn&rsquo;t write.</p>
            )}
            <ul className="mt-4 space-y-4">
              {l.reviews.map((r) => (
                <li key={r.id} className="rounded-2xl border border-line bg-surface p-4">
                  <p className="font-semibold">{r.rating} / 5 <span className="font-normal text-ink-2">from {r.authorName}, {formatDate(r.createdAt)}</span></p>
                  <p className="mt-1">{r.body}</p>
                </li>
              ))}
            </ul>
            {me && !isOwner && l.status === "PUBLISHED" ? (
              <details className="mt-4" id="write-review" open={reviewOpen}>
                <summary className="cursor-pointer text-sm font-semibold underline">Write a review</summary>
                <div className="mt-3 max-w-lg"><ReviewForm listingId={l.id} back={back} /></div>
              </details>
            ) : null}
          </section>
        </article>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          {l.kind === "JOB" && !isOwner ? (
            <div className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="text-lg font-bold">Apply for this job</h2>
              <p className="mt-1 text-sm text-ink-2">Upload your resume and an optional note. You&rsquo;ll see status updates under My requests.</p>
              <ButtonLink href={me ? `/listings/${l.slug}/apply` : `/login?next=${encodeURIComponent(`/listings/${l.slug}/apply`)}`} className="mt-4 w-full">
                Apply now
              </ButtonLink>
            </div>
          ) : null}
          {l.kind === "EVENT" && !isOwner && l.status === "PUBLISHED" ? (
            <div className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="text-lg font-bold">{full ? "This event is full" : l.event?.ticketsEnabled ? "Get tickets" : "Save your spot"}</h2>
              {l.event?.ticketUrl ? (
                <p className="mt-1 text-sm text-ink-2">Tickets are sold by the organizer. <a href={l.event.ticketUrl} rel="noopener noreferrer nofollow" target="_blank" className="font-semibold text-ink underline">Buy tickets</a></p>
              ) : null}
              {l.event?.ticketsEnabled && l.event.ticketPriceCents && !full ? (
                <div className="mt-4">
                  <BuyTicketsForm listingId={l.id} priceCents={l.event.ticketPriceCents} left={l.event.capacity ? l.event.capacity - l.event.registeredCount : null} back={back} signedIn={!!me} />
                </div>
              ) : (
                <div className="mt-4"><RsvpForm listingId={l.id} back={back} signedIn={!!me} full={full} /></div>
              )}
            </div>
          ) : null}

          {unclaimed ? (
            <div className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="text-lg font-bold">Not claimed yet</h2>
              <p className="mt-1 text-sm text-ink-2">
                We listed this business from public information. It hasn&apos;t claimed its listing, so requests can&apos;t be sent through 1StopDesi yet.
                {l.contactPhone
                  ? " Call them directly using the number on this page."
                  : l.website
                    ? " Reach them through their website, linked on this page."
                    : l.location.addressLine
                      ? " We don't have a phone number or website for them yet, so visit them at the address on this page."
                      : " We don't have their phone number, website or street address yet."}
              </p>
              {l.location.addressLine && !l.contactPhone && !l.website ? (
                <p className="mt-3 text-sm">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([l.title, l.location.addressLine, l.location.city, l.location.state].join(", "))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold underline"
                  >
                    Get directions
                  </a>
                </p>
              ) : null}
              {!l.contactPhone && !l.website ? (
                <p className="mt-2 text-sm text-ink-2">
                  Know their number or website? <Link href={`/business-removal?listing=${encodeURIComponent(l.slug)}`} className="font-semibold underline">Send us the details</Link> and we&apos;ll add them after checking.
                </p>
              ) : null}
              <p className="mt-3 text-sm">
                Own this business? <Link href={`/listings/${l.slug}/claim`} className="font-semibold underline">Claim this listing</Link> to manage it and receive requests.
              </p>
              <p className="mt-2 text-sm text-ink-2">
                Something wrong, or want it removed? <Link href={`/business-removal?listing=${encodeURIComponent(l.slug)}`} className="font-semibold underline">Correct or remove this listing</Link>.
              </p>
            </div>
          ) : null}

          {slots ? (
            <div className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="text-lg font-bold">Book a time</h2>
              <p className="mt-1 text-sm text-ink-2">Pick a time that works. {l.provider?.businessName} confirms it by email.</p>
              <div className="mt-4"><BookingPicker listingId={l.id} slots={slots} back={back} signedIn={!!me} /></div>
            </div>
          ) : null}

          {!isOwner && !unclaimed && l.status === "PUBLISHED" ? (
            <div className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="text-lg font-bold">{cta.heading}</h2>
              <p className="mt-1 flex items-start gap-1.5 text-sm text-ink-2">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-leaf" aria-hidden />
                <span>Private: your email and phone are never shared. Messages and prices come through 1StopDesi, and we email you when they reply.</span>
              </p>
              <div className="mt-4">
                <InquiryForm listingId={l.id} back={back} signedIn={!!me} ctaLabel={cta.button} placeholder={cta.placeholder} askTimeline={l.kind === "SERVICE"} />
              </div>
            </div>
          ) : null}

          {waHref ? (
            <ContactLink
              listingId={l.id}
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#128c4a] px-4 py-3 font-semibold text-white hover:opacity-90"
            >
              <MessageCircle className="size-5" aria-hidden /> Chat on WhatsApp
            </ContactLink>
          ) : null}

          {l.contactPhone || l.website || l.contactEmail ? (
            <div className="rounded-3xl border border-line p-6 text-sm">
              <h2 className="font-semibold">{l.contactHidden ? "Website" : "Direct contact"}</h2>
              <ul className="mt-2 space-y-1.5 text-ink-2">
                {l.contactPhone ? <li className="flex items-center gap-2"><Phone className="size-4" aria-hidden /><ContactLink listingId={l.id} href={`tel:${l.contactPhone}`} className="hover:underline">{l.contactPhone}</ContactLink></li> : null}
                {l.contactEmail ? <li className="flex items-center gap-2"><Mail className="size-4" aria-hidden /><ContactLink listingId={l.id} href={`mailto:${l.contactEmail}`} className="break-all hover:underline">{l.contactEmail}</ContactLink></li> : null}
                {l.website ? <li className="flex items-center gap-2"><Globe className="size-4" aria-hidden /><ContactLink listingId={l.id} href={l.website} rel="noopener noreferrer nofollow" target="_blank" className="break-all hover:underline">{l.website.replace(/^https?:\/\//, "")}</ContactLink></li> : null}
              </ul>
            </div>
          ) : null}

          {me && !isOwner ? (
            <details className="px-1 text-sm">
              <summary className="cursor-pointer text-ink-2 underline">Report this listing</summary>
              <div className="mt-3"><ReportForm listingId={l.id} back={back} /></div>
            </details>
          ) : null}
          {me && !isOwner && !l.isBlocked ? (
            <details className="px-1 text-sm">
              <summary className="cursor-pointer text-ink-2 underline">Block this {l.provider ? "business" : "listing"}</summary>
              <form action={blockProvider} className="mt-3 space-y-3 rounded-2xl border border-line bg-surface p-4">
                <input type="hidden" name="listingId" value={l.id} />
                <p className="text-ink-2">
                  You won&rsquo;t see {l.provider ? `${l.provider.businessName}’s listings` : "this listing"}
                  {l.provider ? " and they can’t message you" : ""}. The 1StopDesi team will also review it. You can unblock in Profile &amp; security.
                </p>
                <button className="rounded-xl bg-kumkum px-4 py-2 font-semibold text-white hover:opacity-90">Block {l.provider?.businessName ?? "this listing"}</button>
              </form>
            </details>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function Fact({ icon: Icon, label, children }: { icon?: typeof MapPin; label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-sm text-ink-2">
        {Icon ? <Icon className="size-4" aria-hidden /> : null}
        {label}
      </dt>
      <dd className="mt-0.5 font-semibold">{children}</dd>
    </div>
  );
}
