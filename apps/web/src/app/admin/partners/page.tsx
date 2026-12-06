import type { Metadata } from "next";
import type { PartnerAdDto } from "@desiconnect/contracts";
import { reviewPartnerAd } from "@/app/actions/payments";
import { AdminNav } from "@/components/admin";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/admin-guard";
import { api } from "@/lib/api";

export const metadata: Metadata = { title: "Partner ads" };

export default async function AdminPartnersPage() {
  await requireAdmin("/admin/partners");
  const ads = (await api<PartnerAdDto[]>("/admin/partner-ads")).data;
  return (
    <div className="container-page py-10">
      <PageHeader title="Partner ads" description="Paid sponsor tiles. Check the logo and link, then approve it to go live for the months paid." />
      <AdminNav current="/admin/partners" />
      {ads.length ? (
        <ul className="mt-6 divide-y divide-line rounded-2xl border border-line bg-surface">
          {ads.map((a) => (
            <li key={a.id} className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-[10rem_1fr_auto] lg:items-center">
              <div className="flex h-16 items-center justify-center rounded-xl border border-line bg-white px-2" style={a.tileColor ? { backgroundColor: a.tileColor } : undefined}>
                <img src={a.logoUrl} alt={a.name} className="max-h-12 w-full object-contain" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={a.status === "IN_REVIEW" ? "marigold" : a.status === "ACTIVE" ? "leaf" : "neutral"}>{a.status === "IN_REVIEW" ? "Paid, to review" : a.status === "ACTIVE" ? "Live" : a.status.toLowerCase()}</Badge>
                  <span className="font-semibold">{a.name}</span>
                  <span className="text-sm text-ink-2">{a.months} month{a.months > 1 ? "s" : ""}</span>
                </div>
                <a href={a.url} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 block break-all text-sm underline">{a.url}</a>
                {a.owner ? <p className="mt-1 text-sm text-ink-2">{a.owner.name ?? ""} {a.owner.email}</p> : null}
                {a.endsAt ? <p className="text-sm text-ink-2">Ends {new Date(a.endsAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p> : null}
              </div>
              {a.status === "IN_REVIEW" ? (
                <form action={reviewPartnerAd} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={a.id} />
                  <label className="sr-only" htmlFor={`note-${a.id}`}>Note</label>
                  <input id={`note-${a.id}`} name="note" placeholder="Note (sent if rejected)" className="h-10 w-56 rounded-xl border border-line bg-surface px-3 text-sm" />
                  <button name="decision" value="APPROVE" className="min-h-10 rounded-full bg-marigold px-4 text-sm font-semibold text-[#1b1206]">Approve</button>
                  <button name="decision" value="REJECT" className="min-h-10 rounded-full border border-line px-4 text-sm font-semibold">Reject</button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6"><EmptyState title="No paid partner ads yet">When a business pays for a partner spot, it shows up here for review.</EmptyState></div>
      )}
    </div>
  );
}
