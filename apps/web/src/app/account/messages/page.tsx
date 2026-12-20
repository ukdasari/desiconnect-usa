import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { MarketThreadDto } from "@desiconnect/contracts";
import { AccountNav } from "@/components/account-nav";
import { Badge, ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { relativeTime } from "@/lib/format";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  const me = await getMe();
  if (!me) redirect("/login?next=/account/messages");
  const threads = (await api<MarketThreadDto[]>("/me/marketplace/threads")).data;
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <PageHeader title="Messages" description="Private conversations about buy & sell items. Your phone and email stay hidden unless you share them." />
      <AccountNav current="/account/messages" />
      <div className="mt-6">
        {!threads.length ? (
          <EmptyState title="No messages yet" action={<ButtonLink href="/marketplace">Browse buy, sell & free</ButtonLink>}>When you message a seller, or someone messages you about your item, it shows up here.</EmptyState>
        ) : (
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
            {threads.map((t) => (
              <li key={t.id}>
                <Link href={`/account/messages/${t.id}`} className="flex items-center gap-4 p-4 hover:bg-surface-2/60">
                  {t.photoUrl ? <img src={t.photoUrl} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <div aria-hidden className="grid h-12 w-12 place-items-center rounded-lg bg-leaf/10">📦</div>}
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className={t.unread ? "font-bold" : "font-semibold"}>{t.withName}</span>
                      <span className="text-sm text-ink-2">· {t.role === "seller" ? "wants your" : "selling"} {t.postTitle}</span>
                    </p>
                    <p className={`truncate text-sm ${t.unread ? "font-semibold" : "text-ink-2"}`}>{t.lastMessage}</p>
                  </div>
                  <div className="text-right text-xs text-ink-2">
                    {relativeTime(t.lastAt)}
                    {t.unread ? <div className="mt-1"><Badge tone="marigold">New</Badge></div> : null}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
