import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { RentalRequestDto } from "@desiconnect/contracts";
import { setRentalStatus } from "@/app/actions/rentals";
import { Alert, Badge, EmptyState, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { fmtDates, money, RENTAL_STATUS } from "@/lib/rentals";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Rental requests" };

const DONE: Record<string, string> = { confirmed: "Confirmed. The customer has been notified.", declined: "Declined. The customer has been notified.", completed: "Marked complete.", cancelled: "Cancelled." };

function Decide({ r }: { r: RentalRequestDto }) {
  const actions =
    r.status === "REQUESTED"
      ? [{ status: "CONFIRMED", label: "Confirm", primary: true }, { status: "DECLINED", label: "Decline", primary: false }]
      : r.status === "CONFIRMED"
        ? [{ status: "COMPLETED", label: "Mark returned", primary: true }, { status: "CANCELLED", label: "Cancel", primary: false }]
        : [];
  if (!actions.length) return null;
  return (
    <form action={setRentalStatus} className="mt-4 space-y-2">
      <input type="hidden" name="id" value={r.id} />
      <input type="hidden" name="back" value="/provider/rentals/requests" />
      <label htmlFor={`note-${r.id}`} className="block text-sm font-semibold">Note to customer <span className="font-normal text-ink-2">(optional: payment, setup time, pickup address)</span></label>
      <textarea id={`note-${r.id}`} name="note" rows={2} maxLength={500} className="w-full rounded-xl border border-line bg-surface p-3 text-sm" />
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => (
          <button key={a.status} name="status" value={a.status} className={a.primary ? "min-h-9 rounded-full bg-marigold px-4 text-sm font-semibold text-[#1b1206]" : "min-h-9 rounded-full border border-line px-4 text-sm font-semibold hover:border-ink-2"}>{a.label}</button>
        ))}
      </div>
    </form>
  );
}

export default async function RentalRequestsPage({ searchParams }: { searchParams: Promise<{ error?: string; done?: string; show?: string }> }) {
  const me = await getMe();
  if (!me) redirect("/login?next=/provider/rentals/requests");
  if (!me.providerId) redirect("/provider/onboarding");
  const sp = await searchParams;
  const all = (await api<RentalRequestDto[]>("/provider/rentals/requests")).data;
  const open = all.filter((r) => r.status === "REQUESTED" || r.status === "CONFIRMED").sort((a, b) => a.startDate.localeCompare(b.startDate));
  const past = all.filter((r) => !open.includes(r));
  const list = sp.show === "past" ? past : open;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <PageHeader title="Rental requests" description="Confirm what you can supply. Confirming holds the items for those dates; collect payment directly.">
        <Link href="/provider/rentals" className="text-sm font-semibold text-peacock hover:underline">Items &amp; shop settings</Link>
      </PageHeader>
      <nav className="mt-4 flex gap-2 text-sm" aria-label="Filter">
        <Link href="/provider/rentals/requests" aria-current={sp.show !== "past" ? "page" : undefined} className={`rounded-full border px-4 py-1.5 font-semibold ${sp.show !== "past" ? "border-marigold bg-marigold/15" : "border-line"}`}>Upcoming ({open.length})</Link>
        <Link href="/provider/rentals/requests?show=past" aria-current={sp.show === "past" ? "page" : undefined} className={`rounded-full border px-4 py-1.5 font-semibold ${sp.show === "past" ? "border-marigold bg-marigold/15" : "border-line"}`}>Past ({past.length})</Link>
      </nav>
      <div className="mt-6 space-y-4">
        {sp.done && DONE[sp.done] ? <Alert tone="success">{DONE[sp.done]}</Alert> : null}
        {sp.error ? <Alert tone="danger">{sp.error.slice(0, 200)}</Alert> : null}
        {!list.length ? (
          <EmptyState title={sp.show === "past" ? "No past requests" : "No requests yet"}>Share your shop link so customers can find you.</EmptyState>
        ) : (
          <ul className="space-y-4">
            {list.map((r) => (
              <li key={r.id} className="rounded-2xl border border-line bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold">{fmtDates(r.startDate, r.endDate)} <span className="font-normal text-ink-2">· {r.days} day{r.days === 1 ? "" : "s"}</span></p>
                    <p className="text-sm">{r.customerName ?? "Customer"}{r.phone ? <> · <a href={`tel:${r.phone}`} className="font-semibold text-peacock">{r.phone}</a></> : null}{r.eventType ? ` · ${r.eventType}` : ""}</p>
                    <p className="text-sm text-ink-2">{r.fulfillment === "DELIVERY" ? `Delivery to ${r.address ?? "—"}` : "Pickup"}</p>
                  </div>
                  <Badge tone={RENTAL_STATUS[r.status].tone}>{r.status === "REQUESTED" ? "Needs your answer" : RENTAL_STATUS[r.status].label}</Badge>
                </div>
                <ul className="mt-3 text-sm">
                  {r.lines.map((l, i) => <li key={i}>{l.quantity} × {l.name} <span className="text-ink-2">· {money(l.lineTotalCents)}</span></li>)}
                </ul>
                <p className="mt-2 text-sm font-semibold">Total {money(r.totalCents)}{r.deliveryFeeCents ? <span className="font-normal text-ink-2"> incl. {money(r.deliveryFeeCents)} delivery</span> : null}</p>
                {r.notes ? <p className="mt-2 text-sm"><strong>Customer notes:</strong> {r.notes}</p> : null}
                {r.sellerNote ? <p className="mt-2 text-sm text-ink-2"><strong>Your note:</strong> {r.sellerNote}</p> : null}
                <Decide r={r} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
