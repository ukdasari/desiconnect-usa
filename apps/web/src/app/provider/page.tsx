import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { CATEGORIES, type ClaimDto, type ProviderDashboardDto } from "@desiconnect/contracts";
import { withdrawClaim } from "@/app/actions/engagement";
import { CredentialForm } from "@/components/provider-forms";
import { Alert, Badge, ButtonLink, EmptyState, PageHeader, Stat, VerificationBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { enumText, formatDate, relativeTime } from "@/lib/format";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Provider dashboard" };

const claimTone = { PENDING: "marigold", APPROVED: "leaf", REJECTED: "kumkum", WITHDRAWN: "neutral" } as const;
const statusTone = { PUBLISHED: "leaf", PENDING_REVIEW: "marigold", REJECTED: "kumkum", DRAFT: "neutral", ARCHIVED: "neutral" } as const;

export default async function ProviderDashboard({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const me = await getMe();
  if (!me) redirect("/login?next=/provider");
  const { welcome } = await searchParams;
  const { data } = await api<ProviderDashboardDto | (Omit<ProviderDashboardDto, "provider"> & { provider: null })>("/provider/dashboard");
  const { provider, listings, stats } = data;
  const claims = provider ? (await api<ClaimDto[]>("/me/claims")).data.filter((c) => c.status !== "WITHDRAWN") : [];
  const regulated = provider?.categories.some((c) => CATEGORIES.find((x) => x.slug === c.slug)?.regulated);

  if (!provider && !listings.length) {
    return (
      <div className="container-page py-10">
        <PageHeader title="Share with the community" description="Choose what you'd like to post. Both are free while we launch city by city." />
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-line bg-surface p-6">
            <h2 className="text-xl font-bold">List a business or professional service</h2>
            <p className="mt-2 text-ink-2">Lawyers, agents, doctors, caterers, tutors, contractors and more. Customers send you requests directly.</p>
            <ButtonLink href="/provider/onboarding" className="mt-5">Create business profile</ButtonLink>
          </div>
          <div className="rounded-3xl border border-line bg-surface p-6">
            <h2 className="text-xl font-bold">Post an event, job or property</h2>
            <p className="mt-2 text-ink-2">Organizers, employers and landlords can post without a business profile.</p>
            <ButtonLink href="/provider/listings/new" variant="secondary" className="mt-5">Create a listing</ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      <PageHeader title={provider?.businessName ?? "Your listings"} description={provider ? <span className="inline-flex items-center gap-2"><VerificationBadge status={provider.verification} />{provider.verification === "UNVERIFIED" || provider.verification === "REJECTED" ? "Not verified" : null}</span> : "Events, jobs and properties you've posted."}>
        <ButtonLink href="/provider/inquiries" variant="secondary">Requests{stats.newInquiries ? ` (${stats.newInquiries} new)` : ""}</ButtonLink>
        {provider ? <ButtonLink href="/provider/appointments" variant="secondary">Bookings</ButtonLink> : null}
        {provider ? <ButtonLink href="/provider/whatsapp" variant="secondary">WhatsApp button</ButtonLink> : null}
        {provider ? <ButtonLink href="/provider/rentals" variant="secondary">Rental shop</ButtonLink> : null}
        {provider ? <ButtonLink href="/provider/services" variant="secondary">Wedding services</ButtonLink> : null}
        <ButtonLink href="/provider/listings/new"><Plus className="size-4" aria-hidden />New listing</ButtonLink>
      </PageHeader>

      {welcome ? <Alert className="mt-6" tone="success" title="Your business profile is in review">An administrator will verify it shortly. Meanwhile you can create listings; they go live after review.</Alert> : null}
      {provider?.verification === "REJECTED" ? <Alert className="mt-6" tone="danger" title="Verification was not approved">Update your details or submit a valid license below, and we&rsquo;ll review it again.</Alert> : null}

      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Live listings" value={stats.activeListings} />
        <Stat label="Waiting for review" value={stats.pendingListings} />
        <Stat label="New requests" value={stats.newInquiries} />
        <Stat label="All requests" value={stats.totalInquiries} />
      </div>

      {stats.daily ? (
        <section aria-labelledby="activity-h" className="mt-6 rounded-3xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="activity-h" className="text-lg font-bold">Last 30 days</h2>
              <p className="text-sm text-ink-2">How many people saw your listings, and how many called, emailed, visited your website or shared them.</p>
            </div>
            <dl className="flex gap-6 text-sm">
              <div><dt className="text-ink-2">Page views</dt><dd className="text-2xl font-bold" data-testid="views30">{stats.views30 ?? 0}</dd></div>
              <div><dt className="text-ink-2">Contact taps</dt><dd className="text-2xl font-bold">{stats.contacts30 ?? 0}</dd></div>
              <div><dt className="text-ink-2">Shares</dt><dd className="text-2xl font-bold">{stats.shares30 ?? 0}</dd></div>
            </dl>
          </div>
          <ActivityBars daily={stats.daily} />
        </section>
      ) : null}

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="listings-h" className="min-w-0">
          <h2 id="listings-h" className="text-xl font-bold">Listings</h2>
          {listings.length ? (
            <div className="mt-3 overflow-x-auto rounded-2xl border border-line bg-surface">
              <table className="w-full min-w-[34rem] text-left text-sm">
                <thead className="border-b border-line text-ink-2">
                  <tr><th className="px-4 py-3 font-semibold">Listing</th><th className="px-4 py-3 font-semibold">Status</th><th className="px-4 py-3 font-semibold">Views (30d)</th><th className="px-4 py-3 font-semibold">Requests</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {listings.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{l.title}</p>
                        <p className="text-ink-2">{l.subcategory?.name ?? l.category.name}{l.isDemo ? ", demo" : ""}</p>
                      </td>
                      <td className="px-4 py-3"><Badge tone={statusTone[l.status]}>{enumText(l.status)}</Badge></td>
                      <td className="px-4 py-3">{l.views30 ?? 0}{l.contacts30 ? <span className="block text-xs text-ink-2">{l.contacts30} contact {l.contacts30 === 1 ? "tap" : "taps"}</span> : null}</td>
                      <td className="px-4 py-3">{l.inquiryCount}</td>
                      <td className="px-4 py-3 text-right"><Link href={`/provider/listings/${l.id}`} className="font-semibold underline">Manage</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-3"><EmptyState title="No listings yet" action={<ButtonLink href="/provider/listings/new">Create your first listing</ButtonLink>} /></div>
          )}
        </section>

        {provider ? (
          <aside className="space-y-6">
            {claims.length ? (
              <section className="rounded-3xl border border-line bg-surface p-5" aria-labelledby="claims-h">
                <h2 id="claims-h" className="font-bold">Listing claims</h2>
                <ul className="mt-3 space-y-3 text-sm">
                  {claims.map((c) => (
                    <li key={c.id}>
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/listings/${c.listing.slug}`} className="font-semibold hover:underline">{c.listing.title}</Link>
                        <Badge tone={claimTone[c.status]}>{c.status === "PENDING" ? "In review" : enumText(c.status)}</Badge>
                      </div>
                      <p className="text-ink-2">Sent {relativeTime(c.createdAt)}{c.reviewNote ? `. ${c.reviewNote}` : ""}</p>
                      {c.status === "PENDING" ? (
                        <form action={withdrawClaim} className="mt-1">
                          <input type="hidden" name="claimId" value={c.id} />
                          <button type="submit" className="text-ink-2 underline hover:text-ink">Withdraw</button>
                        </form>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <section className="rounded-3xl border border-line bg-surface p-5">
              <h2 className="font-bold">Licenses and credentials</h2>
              {regulated ? <p className="mt-1 text-sm text-ink-2">Your categories require a state license to be verified.</p> : null}
              {provider.credentials.length ? (
                <ul className="mt-3 space-y-2 text-sm">
                  {provider.credentials.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-2">
                      <span>{enumText(c.type)}, {c.jurisdiction} {c.licenseNumber}{c.expiresAt ? ` (exp. ${formatDate(c.expiresAt)})` : ""}</span>
                      <Badge tone={c.reviewStatus === "VERIFIED" ? "leaf" : c.reviewStatus === "REJECTED" ? "kumkum" : "marigold"}>{enumText(c.reviewStatus)}</Badge>
                    </li>
                  ))}
                </ul>
              ) : null}
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-semibold underline">Add a credential</summary>
                <div className="mt-3"><CredentialForm /></div>
              </details>
            </section>
            <section className="rounded-3xl border border-line p-5 text-sm">
              <h2 className="font-bold">Public profile</h2>
              <p className="mt-1 text-ink-2">{provider.categories.map((c) => c.name).join(", ")} in {provider.location?.city}, {provider.location?.state}.</p>
              <Link href={`/providers/${provider.id}`} className="mt-2 inline-block font-semibold underline">View as customers see it</Link>
            </section>
          </aside>
        ) : (
          <aside className="rounded-3xl border border-line bg-surface p-5 text-sm">
            <h2 className="font-bold">Offer a professional service?</h2>
            <p className="mt-1 text-ink-2">Create a business profile to list services and get verified.</p>
            <ButtonLink href="/provider/onboarding" variant="secondary" size="sm" className="mt-3">Create business profile</ButtonLink>
          </aside>
        )}
      </div>
    </div>
  );
}

/** Simple bar chart of daily page views (contact taps as the darker part of each bar). */
function ActivityBars({ daily }: { daily: { day: string; views: number; contacts: number }[] }) {
  const max = Math.max(1, ...daily.map((d) => d.views));
  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return (
    <figure className="mt-5">
      <div className="flex h-28 items-end gap-[3px]" role="img" aria-label={`Daily page views from ${fmt(daily[0]!.day)} to ${fmt(daily[daily.length - 1]!.day)}, peaking at ${max}`}>
        {daily.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 flex-col justify-end" title={`${fmt(d.day)}: ${d.views} views, ${d.contacts} contact taps`}>
            <div className="flex w-full flex-col justify-end rounded-t-[3px] bg-peacock-soft" style={{ height: `${(d.views / max) * 100}%`, minHeight: d.views ? 3 : 1 }}>
              <div className="w-full rounded-t-[3px] bg-peacock-2" style={{ height: d.views ? `${(Math.min(d.contacts, d.views) / d.views) * 100}%` : 0 }} />
            </div>
          </div>
        ))}
      </div>
      <figcaption className="mt-2 flex justify-between text-xs text-ink-2">
        <span>{fmt(daily[0]!.day)}</span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1"><span className="inline-block size-2.5 rounded-sm bg-peacock-soft" />Views</span>
          <span className="flex items-center gap-1"><span className="inline-block size-2.5 rounded-sm bg-peacock-2" />Contact taps</span>
        </span>
        <span>{fmt(daily[daily.length - 1]!.day)}</span>
      </figcaption>
    </figure>
  );
}
