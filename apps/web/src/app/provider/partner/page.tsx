import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LIVE_MARKETS, type PartnerAdDto, type PricesDto } from "@desiconnect/contracts";
import { getMarket } from "@/lib/market";
import { payPartnerAd } from "@/app/actions/payments";
import { PartnerAdForm } from "@/components/payments-ui";
import { Alert, Badge, PageHeader } from "@/components/ui";
import { api, apiOrNull } from "@/lib/api";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Partner with us" };

const STATUS = {
  AWAITING_PAYMENT: { label: "Not paid yet", tone: "marigold" },
  IN_REVIEW: { label: "In review", tone: "peacock" },
  ACTIVE: { label: "Live", tone: "leaf" },
  REJECTED: { label: "Not approved", tone: "kumkum" },
  EXPIRED: { label: "Ended", tone: "neutral" },
} as const;

export default async function PartnerPage() {
  const me = await getMe();
  if (!me) redirect("/login?next=/provider/partner");
  const [ads, prices] = await Promise.all([
    api<PartnerAdDto[]>("/me/partner-ads").then((r) => r.data),
    apiOrNull<PricesDto>("/payments/prices", { auth: false }).then((r) => r?.data).catch(() => undefined),
  ]);
  const month = prices?.partnerAdMonthCents ?? 9900;
  return (
    <div className="container-page py-10">
      <Link href="/provider" className="text-sm text-ink-2 hover:underline">Provider dashboard</Link>
      <PageHeader title="Partner with 1StopDesi" description={`Put your logo in the “Proudly supported by” panel on every public page, linked to your website. $${(month / 100).toFixed(0)} a month.`} />
      {ads.length ? (
        <section aria-labelledby="mine-h" className="mt-8">
          <h2 id="mine-h" className="text-xl font-bold">Your partner ads</h2>
          <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface">
            {ads.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-4 p-4">
                <div className="flex h-14 w-36 items-center justify-center rounded-xl border border-line bg-white px-2" style={a.tileColor ? { backgroundColor: a.tileColor } : undefined}>
                  <img src={a.logoUrl} alt={a.name} className="max-h-10 w-full object-contain" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{a.name}</p>
                  <p className="truncate text-sm text-ink-2">{a.url}</p>
                  {a.status === "ACTIVE" && a.endsAt ? <p className="text-sm text-ink-2">Live until {new Date(a.endsAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p> : null}
                  {a.reviewNote && a.status === "REJECTED" ? <p className="text-sm text-kumkum">{a.reviewNote}</p> : null}
                </div>
                <Badge tone={STATUS[a.status].tone}>{STATUS[a.status].label}</Badge>
                {a.status === "AWAITING_PAYMENT" ? (
                  <form action={payPartnerAd}><input type="hidden" name="id" value={a.id} /><button className="min-h-9 rounded-full bg-marigold px-4 text-sm font-semibold text-[#1b1206]">Pay now</button></form>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-labelledby="new-h" className="mt-8 max-w-3xl rounded-3xl border border-line bg-surface p-6">
        <h2 id="new-h" className="text-xl font-bold">{ads.length ? "Add another" : "Get started"}</h2>
        {prices?.paymentsEnabled === false ? (
          <Alert className="mt-4" tone="info" title="Online payment isn't switched on yet">Use <Link href="/contact?topic=partner">Contact us</Link> and we'll set it up with you.</Alert>
        ) : (
          <div className="mt-4"><PartnerAdForm monthCents={month} markets={LIVE_MARKETS.map((m) => ({ slug: m.slug, name: m.name }))} defaultMarket={(await getMarket()).slug} /></div>
        )}
      </section>
    </div>
  );
}
