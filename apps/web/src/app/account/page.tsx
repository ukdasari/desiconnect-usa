import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Check, Circle, Clock, MessageSquareText, Search, Sparkles } from "lucide-react";
import type { AppointmentDto, DashboardDto } from "@desiconnect/contracts";
import { setAppointmentStatus } from "@/app/actions/booking";
import { markNotificationsRead } from "@/app/actions/profile";
import { AccountNav } from "@/components/account-nav";
import { Alert, Badge, ButtonLink, Stat } from "@/components/ui";
import { api } from "@/lib/api";
import { enumText, formatDate, relativeTime } from "@/lib/format";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Your dashboard" };

interface Notification { id: string; title: string; body: string; read: boolean; createdAt: string }

const STATUS_TONE: Record<string, "leaf" | "marigold" | "kumkum" | "peacock" | "neutral"> = {
  NEW: "marigold", VIEWED: "peacock", RESPONDED: "leaf", CLOSED: "neutral",
  SUBMITTED: "marigold", REVIEWING: "peacock", SHORTLISTED: "leaf", INTERVIEW: "leaf", OFFERED: "leaf", HIRED: "leaf", REJECTED: "kumkum", WITHDRAWN: "neutral",
};

const QUICK = [
  { href: "/search", label: "Find a service" },
  { href: "/events", label: "Browse events" },
  { href: "/jobs", label: "Find a job" },
  { href: "/kids", label: "Kids & family" },
  { href: "/ai", label: "Ask Desi AI" },
];

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const me = await getMe();
  if (!me) redirect("/login?next=/account");
  const { welcome } = await searchParams;
  const [dash, notifications, appointments] = await Promise.all([
    api<DashboardDto>("/me/dashboard").then((r) => r.data),
    api<Notification[]>("/me/notifications").then((r) => r.data).catch(() => [] as Notification[]),
    api<AppointmentDto[]>("/me/appointments").then((r) => r.data).catch(() => [] as AppointmentDto[]),
  ]);
  const bookings = appointments.filter((a) => (a.status === "REQUESTED" || a.status === "CONFIRMED") && new Date(a.startsAt).getTime() > Date.now() - 3_600_000).reverse();
  const unread = notifications.filter((n) => !n.read).length;
  const first = me.name?.split(" ")[0];
  const checklist = [
    { done: !!me.name, label: "Add your name", href: "/account/profile#profile" },
    { done: dash.setup.phone, label: "Add a mobile number", href: "/account/profile#profile" },
    { done: dash.setup.sms, label: "Turn on text confirmations", href: "/account/profile#profile" },
    { done: dash.setup.location, label: "Set your city or ZIP", href: "/account/profile#profile" },
    { done: dash.setup.alert, label: "Follow events or new listings near you", href: "/account/alerts" },
    ...(dash.setup.password ? [] : [{ done: false, label: "Add a password (optional)", href: "/account/profile#password" }]),
  ];
  const todo = checklist.filter((c) => !c.done).length;

  return (
    <div className="container-page py-10">
      <div className="flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-bold md:text-4xl">{first ? `Namaste, ${first}` : "Your dashboard"}</h1>
          <p className="mt-2 text-ink-2">Your requests, events, applications and updates in one place.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {me.roles.filter((r) => r !== "CONSUMER").map((r) => <Badge key={r} tone="peacock">{enumText(r)}</Badge>)}
          {me.providerId ? <ButtonLink href="/provider" variant="secondary" size="sm">Business dashboard</ButtonLink> : null}
        </div>
      </div>
      <AccountNav current="/account" />

      {welcome ? (
        <Alert tone="success" title="Welcome to 1StopDesi! Your account is ready." className="mt-6">
          Add your name and mobile number under <Link href="/account/profile">Profile &amp; security</Link> so providers can reach you, and turn on text confirmations if you&rsquo;d like them.
        </Alert>
      ) : null}
      {me.suspended ? <Alert tone="danger" className="mt-6">Your account is suspended, so you can browse but not post or send requests.</Alert> : null}

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <section aria-label="Member card" className="flex flex-col gap-5 rounded-3xl bg-peacock p-6 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-white/70">Member</p>
              <p className="mt-1 text-xl font-bold">{me.name ?? me.email}</p>
              <p className="text-sm text-white/80">{me.email}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs uppercase tracking-wider text-white/70">Member no.</p>
              <p className="mt-1 font-mono text-lg font-bold" data-testid="member-number">{dash.memberNumber}</p>
              <p className="text-sm text-white/80">Since {formatDate(dash.memberSince, { month: "long", year: "numeric" })}</p>
            </div>
          </section>

          <nav aria-label="Quick actions" className="flex flex-wrap gap-2">
            {QUICK.map((q) => (
              <Link key={q.href} href={q.href} className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold hover:border-peacock-2">{q.label}</Link>
            ))}
          </nav>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label="Open requests" value={<Link href="/account/requests" className="hover:underline">{dash.counts.openRequests}</Link>} />
            <Stat label="Upcoming events" value={dash.counts.upcomingEvents} />
            <Stat label="Job applications" value={dash.counts.applications} />
            <Stat label="Saved" value={<Link href="/account/saved" className="hover:underline">{dash.counts.saved}</Link>} />
          </div>

          {bookings.length ? (
            <section aria-labelledby="bookings-h" className="rounded-3xl border border-line bg-surface p-6">
              <h2 id="bookings-h" className="flex items-center gap-2 text-xl font-bold"><Clock className="size-5 text-marigold-strong" aria-hidden /> Your bookings</h2>
              <ul className="mt-3 divide-y divide-line">
                {bookings.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-semibold">{a.listing ? <Link href={`/listings/${a.listing.slug}`} className="hover:underline">{a.provider.businessName}</Link> : a.provider.businessName}</p>
                      <p className="text-sm text-ink-2">{formatDate(a.startsAt, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: a.timeZone, timeZoneName: "short" })}{a.listing ? ` · ${a.listing.title}` : ""}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={a.status === "CONFIRMED" ? "leaf" : "marigold"}>{a.status === "CONFIRMED" ? "Confirmed" : "Waiting to confirm"}</Badge>
                      <form action={setAppointmentStatus}>
                        <input type="hidden" name="id" value={a.id} />
                        <input type="hidden" name="status" value="CANCELLED" />
                        <button className="text-sm font-semibold text-ink-2 underline hover:text-ink">Cancel</button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section aria-labelledby="upcoming-h" className="rounded-3xl border border-line bg-surface p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 id="upcoming-h" className="flex items-center gap-2 text-xl font-bold"><CalendarDays className="size-5 text-marigold-strong" aria-hidden /> Upcoming events</h2>
              <Link href="/events" className="text-sm font-semibold underline">Find events</Link>
            </div>
            {dash.upcoming.length ? (
              <ul className="mt-3 divide-y divide-line">
                {dash.upcoming.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-4 py-3">
                    <div>
                      <Link href={`/listings/${e.slug}`} className="font-semibold hover:underline">{e.title}</Link>
                      <p className="text-sm text-ink-2">{formatDate(e.startsAt, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}{e.venue ? ` · ${e.venue}` : ""}</p>
                    </div>
                    <Badge tone="leaf">{e.guests === 1 ? "1 guest" : `${e.guests} guests`}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-ink-2">No upcoming RSVPs. When you RSVP to an event it shows up here with the date and venue.</p>
            )}
          </section>

          <section aria-labelledby="requests-h" className="rounded-3xl border border-line bg-surface p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 id="requests-h" className="flex items-center gap-2 text-xl font-bold"><MessageSquareText className="size-5 text-marigold-strong" aria-hidden /> Latest requests</h2>
              <Link href="/account/requests" className="text-sm font-semibold underline">All requests</Link>
            </div>
            {dash.requests.length ? (
              <ul className="mt-3 divide-y divide-line">
                {dash.requests.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-4 py-3">
                    <div>
                      <Link href={`/listings/${r.listingSlug}`} className="font-semibold hover:underline">{r.listingTitle}</Link>
                      <p className="text-sm text-ink-2">Updated {relativeTime(r.updatedAt)}</p>
                    </div>
                    <Badge tone={STATUS_TONE[r.status] ?? "neutral"}>{r.status === "RESPONDED" ? "Replied" : enumText(r.status)}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-ink-2">You haven&rsquo;t contacted anyone yet. <Link href="/search" className="font-semibold text-ink underline">Find a provider</Link> and send a request; their reply lands here.</p>
            )}
          </section>

          {dash.applications.length ? (
            <section aria-labelledby="apps-h" className="rounded-3xl border border-line bg-surface p-6">
              <h2 id="apps-h" className="text-xl font-bold">Job applications</h2>
              <ul className="mt-3 divide-y divide-line">
                {dash.applications.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-4 py-3">
                    <div>
                      <Link href={`/listings/${a.jobSlug}`} className="font-semibold hover:underline">{a.jobTitle}</Link>
                      <p className="text-sm text-ink-2">Updated {relativeTime(a.updatedAt)}</p>
                    </div>
                    <Badge tone={STATUS_TONE[a.status] ?? "neutral"}>{enumText(a.status)}</Badge>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <div className="space-y-6">
          {todo ? (
            <section aria-labelledby="setup-h" className="rounded-3xl border border-line bg-surface p-6">
              <h2 id="setup-h" className="flex items-center gap-2 text-lg font-bold"><Sparkles className="size-5 text-marigold-strong" aria-hidden /> Finish setting up</h2>
              <p className="mt-1 text-sm text-ink-2">{checklist.length - todo} of {checklist.length} done</p>
              <ul className="mt-3 space-y-2">
                {checklist.map((c) => (
                  <li key={c.label} className="flex items-center gap-2 text-sm">
                    {c.done ? <Check className="size-4 text-leaf" aria-label="Done" /> : <Circle className="size-4 text-ink-2" aria-label="To do" />}
                    {c.done ? <span className="text-ink-2 line-through">{c.label}</span> : <Link href={c.href} className="font-semibold underline">{c.label}</Link>}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section aria-labelledby="notif-h" className="rounded-3xl border border-line bg-surface p-6">
            <div className="flex items-center justify-between">
              <h2 id="notif-h" className="text-lg font-bold">Updates {unread ? <span className="text-base font-semibold text-marigold-strong">({unread} new)</span> : null}</h2>
              {unread ? (
                <form action={markNotificationsRead}><button className="text-sm font-semibold underline">Mark all read</button></form>
              ) : null}
            </div>
            {notifications.length ? (
              <ul className="mt-3 divide-y divide-line">
                {notifications.slice(0, 8).map((n) => (
                  <li key={n.id} className="py-3">
                    <p className={n.read ? "font-medium" : "font-bold"}>{n.title}</p>
                    <p className="text-sm text-ink-2">{n.body}</p>
                    <p className="mt-0.5 text-xs text-ink-2">{relativeTime(n.createdAt)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-ink-2">Replies from providers, RSVP confirmations and application updates show up here, and by email{me.smsOptIn ? " and text" : ""}.</p>
            )}
          </section>

          <section aria-labelledby="help-h" className="rounded-3xl border border-line bg-surface p-6">
            <h2 id="help-h" className="flex items-center gap-2 text-lg font-bold"><Search className="size-5 text-marigold-strong" aria-hidden /> Need help?</h2>
            <p className="mt-1 text-sm text-ink-2">Questions, a listing to fix, or a problem to report: write to the 1StopDesi team.</p>
            <ButtonLink href="/contact" variant="secondary" size="sm" className="mt-3">Contact us</ButtonLink>
          </section>
        </div>
      </div>
    </div>
  );
}
