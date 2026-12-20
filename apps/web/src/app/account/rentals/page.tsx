import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { RentalRequestDto } from "@desiconnect/contracts";
import { setRentalStatus } from "@/app/actions/rentals";
import { AccountNav } from "@/components/account-nav";
import { Alert, Badge, ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { fmtDates, money, RENTAL_STATUS as STATUS } from "@/lib/rentals";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "My rentals" };


export default async function MyRentalsPage({ searchParams }: { searchParams: Promise<{ sent?: string; error?: string; done?: string }> }) {
  const me = await getMe();
  if (!me) redirect("/login?next=/account/rentals");
  const sp = await searchParams;
  const all = (await api<RentalRequestDto[]>("/me/rental-requests")).data;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <PageHeader title="My rentals" description="Party rental requests you've sent. Shops confirm and arrange payment with you directly." />
      <AccountNav current="/account/rentals" />
      <div className="mt-6 space-y-4">
        {sp.sent ? <Alert tone="success" title="Request sent">The shop has been notified. You&apos;ll get a notification when they confirm.</Alert> : null}
        {sp.done === "cancelled" ? <Alert tone="info">Request cancelled.</Alert> : null}
        {sp.error ? <Alert tone="danger">{sp.error.slice(0, 200)}</Alert> : null}
        {!all.length ? (
          <EmptyState title="No rental requests yet" action={<ButtonLink href="/rentals">Browse party rentals</ButtonLink>}>Chairs, tables, decor and DJ for your next event.</EmptyState>
        ) : (
          <ul className="space-y-4">
            {all.map((r) => (
              <li key={r.id} className="rounded-2xl border border-line bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold"><Link href={`/rentals/shops/${r.providerId}`} className="hover:underline">{r.businessName}</Link></p>
                    <p className="text-sm text-ink-2">{fmtDates(r.startDate, r.endDate)} · {r.days} day{r.days === 1 ? "" : "s"} · {r.fulfillment === "DELIVERY" ? "Delivery" : "Pickup"}{r.eventType ? ` · ${r.eventType}` : ""}</p>
                  </div>
                  <Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
                </div>
                <ul className="mt-3 text-sm">
                  {r.lines.map((l, i) => <li key={i}>{l.quantity} × {l.name} <span className="text-ink-2">({money(l.unitPricePerDayCents)}/day)</span></li>)}
                </ul>
                <p className="mt-2 text-sm font-semibold">Estimated total {money(r.totalCents)}{r.deliveryFeeCents ? <span className="font-normal text-ink-2"> incl. {money(r.deliveryFeeCents)} delivery</span> : null}</p>
                {r.sellerNote ? <p className="mt-2 rounded-xl bg-marigold/10 p-3 text-sm"><strong>From the shop:</strong> {r.sellerNote}</p> : null}
                {r.status === "REQUESTED" || r.status === "CONFIRMED" ? (
                  <form action={setRentalStatus} className="mt-3">
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="CANCELLED" />
                    <input type="hidden" name="back" value="/account/rentals" />
                    <button className="min-h-9 rounded-full border border-line px-4 text-sm font-semibold hover:border-kumkum hover:text-kumkum">Cancel request</button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
