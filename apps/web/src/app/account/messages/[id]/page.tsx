import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { MarketMessageDto, MarketThreadDto } from "@desiconnect/contracts";
import { ReplyForm } from "@/components/marketplace";
import { Badge } from "@/components/ui";
import { api } from "@/lib/api";
import { relativeTime } from "@/lib/format";
import { POST_STATUS } from "@/lib/marketplace";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Conversation" };

export default async function ThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getMe();
  if (!me) redirect(`/login?next=/account/messages/${id}`);
  const t = await api<MarketThreadDto & { messages: MarketMessageDto[] }>(`/me/marketplace/threads/${id}`).then((r) => r.data).catch(() => null);
  if (!t) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/account/messages" className="text-sm text-ink-2 hover:underline">← All messages</Link>
      <header className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-4">
        {t.photoUrl ? <img src={t.photoUrl} alt="" className="h-14 w-14 rounded-lg object-cover" /> : null}
        <div className="min-w-0 flex-1">
          <h1 className="font-bold"><Link href={`/marketplace/${t.postId}`} className="hover:underline">{t.postTitle}</Link></h1>
          <p className="text-sm text-ink-2">{t.role === "seller" ? `${t.withName} is interested` : `Seller: ${t.withName}`}</p>
        </div>
        {t.postStatus !== "ACTIVE" ? <Badge tone={POST_STATUS[t.postStatus].tone}>{POST_STATUS[t.postStatus].label}</Badge> : null}
      </header>
      <ol className="mt-6 space-y-3" aria-label="Messages">
        {t.messages.map((m) => (
          <li key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${m.mine ? "bg-peacock text-white" : "border border-line bg-surface"}`}>
              <p className="whitespace-pre-line">{m.body}</p>
              <p className={`mt-1 text-xs ${m.mine ? "text-white/70" : "text-ink-2"}`}>{m.mine ? "You" : t.withName} · {relativeTime(m.createdAt)}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-6"><ReplyForm threadId={t.id} disabled={t.postStatus === "REMOVED"} /></div>
      <p className="mt-4 text-xs text-ink-2">Meet in a public place and never pay a deposit, gift card or wire to someone you haven&apos;t met.</p>
    </div>
  );
}
