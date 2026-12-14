import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import {
  ArrowRight,
  Bell,
  BookmarkCheck,
  Briefcase,
  CalendarDays,
  Check,
  Circle,
  Clock,
  Home,
  LifeBuoy,
  MapPin,
  MessageSquareText,
  Search,
  Sparkles,
  Store,
} from "lucide-react";
import {
  CATEGORIES,
  type AppointmentDto,
  type DashboardDto,
  type ListingSummaryDto,
} from "@desiconnect/contracts";
import { setAppointmentStatus } from "@/app/actions/booking";
import { markNotificationsRead } from "@/app/actions/profile";
import { AccountNav } from "@/components/account-nav";
import { CategoryIcon } from "@/components/category-icon";
import { KolamPattern } from "@/components/kolam";
import { ListingMini } from "@/components/listing";
import { Alert, Badge, ButtonLink } from "@/components/ui";
import { api } from "@/lib/api";
import { enumText, formatDate, relativeTime } from "@/lib/format";
import { getMarket } from "@/lib/market";
import { marketHref } from "@/lib/market-path";
import { getLocation, getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Your dashboard" };

interface Notification {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

const STATUS_TONE: Record<
  string,
  "leaf" | "marigold" | "kumkum" | "peacock" | "neutral"
> = {
  NEW: "marigold",
  VIEWED: "peacock",
  RESPONDED: "leaf",
  CLOSED: "neutral",
  SUBMITTED: "marigold",
  REVIEWING: "peacock",
  SHORTLISTED: "leaf",
  INTERVIEW: "leaf",
  OFFERED: "leaf",
  HIRED: "leaf",
  REJECTED: "kumkum",
  WITHDRAWN: "neutral",
};

/** Categories with their own section page. */
const SECTION_PAGES: Record<string, string> = {
  lawyers: "/attorneys",
  healthcare: "/medical",
  realtors: "/realtors",
  "event-services": "/event-management",
  kids: "/kids",
  "home-services": "/home-services",
  auto: "/auto",
};
const SHORTCUTS = [
  "food",
  "events",
  "immigration",
  "realtors",
  "healthcare",
  "kids",
  "jobs",
  "finance-taxes",
];

/** "Good morning" etc. in the person's city's time zone. */
function greeting(timeZone: string) {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone,
    }).format(new Date()),
  );
  return hour < 5
    ? "Good evening"
    : hour < 12
      ? "Good morning"
      : hour < 17
        ? "Good afternoon"
        : "Good evening";
}

