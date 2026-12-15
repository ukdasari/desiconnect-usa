import type { Metadata } from "next";
import Link from "next/link";
import { InquiryMessageForm, InquiryThread } from "@/components/inquiry-thread";
import { latestQuote } from "@/lib/quotes";
import { redirect } from "next/navigation";
import { formatPrice, type ApplicationDto, type InquiryDto, type PriceUnit, type RegistrationDto } from "@desiconnect/contracts";
import { cancelRegistration, closeInquiry, withdrawApplication } from "@/app/actions/engagement";
import { AccountNav } from "@/components/account-nav";
import { DateBlock } from "@/components/listing";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { enumText, formatEventWhen, relativeTime } from "@/lib/format";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "My requests" };

const statusTone = (s: string) =>
  (({ NEW: "marigold", VIEWED: "peacock", RESPONDED: "leaf", SUBMITTED: "marigold", REVIEWING: "peacock", INTERVIEW: "leaf", OFFERED: "leaf", REGISTERED: "leaf", WAITLISTED: "marigold", REJECTED: "kumkum" }) as const)[s as "NEW"] ?? "neutral";

export default async function RequestsPage() {
  const me = await getMe();
  if (!me) redirect("/login?next=/account/requests");
  const [inquiries, applications, registrations] = await Promise.all([
    api<InquiryDto[]>("/me/inquiries").then((r) => r.data),
    api<ApplicationDto[]>("/me/applications").then((r) => r.data),
    api<RegistrationDto[]>("/me/registrations").then((r) => r.data),
  ]);
  const upcoming = registrations.filter((r) => r.status !== "CANCELLED");

  // Each business's latest price, cheapest first (prices quoted per hour etc. are listed as they were sent).
  const quotes = inquiries
    .map((inquiry) => ({ inquiry, quote: latestQuote(inquiry) }))
    .filter((q): q is { inquiry: InquiryDto; quote: NonNullable<ReturnType<typeof latestQuote>> } => !!q.quote)
    .sort((a, b) => a.quote.amountCents! - b.quote.amountCents!);

  return (
    <div className="container-page py-10">
      <PageHeader title="My requests" description="Everything you've sent: service requests, job applications and event RSVPs." />
      <AccountNav current="/account/requests" />

      <section className="mt-8" aria-labelledby="inq-h">
        <h2 id="inq-h" className="text-xl font-bold">Service requests <span className="text-base font-normal text-ink-2">({inquiries.length})</span></h2>
        <p className="mt-1 text-sm text-ink-2">Your email and phone stay private. Businesses reply and send prices here, and we email you when they do.</p>
        {quotes.length ? (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-surface">
            <table className="w-full text-left text-sm">
              <caption className="px-5 pt-4 text-left font-semibold">Prices you've received ({quotes.length}), lowest first</caption>
              <thead className="text-ink-2">
                <tr><th scope="col" className="px-5 py-2 font-medium">Business</th><th scope="col" className="px-5 py-2 font-medium">Price</th><th scope="col" className="px-5 py-2 font-medium">Received</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {quotes.map(({ inquiry, quote }) => (
                  <tr key={inquiry.id}>
                    <td className="px-5 py-2.5"><a href={`#req-${inquiry.id}`} className="font-semibold hover:underline">{inquiry.listing.title}</a></td>
                    <td className="px-5 py-2.5 font-display text-base font-bold text-peacock-2">{formatPrice(quote.amountCents!, quote.priceUnit as PriceUnit)}</td>
                    <td className="px-5 py-2.5 text-ink-2">{relativeTime(quote.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {inquiries.length ? (
          <ul className="mt-3 space-y-3">
            {inquiries.map((i) => (
              <li key={i.id} id={`req-${i.id}`} className="scroll-mt-24 rounded-2xl border border-line bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={`/listings/${i.listing.slug}`} className="font-semibold hover:underline">{i.listing.title}</Link>
                  <Badge tone={statusTone(i.status)}>{i.status === "VIEWED" ? "Seen by provider" : enumText(i.status)}</Badge>
                </div>
                <p className="mt-1 text-sm text-ink-2">Sent {relativeTime(i.createdAt)}</p>
                <p className="mt-2 text-sm">{i.message}</p>
                <InquiryThread inquiry={i} viewer="customer" />
                {i.status !== "CLOSED" && i.status !== "SPAM" ? (
                  <InquiryMessageForm inquiryId={i.id} placeholder={i.providerResponse || i.messages.length ? "Reply to the business…" : "Add details or ask a follow-up…"} />
                ) : null}
                {i.status !== "CLOSED" ? (
                  <form action={closeInquiry} className="mt-3">
                    <input type="hidden" name="inquiryId" value={i.id} />
                    <button className="text-sm font-semibold text-ink-2 underline hover:text-ink">Close request</button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3"><EmptyState title="No requests yet">When you contact a provider, owner or organizer, you can follow it here.</EmptyState></div>
        )}
      </section>

      <section className="mt-12" aria-labelledby="app-h">
        <h2 id="app-h" className="text-xl font-bold">Job applications <span className="text-base font-normal text-ink-2">({applications.length})</span></h2>
        {applications.length ? (
          <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface">
            {applications.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div>
                  <Link href={`/listings/${a.job.slug}`} className="font-semibold hover:underline">{a.job.title}</Link>
                  <p className="text-sm text-ink-2">{a.job.company}, applied {relativeTime(a.createdAt)}{a.hasResume ? ", resume attached" : ""}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={statusTone(a.status)}>{enumText(a.status)}</Badge>
                  {["SUBMITTED", "REVIEWING"].includes(a.status) ? (
                    <form action={withdrawApplication}>
                      <input type="hidden" name="applicationId" value={a.id} />
                      <button className="text-sm font-semibold text-ink-2 underline hover:text-ink">Withdraw</button>
                    </form>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3"><EmptyState title="No applications yet" action={<Link href="/jobs" className="font-semibold underline">Browse jobs</Link>} /></div>
        )}
      </section>

      <section className="mt-12" aria-labelledby="rsvp-h">
        <h2 id="rsvp-h" className="text-xl font-bold">Event RSVPs <span className="text-base font-normal text-ink-2">({upcoming.length})</span></h2>
        {upcoming.length ? (
          <ul className="mt-3 space-y-3">
            {upcoming.map((r) => (
              <li key={r.id} className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4">
                <DateBlock iso={r.event.startAt} />
                <div className="min-w-0 flex-1">
                  <Link href={`/listings/${r.event.slug}`} className="font-semibold hover:underline">{r.event.title}</Link>
                  <p className="text-sm text-ink-2">{formatEventWhen(r.event.startAt, null)}, {r.event.venue}. {r.guests} {r.guests === 1 ? "person" : "people"}.</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Badge tone={statusTone(r.status)}>{enumText(r.status)}</Badge>
                  <form action={cancelRegistration}>
                    <input type="hidden" name="listingId" value={r.event.listingId} />
                    <button className="text-sm font-semibold text-ink-2 underline hover:text-ink">Cancel</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3"><EmptyState title="No RSVPs" action={<Link href="/events" className="font-semibold underline">Find events</Link>} /></div>
        )}
      </section>
    </div>
  );
}
