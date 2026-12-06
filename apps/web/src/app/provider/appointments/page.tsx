import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { AppointmentDto } from "@desiconnect/contracts";
import { setAppointmentStatus } from "@/app/actions/booking";
import { Badge, ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Bookings" };

const TONE = { REQUESTED: "marigold", CONFIRMED: "leaf", CANCELLED: "neutral", COMPLETED: "peacock" } as const;
const LABEL = { REQUESTED: "Waiting for you", CONFIRMED: "Confirmed", CANCELLED: "Cancelled", COMPLETED: "Completed" } as const;
const when = (iso: string, tz: string) => new Date(iso).toLocaleString("en-US", { timeZone: tz, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });

function Action({ id, status, label, tone }: { id: string; status: string; label: string; tone: "primary" | "plain" }) {
  return (
    <form action={setAppointmentStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className={tone === "primary" ? "min-h-9 rounded-full bg-marigold px-4 text-sm font-semibold text-[#1b1206]" : "min-h-9 rounded-full border border-line px-4 text-sm font-semibold hover:border-ink-2"}>{label}</button>
    </form>
  );
}

export default async function AppointmentsPage() {
  const me = await getMe();
  if (!me) redirect("/login?next=/provider/appointments");
  if (!me.providerId) redirect("/provider/onboarding");
  const all = (await api<AppointmentDto[]>("/provider/appointments")).data;
  const now = Date.now();
  const upcoming = all.filter((a) => new Date(a.startsAt).getTime() >= now - 3_600_000 && a.status !== "CANCELLED");
  const past = all.filter((a) => !upcoming.includes(a)).reverse();
  return (
    <div className="container-page py-10">
      <Link href="/provider" className="text-sm text-ink-2 hover:underline">Provider dashboard</Link>
      <PageHeader title="Bookings" description="Times customers booked on your listings. Confirm or decline each one; they get an email either way.">
        <ButtonLink href="/provider/booking" variant="secondary">Booking settings</ButtonLink>
      </PageHeader>
      {[{ title: `Upcoming (${upcoming.length})`, items: upcoming }, { title: "Past and cancelled", items: past }].map((g) => (
        <section key={g.title} className="mt-8">
          <h2 className="text-xl font-bold">{g.title}</h2>
          {g.items.length ? (
            <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface">
              {g.items.map((a) => (
                <li key={a.id} className="grid grid-cols-1 gap-3 p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={TONE[a.status]}>{LABEL[a.status]}</Badge>
                      <span className="font-semibold">{when(a.startsAt, a.timeZone)}</span>
                    </div>
                    <p className="mt-1 text-sm">{a.listing?.title}</p>
                    <p className="mt-1 text-sm text-ink-2">
                      {a.requester?.name ?? "Customer"} · <a href={`mailto:${a.requester?.email}`} className="underline">{a.requester?.email}</a>
                      {a.phone ? <> · <a href={`tel:${a.phone}`} className="underline">{a.phone}</a></> : null}
                    </p>
                    {a.notes ? <p className="mt-1 text-sm">“{a.notes}”</p> : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {a.status === "REQUESTED" ? <><Action id={a.id} status="CONFIRMED" label="Confirm" tone="primary" /><Action id={a.id} status="CANCELLED" label="Decline" tone="plain" /></> : null}
                    {a.status === "CONFIRMED" ? <><Action id={a.id} status="COMPLETED" label="Mark done" tone="plain" /><Action id={a.id} status="CANCELLED" label="Cancel" tone="plain" /></> : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-3"><EmptyState title={g.title.startsWith("Upcoming") ? "No upcoming bookings" : "Nothing here yet"}>{g.title.startsWith("Upcoming") ? "Turn on online booking in Booking settings so customers can pick a time." : "Completed and cancelled bookings show here."}</EmptyState></div>
          )}
        </section>
      ))}
    </div>
  );
}
