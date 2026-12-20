import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { MarketPostDto } from "@desiconnect/contracts";
import { setPostStatus } from "@/app/actions/marketplace";
import { AccountNav } from "@/components/account-nav";
import { Alert, Badge, ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { POST_STATUS, priceLabel } from "@/lib/marketplace";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "My buy & sell posts" };

export default async function MyPostsPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const me = await getMe();
  if (!me) redirect("/login?next=/account/marketplace");
  const sp = await searchParams;
  const posts = (await api<(MarketPostDto & { threadCount: number })[]>("/me/marketplace/posts")).data;
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <PageHeader title="My buy & sell posts" description="Things you're selling or giving away. Posts stay up 30 days; put them back up any time.">
        <ButtonLink href="/marketplace/new">+ Post an item</ButtonLink>
      </PageHeader>
      <AccountNav current="/account/marketplace" />
      <div className="mt-6 space-y-3">
        {sp.deleted ? <Alert tone="info">Post deleted.</Alert> : null}
        {!posts.length ? (
          <EmptyState title="Nothing posted yet" action={<ButtonLink href="/marketplace/new">Post an item</ButtonLink>}>Moving or decluttering? Sell it or give it to a family nearby.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {posts.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-4">
                {p.photoUrls[0] ? <img src={p.photoUrls[0]} alt="" className="h-16 w-16 rounded-xl object-cover" /> : <div aria-hidden className="grid h-16 w-16 place-items-center rounded-xl bg-leaf/10 text-2xl">📦</div>}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold"><Link href={`/marketplace/${p.id}`} className="hover:underline">{p.title}</Link></p>
                  <p className="text-sm text-ink-2">{priceLabel(p)} · {p.threadCount} conversation{p.threadCount === 1 ? "" : "s"} · {p.status === "ACTIVE" ? `up until ${formatDate(p.expiresAt)}` : POST_STATUS[p.status].label}</p>
                </div>
                <Badge tone={POST_STATUS[p.status].tone}>{POST_STATUS[p.status].label}</Badge>
                <form action={setPostStatus} className="flex gap-2">
                  <input type="hidden" name="id" value={p.id} />
                  {p.status === "ACTIVE" ? (
                    <button name="status" value="SOLD" className="min-h-9 rounded-full border border-line px-4 text-sm font-semibold hover:border-ink-2">{p.free ? "Given away" : "Sold"}</button>
                  ) : (
                    <button name="status" value="ACTIVE" className="min-h-9 rounded-full bg-marigold px-4 text-sm font-semibold text-[#1b1206]">Put back up</button>
                  )}
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
