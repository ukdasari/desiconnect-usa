import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import type { PaymentDto } from "@desiconnect/contracts";
import { ButtonLink } from "@/components/ui";
import { apiOrNull } from "@/lib/api";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Payment", robots: { index: false } };
export const dynamic = "force-dynamic";

const NEXT: Record<PaymentDto["kind"], string> = {
  FEATURED_LISTING: "Your listing now shows first in search, with a Featured badge.",
  EVENT_TICKETS: "Your tickets are booked. We've emailed you a confirmation; show your name at the door.",
  PARTNER_AD: "Thanks! We'll review your logo within a day and email you when it goes live.",
};

export default async function CheckoutDone({ searchParams }: { searchParams: Promise<{ payment?: string }> }) {
  const { payment } = await searchParams;
  if (!(await getMe())) redirect(`/login?next=${encodeURIComponent(`/checkout/done?payment=${payment ?? ""}`)}`);
  const p = payment ? (await apiOrNull<PaymentDto>(`/payments/${payment}`).catch(() => null))?.data : null;
  const paid = p?.status === "PAID";
  const pending = p?.status === "PENDING";
  return (
    <div className="container-page max-w-lg py-16">
      <div className="space-y-4 rounded-3xl border border-line bg-surface p-6 text-center md:p-8">
        {paid ? <CheckCircle2 className="mx-auto size-12 text-leaf" aria-hidden /> : <XCircle className="mx-auto size-12 text-ink-2" aria-hidden />}
        <h1 className="text-3xl font-bold md:text-4xl">{paid ? "Payment received" : pending ? "Payment processing" : "Payment not completed"}</h1>
        {p ? <p className="text-ink-2">{p.description} · ${(p.amountCents / 100).toFixed(2)}</p> : null}
        <p>{paid ? NEXT[p!.kind] : pending ? "This usually takes a few seconds. Refresh this page in a moment." : "Nothing was charged. You can try again any time."}</p>
        <ButtonLink href={p?.returnPath ?? "/account"}>Continue</ButtonLink>
      </div>
    </div>
  );
}
