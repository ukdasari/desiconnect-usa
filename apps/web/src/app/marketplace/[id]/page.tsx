import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { marketCategoryName, type MarketPostDto } from "@desiconnect/contracts";
import { setPostStatus } from "@/app/actions/marketplace";
import { ReportForm } from "@/components/forms";
import { ContactSellerForm, Gallery } from "@/components/marketplace";
import { Alert, Badge, ButtonLink } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { formatDate, relativeTime } from "@/lib/format";
import { conditionLabel, POST_STATUS, priceLabel } from "@/lib/marketplace";
import { getMe } from "@/lib/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Post = MarketPostDto & { threadId: string | null; threadCount: number };

async function load(id: string): Promise<Post> {
  if (!UUID.test(id)) notFound();
  try {
    return (await api<Post>(`/marketplace/posts/${id}`)).data;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = await load((await params).id);
  return { title: `${p.title} · ${priceLabel(p)}`, description: `${priceLabel(p)} · ${p.area}. ${p.description.slice(0, 140)}` };
}

function StatusButton({ id, status, label, primary }: { id: string; status: string; label: string; primary?: boolean }) {
  return (
    <form action={setPostStatus}>
      <input type="hidden" name="id" value={id} />
      <button name="status" value={status} className={primary ? "min-h-10 rounded-full bg-marigold px-5 text-sm font-semibold text-[#1b1206]" : "min-h-10 rounded-full border border-line px-5 text-sm font-semibold hover:border-ink-2"}>{label}</button>
    </form>
  );
}

export default async function PostPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ posted?: string; saved?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const [p, me] = await Promise.all([load(id), getMe()]);
  const live = p.status === "ACTIVE";

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <nav aria-label="Breadcrumb" className="text-sm text-ink-2">
        <Link href="/marketplace" className="hover:underline">Buy, sell &amp; free</Link> / <Link href={`/marketplace?category=${p.category}`} className="hover:underline">{marketCategoryName(p.category)}</Link>
      </nav>
      {sp.posted ? <div className="mt-4"><Alert tone="success" title="Your item is up">Families in your city can see it now. You&apos;ll get a notification and email when someone messages you.</Alert></div> : null}
      {sp.saved ? <div className="mt-4"><Alert tone="success">Changes saved.</Alert></div> : null}

      <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div>
          {p.photoUrls.length ? <Gallery urls={p.photoUrls} title={p.title} /> : <div aria-hidden className="grid aspect-[4/3] place-items-center rounded-2xl bg-leaf/10 text-7xl">📦</div>}
          <h2 className="mt-6 text-lg font-bold">Description</h2>
          <p className="mt-2 whitespace-pre-line">{p.description}</p>
        </div>
        <aside className="space-y-4">
          <div className="rounded-2xl border border-line bg-surface p-5">
            {!live ? <Badge tone={POST_STATUS[p.status].tone}>{POST_STATUS[p.status].label}</Badge> : null}
            <h1 className="mt-1 font-display text-2xl font-bold">{p.title}</h1>
            <p className="mt-2 text-2xl font-bold">{p.free ? <Badge tone="leaf">Free</Badge> : priceLabel(p)} {p.negotiable ? <span className="text-sm font-normal text-ink-2">or best offer</span> : null}</p>
            <dl className="mt-4 grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-ink-2">Condition</dt><dd className="font-semibold">{conditionLabel(p.condition)}</dd>
              <dt className="text-ink-2">Pickup</dt><dd className="font-semibold">{p.area}{p.pickupOnly ? "" : " · can deliver"}</dd>
              <dt className="text-ink-2">Posted</dt><dd className="font-semibold">{relativeTime(p.createdAt)}</dd>
              <dt className="text-ink-2">Seller</dt><dd className="font-semibold">{p.sellerName} <span className="font-normal text-ink-2">· member since {formatDate(p.sellerSince, { month: "short", year: "numeric" })}</span></dd>
            </dl>
          </div>

          {p.mine ? (
            <div className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="font-bold">Your post</h2>
              <p className="mt-1 text-sm text-ink-2">{p.threadCount} conversation{p.threadCount === 1 ? "" : "s"} · {live ? `up until ${formatDate(p.expiresAt)}` : POST_STATUS[p.status].label}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {p.threadCount ? <ButtonLink href="/account/messages">Messages</ButtonLink> : null}
                <ButtonLink href={`/marketplace/${p.id}/edit`} variant="secondary">Edit</ButtonLink>
                {live ? <StatusButton id={p.id} status="SOLD" label={p.free ? "Mark as given away" : "Mark as sold"} /> : <StatusButton id={p.id} status="ACTIVE" label="Put back up for 30 days" primary />}
                <StatusButton id={p.id} status="DELETE" label="Delete" />
              </div>
            </div>
          ) : p.threadId ? (
            <div className="rounded-2xl border border-line bg-surface p-5">
              <p className="text-sm">You&apos;ve already messaged this seller.</p>
              <div className="mt-3"><ButtonLink href={`/account/messages/${p.threadId}`} className="w-full">Open conversation</ButtonLink></div>
            </div>
          ) : live ? (
            <div className="rounded-2xl border border-line bg-surface p-5">
              {me ? <ContactSellerForm postId={p.id} title={p.title} free={p.free} /> : (
                <>
                  <p className="text-sm">Sign in to message the seller. Your contact details stay private.</p>
                  <div className="mt-3"><ButtonLink href={`/login?next=${encodeURIComponent(`/marketplace/${p.id}`)}`} className="w-full">Sign in to message</ButtonLink></div>
                </>
              )}
            </div>
          ) : (
            <Alert tone="info">{p.status === "SOLD" ? "This item has been sold." : "This post is no longer up."} <Link href={`/marketplace?category=${p.category}`} className="font-semibold underline">See similar items</Link></Alert>
          )}

          <div className="rounded-2xl bg-haldi/40 p-4 text-sm">
            <p className="font-semibold">Stay safe</p>
            <p className="mt-1">Meet in a public place, check the item first, and never pay a deposit, gift card or wire to someone you haven&apos;t met.</p>
          </div>
          {!p.mine && me ? (
            <details className="text-sm">
              <summary className="cursor-pointer font-semibold text-ink-2">Report this post</summary>
              <div className="mt-3"><ReportForm listingId={p.id} back={`/marketplace/${p.id}`} targetType="MARKET_POST" /></div>
            </details>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
