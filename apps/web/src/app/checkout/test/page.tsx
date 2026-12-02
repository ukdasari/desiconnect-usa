import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { PaymentDto } from "@desiconnect/contracts";
import { finishTestCheckout } from "@/app/actions/payments";
import { Alert } from "@/components/ui";
import { apiOrNull } from "@/lib/api";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Test checkout", robots: { index: false } };

/** Stands in for Stripe Checkout in development (no Stripe key). Never reachable in production: the API refuses. */
export default async function TestCheckout({ searchParams }: { searchParams: Promise<{ payment?: string }> }) {
  const { payment } = await searchParams;
  if (!(await getMe())) redirect(`/login?next=${encodeURIComponent(`/checkout/test?payment=${payment ?? ""}`)}`);
  const p = payment ? (await apiOrNull<PaymentDto>(`/payments/${payment}`).catch(() => null))?.data : null;
  return (
    <div className="container-page max-w-md py-16">
      <div className="space-y-5 rounded-3xl border border-line bg-surface p-6 md:p-8">
        <h1 className="text-3xl font-bold md:text-4xl">Test checkout</h1>
        <Alert tone="warning" title="Development only">Card payments aren&rsquo;t connected to Stripe here, so this page stands in for the payment screen. No money moves.</Alert>
        {p ? (
          <>
            <div className="rounded-2xl bg-surface-2 p-4">
              <p className="text-sm text-ink-2">{p.description}</p>
              <p className="mt-1 text-2xl font-bold">${(p.amountCents / 100).toFixed(2)}</p>
            </div>
            <form action={finishTestCheckout} className="flex gap-3">
              <input type="hidden" name="payment" value={p.id} />
              <button name="result" value="paid" className="h-11 flex-1 rounded-full bg-marigold font-semibold text-[#1b1206]">Pay ${(p.amountCents / 100).toFixed(2)}</button>
              <button name="result" value="cancelled" className="h-11 rounded-full border border-line px-5 font-semibold">Cancel</button>
            </form>
          </>
        ) : (
          <p className="text-ink-2">This payment wasn&rsquo;t found.</p>
        )}
      </div>
    </div>
  );
}