async function list(
  path: string,
  query: Record<string, string | number | undefined>,
) {
  try {
    return (
      await api<ListingSummaryDto[]>(path, {
        query,
        auth: false,
        revalidate: 60,
      })
    ).data;
  } catch {
    return [] as ListingSummaryDto[];
  }
}

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const me = await getMe();
  if (!me) redirect("/login?next=/account");
  const { welcome } = await searchParams;
  const [loc, market] = await Promise.all([getLocation(), getMarket()]);
  const mh = (href: string) => marketHref(market, href);
  const near = {
    city: loc.city ?? market.center.city,
    state: loc.state ?? market.state,
    zip: loc.zip,
    radiusMiles: 40,
  };
  const [
    dash,
    notifications,
    appointments,
    saved,
    localEvents,
    localJobs,
    localHomes,
  ] = await Promise.all([
    api<DashboardDto>("/me/dashboard").then((r) => r.data),
    api<Notification[]>("/me/notifications")
      .then((r) => r.data)
      .catch(() => [] as Notification[]),
    api<AppointmentDto[]>("/me/appointments")
      .then((r) => r.data)
      .catch(() => [] as AppointmentDto[]),
    api<ListingSummaryDto[]>("/me/favorites")
      .then((r) => r.data)
      .catch(() => [] as ListingSummaryDto[]),
    list("/events", { ...near, pageSize: 4 }),
    list("/jobs", { ...near, pageSize: 3, sort: "newest" }),
    list("/properties", { ...near, pageSize: 3, sort: "newest" }),
  ]);
  const bookings = appointments
    .filter(
      (a) =>
        (a.status === "REQUESTED" || a.status === "CONFIRMED") &&
        new Date(a.startsAt).getTime() > Date.now() - 3_600_000,
    )
    .reverse();
  const unread = notifications.filter((n) => !n.read).length;
  const first = me.name?.split(" ")[0];
  const checklist = [
    {
      done: !!me.name,
      label: "Add your name",
      href: "/account/profile#profile",
    },
    {
      done: dash.setup.phone,
      label: "Add a mobile number",
      href: "/account/profile#profile",
    },
    {
      done: dash.setup.sms,
      label: "Turn on text confirmations",
      href: "/account/profile#profile",
    },
    {
      done: dash.setup.location,
      label: "Set your city or ZIP",
      href: "/account/profile#profile",
    },
    {
      done: dash.setup.alert,
      label: "Follow events or new listings near you",
      href: "/account/alerts",
    },
    ...(dash.setup.password
      ? []
      : [
          {
            done: false,
            label: "Add a password (optional)",
            href: "/account/profile#password",
          },
        ]),
  ];
  const done = checklist.filter((c) => c.done).length;
  const pct = Math.round((done / checklist.length) * 100);
  const shortcuts = SHORTCUTS.map((s) =>
    CATEGORIES.find((c) => c.slug === s),
  ).filter((c): c is (typeof CATEGORIES)[number] => !!c);
  const place =
    loc.city && loc.state ? `${loc.city}, ${loc.state}` : market.name;

  return (
    <>
      {/* Hero: greeting, the person's city, and search or Desi AI in one place. */}
      <section className="relative isolate overflow-hidden bg-peacock text-white">
        <KolamPattern className="absolute inset-0 -z-10 h-full w-full text-[#7fb7b4]" />
        <div
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_15%_30%,transparent_0%,var(--peacock)_70%)]"
          aria-hidden
        />
        <div className="container-page grid grid-cols-1 gap-8 py-8 md:py-10 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-center">
          <div className="animate-settle">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-semibold">
                <MapPin className="size-3.5" aria-hidden /> {place}
              </span>
              <Link
                href="/account/profile#profile"
                className="text-white/75 underline-offset-2 hover:text-white hover:underline"
              >
                Change
              </Link>
            </p>
            <h1 className="mt-3 text-3xl font-bold md:text-[2.6rem] md:leading-tight">Namaste{first ? `, ${first}` : ""}</h1>
            <p className="mt-2 max-w-xl text-white/80">
              {greeting(market.timeZone)}! {unread ? `You have ${unread} new ${unread === 1 ? "update" : "updates"}. ` : ""}Here&rsquo;s what&rsquo;s happening for you in {market.name}.
            </p>
            <form
              action={mh("/search")}
              className="mt-5 flex max-w-xl flex-col gap-2 sm:flex-row"
            >
              <label className="relative flex-1">
                <span className="sr-only">Search 1StopDesi</span>
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-2"
                  aria-hidden
                />
                <input
                  name="q"
                  placeholder="Tiffin, tax preparer, garba…"
                  className="h-12 w-full rounded-2xl border-0 bg-white pl-12 pr-4 text-ink placeholder:text-ink-2/70 focus-visible:outline-3 focus-visible:outline-marigold"
                />
              </label>
              <button className="h-12 rounded-2xl bg-marigold px-5 font-semibold text-ink hover:bg-marigold-strong hover:text-white">
                Search
              </button>
            </form>
            <Link
              href="/ai"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-white/90 hover:text-white hover:underline"
            >
              <Sparkles className="size-4 text-marigold" aria-hidden /> Or ask
              Desi AI in your own words
            </Link>
          </div>

          <div
            aria-label="Member card"
            className="rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm"
          >
            <div className="flex items-center gap-3">
              <span
                className="grid size-12 shrink-0 place-items-center rounded-full bg-marigold font-display text-xl font-bold text-ink"
                aria-hidden
              >
                {(me.name ?? me.email).charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate font-bold">
                  {me.name ?? "1StopDesi member"}
                </p>
                <p className="truncate text-sm text-white/75">{me.email}</p>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/15 pt-4 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-white/60">
                  Member no.
                </dt>
                <dd
                  className="mt-0.5 font-mono font-bold"
                  data-testid="member-number"
                >
                  {dash.memberNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-white/60">
                  Since
                </dt>
                <dd className="mt-0.5 font-semibold">
                  {formatDate(dash.memberSince, {
                    month: "short",
                    year: "numeric",
                  })}
                </dd>
              </div>
            </dl>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {me.roles
                .filter((r) => r !== "CONSUMER")
                .map((r) => (
                  <span
                    key={r}
                    className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold"
                  >
                    {enumText(r)}
                  </span>
                ))}
              {me.providerId ? (
                <Link
                  href="/provider"
                  className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-peacock hover:bg-haldi"
                >
                  <Store className="size-3.5" aria-hidden /> Business dashboard
                </Link>
              ) : (
                <Link
                  href="/provider/onboarding"
                  className="text-xs font-semibold text-white/80 underline-offset-2 hover:text-white hover:underline"
                >
                  List your business free
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="container-page pb-12">
        <AccountNav current="/account" />

        {welcome ? (
          <Alert
            tone="success"
            title="Welcome to 1StopDesi! Your account is ready."
            className="mt-6"
          >
            Finish the short checklist on this page so businesses can reach you
            and you hear about events near you first.
          </Alert>
        ) : null}
        {me.suspended ? (
          <Alert tone="danger" className="mt-6">
            Your account is suspended, so you can browse but not post or send
            requests.
          </Alert>
        ) : null}

        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatTile
            href="/account/requests"
            icon={<MessageSquareText className="size-5" aria-hidden />}
            tone="bg-haldi text-marigold-strong"
            label="Open requests"
            value={dash.counts.openRequests}
          />
          <StatTile
            href="#your-events"
            icon={<CalendarDays className="size-5" aria-hidden />}
            tone="bg-kumkum-soft text-kumkum"
            label="Upcoming events"
            value={dash.counts.upcomingEvents}
          />
          <StatTile
            href={dash.applications.length ? "#applications" : mh("/jobs")}
            icon={<Briefcase className="size-5" aria-hidden />}
            tone="bg-peacock-soft text-peacock-2 dark:text-ink"
            label="Job applications"
            value={dash.counts.applications}
          />
          <StatTile
            href="/account/saved"
            icon={<BookmarkCheck className="size-5" aria-hidden />}
            tone="bg-leaf-soft text-leaf"
            label="Saved"
            value={dash.counts.saved}
          />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_1fr]">
          {/* The checklist comes first on phones and sits at the top of the side column on wide screens. */}
          {done < checklist.length ? (
            <div className="lg:col-start-2 lg:row-start-1">
              <Setup checklist={checklist} done={done} pct={pct} id="setup" />
            </div>
          ) : null}
          <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            {bookings.length ? (
              <Panel
                id="bookings"
                icon={<Clock className="size-5" aria-hidden />}
                title="Your bookings"
              >
                <ul className="divide-y divide-line">
                  {bookings.map((a) => (
                    <li
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="font-semibold">
                          {a.listing ? (
                            <Link
                              href={`/listings/${a.listing.slug}`}
                              className="hover:underline"
                            >
                              {a.provider.businessName}
                            </Link>
                          ) : (
                            a.provider.businessName
                          )}
                        </p>
                        <p className="text-sm text-ink-2">
                          {formatDate(a.startsAt, {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                            timeZone: a.timeZone,
                            timeZoneName: "short",
                          })}
                          {a.listing ? ` · ${a.listing.title}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge
                          tone={a.status === "CONFIRMED" ? "leaf" : "marigold"}
                        >
                          {a.status === "CONFIRMED"
                            ? "Confirmed"
                            : "Waiting to confirm"}
                        </Badge>
                        <form action={setAppointmentStatus}>
                          <input type="hidden" name="id" value={a.id} />
                          <input
                            type="hidden"
                            name="status"
                            value="CANCELLED"
                          />
                          <button className="text-sm font-semibold text-ink-2 underline hover:text-ink">
                            Cancel
                          </button>
                        </form>
                      </div>
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : null}

            <Panel
              id="your-events"
              icon={<CalendarDays className="size-5" aria-hidden />}
              title="Your upcoming events"
              action={{ href: mh("/events"), label: "Find events" }}
            >
              {dash.upcoming.length ? (
                <ul className="divide-y divide-line">
                  {dash.upcoming.map((e) => (
                    <li key={e.id} className="flex items-center gap-4 py-3">
                      <DateChip iso={e.startsAt} />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/listings/${e.slug}`}
                          className="font-semibold hover:underline"
                        >
                          {e.title}
                        </Link>
                        <p className="text-sm text-ink-2">
                          {formatDate(e.startsAt, {
                            weekday: "short",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                          {e.venue ? ` · ${e.venue}` : ""}
                        </p>
                      </div>
                      <Badge tone="leaf">
                        {e.guests === 1 ? "1 guest" : `${e.guests} guests`}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>
                  No RSVPs yet. When you RSVP to an event, it shows up here with
                  the date and venue.
                </Empty>
              )}
            </Panel>

            <Panel
              id="near-you"
              icon={<MapPin className="size-5" aria-hidden />}
              title={`Happening near ${loc.city ?? market.shortName}`}
              action={{ href: mh("/events"), label: "All events" }}
            >
              {localEvents.length ? (
                <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                  {localEvents.map((l) => (
                    <ListingMini key={l.id} listing={l} />
                  ))}
                </div>
              ) : (
                <Empty>
                  No upcoming events nearby yet.{" "}
                  <Link
                    href="/account/alerts"
                    className="font-semibold text-ink underline"
                  >
                    Set an alert
                  </Link>{" "}
                  and we&rsquo;ll tell you when one is posted.
                </Empty>
              )}
            </Panel>

            <Panel
              id="requests"
              icon={<MessageSquareText className="size-5" aria-hidden />}
              title="Latest requests"
              action={{ href: "/account/requests", label: "All requests" }}
            >
              {dash.requests.length ? (
                <ul className="divide-y divide-line">
                  {dash.requests.map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between gap-4 py-3"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/listings/${r.listingSlug}`}
                          className="font-semibold hover:underline"
                        >
                          {r.listingTitle}
                        </Link>
                        <p className="text-sm text-ink-2">
                          Updated {relativeTime(r.updatedAt)}
                        </p>
                      </div>
                      <Badge tone={STATUS_TONE[r.status] ?? "neutral"}>
                        {r.status === "RESPONDED"
                          ? "Replied"
                          : enumText(r.status)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>
                  You haven&rsquo;t contacted anyone yet.{" "}
                  <Link
                    href={mh("/search")}
                    className="font-semibold text-ink underline"
                  >
                    Find a business
                  </Link>{" "}
                  and send a request; their reply lands here.
                </Empty>
              )}
            </Panel>

            <Panel
              id="saved"
              icon={<BookmarkCheck className="size-5" aria-hidden />}
              title="Saved for later"
              action={
                saved.length
                  ? { href: "/account/saved", label: "All saved" }
                  : undefined
              }
            >
              {saved.length ? (
                <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                  {saved.slice(0, 4).map((l) => (
                    <ListingMini key={l.id} listing={l} />
                  ))}
                </div>
              ) : (
                <Empty>Tap the heart on any listing to keep it here.</Empty>
              )}
            </Panel>

            {dash.applications.length ? (
              <Panel
                id="applications"
                icon={<Briefcase className="size-5" aria-hidden />}
                title="Job applications"
              >
                <ul className="divide-y divide-line">
                  {dash.applications.map((a) => (
                    <li
                      key={a.id}
                      className="flex items-center justify-between gap-4 py-3"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/listings/${a.jobSlug}`}
                          className="font-semibold hover:underline"
                        >
                          {a.jobTitle}
                        </Link>
                        <p className="text-sm text-ink-2">
                          Updated {relativeTime(a.updatedAt)}
                        </p>
                      </div>
                      <Badge tone={STATUS_TONE[a.status] ?? "neutral"}>
                        {enumText(a.status)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : null}

            {localJobs.length || localHomes.length ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <Panel
                  id="new-jobs"
                  icon={<Briefcase className="size-5" aria-hidden />}
                  title="New jobs"
                  action={{ href: mh("/jobs"), label: "More" }}
                >
                  {localJobs.length ? (
                    localJobs.map((l) => <ListingMini key={l.id} listing={l} />)
                  ) : (
                    <Empty>No new jobs nearby this week.</Empty>
                  )}
                </Panel>
                <Panel
                  id="new-homes"
                  icon={<Home className="size-5" aria-hidden />}
                  title="New homes"
                  action={{ href: mh("/real-estate"), label: "More" }}
                >
                  {localHomes.length ? (
                    localHomes.map((l) => (
                      <ListingMini key={l.id} listing={l} />
                    ))
                  ) : (
                    <Empty>No new rentals or homes nearby this week.</Empty>
                  )}
                </Panel>
              </div>
            ) : null}
          </div>

          <div className={`space-y-6 lg:col-start-2 ${done < checklist.length ? "lg:row-start-2" : "lg:row-start-1 lg:row-span-2"}`}>

            <section
              aria-labelledby="notif-h"
              className="rounded-3xl border border-line bg-surface p-6"
            >
              <div className="flex items-center justify-between">
                <h2
                  id="notif-h"
                  className="flex items-center gap-2 text-lg font-bold"
                >
                  <Bell className="size-5 text-marigold-strong" aria-hidden />{" "}
                  Updates
                  {unread ? (
                    <span className="rounded-full bg-marigold px-2 py-0.5 text-xs font-bold text-ink">
                      {unread} new
                    </span>
                  ) : null}
                </h2>
                {unread ? (
                  <form action={markNotificationsRead}>
                    <button className="text-sm font-semibold underline">
                      Mark all read
                    </button>
                  </form>
                ) : null}
              </div>
              {notifications.length ? (
                <ul className="mt-3 divide-y divide-line">
                  {notifications.slice(0, 6).map((n) => (
                    <li key={n.id} className="flex gap-2.5 py-3">
                      <span
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-marigold"}`}
                        aria-hidden
                      />
                      <div className="min-w-0">
                        <p className={n.read ? "font-medium" : "font-bold"}>
                          {n.title}
                        </p>
                        <p className="text-sm text-ink-2">{n.body}</p>
                        <p className="mt-0.5 text-xs text-ink-2">
                          {relativeTime(n.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-ink-2">
                  Replies from businesses, RSVP confirmations and application
                  updates show up here, and by email
                  {me.smsOptIn ? " and text" : ""}.
                </p>
              )}
            </section>

            <section
              aria-labelledby="explore-h"
              className="rounded-3xl border border-line bg-surface p-6"
            >
              <h2 id="explore-h" className="text-lg font-bold">
                Explore {market.shortName}
              </h2>
              <ul className="mt-4 grid grid-cols-4 gap-x-2 gap-y-4">
                {shortcuts.map((c) => (
                  <li key={c.slug}>
                    <Link
                      href={mh(SECTION_PAGES[c.slug] ?? `/c/${c.slug}`)}
                      className="group flex flex-col items-center gap-1.5 text-center"
                    >
                      <CategoryIcon
                        icon={c.icon}
                        slug={c.slug}
                        size="md"
                        className="transition-transform group-hover:-translate-y-0.5"
                      />
                      <span className="text-xs font-semibold leading-tight">
                        {c.name}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href={mh("/search")}
                className="mt-5 inline-flex items-center gap-1 text-sm font-semibold hover:underline"
              >
                Everything in {market.shortName}{" "}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </section>

            <section
              aria-labelledby="help-h"
              className="rounded-3xl border border-line bg-haldi/60 p-6"
            >
              <h2
                id="help-h"
                className="flex items-center gap-2 text-lg font-bold"
              >
                <LifeBuoy className="size-5 text-marigold-strong" aria-hidden />{" "}
                Need help?
              </h2>
              <p className="mt-1 text-sm text-ink-2">
                Questions, a listing to fix, or a problem to report: write to
                the 1StopDesi team.
              </p>
              <ButtonLink
                href="/contact"
                variant="secondary"
                size="sm"
                className="mt-3"
              >
                Contact us
              </ButtonLink>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}

function StatTile({
  href,
  icon,
  tone,
  label,
  value,
}: {
  href: string;
  icon: ReactNode;
  tone: string;
  label: string;
  value: number;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-peacock-2 sm:flex-row sm:items-center"
    >
      <span
        className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone}`}
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block font-display text-2xl font-bold leading-none">
          {value}
        </span>
        <span className="mt-1 block text-sm text-ink-2 group-hover:text-ink">
          {label}
        </span>
      </span>
    </Link>
  );
}

function Panel({
  id,
  icon,
  title,
  action,
  children,
}: {
  id: string;
  icon: ReactNode;
  title: string;
  action?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-h`}
      className="scroll-mt-24 rounded-3xl border border-line bg-surface p-6"
    >
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2
          id={`${id}-h`}
          className="flex items-center gap-2 text-xl font-bold"
        >
          <span className="text-marigold-strong">{icon}</span> {title}
        </h2>
        {action ? (
          <Link
            href={action.href}
            className="shrink-0 text-sm font-semibold underline"
          >
            {action.label}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function DateChip({ iso }: { iso: string }) {
  return (
    <span className="flex w-12 shrink-0 flex-col items-center rounded-xl border border-line bg-surface-2 py-1">
      <span className="text-[0.65rem] font-bold uppercase text-kumkum">
        {formatDate(iso, { month: "short" })}
      </span>
      <span className="font-display text-lg font-bold leading-none">
        {formatDate(iso, { day: "numeric" })}
      </span>
    </span>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-ink-2">{children}</p>;
}

function Setup({
  checklist,
  done,
  pct,
  id,
}: {
  checklist: { done: boolean; label: string; href: string }[];
  done: number;
  pct: number;
  id: string;
}) {
  return (
    <section
      aria-labelledby={`${id}-h`}
      className="rounded-3xl border border-line bg-surface p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id={`${id}-h`}
          className="flex items-center gap-2 text-lg font-bold"
        >
          <Sparkles className="size-5 text-marigold-strong" aria-hidden />{" "}
          Finish setting up
        </h2>
        <span className="text-sm font-semibold text-ink-2">{done} of {checklist.length} done</span>
      </div>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={checklist.length}
        aria-valuenow={done}
        aria-label={`${done} of ${checklist.length} done`}
      >
        <div
          className="h-full rounded-full bg-marigold"
          style={{ width: `${pct}%` }}
        />
      </div>
      <ul className="mt-4 space-y-2.5">
        {checklist.map((c) => (
          <li key={c.label} className="flex items-center gap-2.5 text-sm">
            {c.done ? (
              <span className="grid size-5 place-items-center rounded-full bg-leaf text-white">
                <Check className="size-3.5" aria-label="Done" />
              </span>
            ) : (
              <Circle className="size-5 text-line" aria-label="To do" />
            )}
            {c.done ? (
              <span className="text-ink-2 line-through">{c.label}</span>
            ) : (
              <Link href={c.href} className="font-semibold hover:underline">
                {c.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
