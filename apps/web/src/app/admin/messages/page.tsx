import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_TOPICS, type ContactMessageDto, type ContactTopic } from "@desiconnect/contracts";
import { setContactStatus } from "@/app/actions/contact";
import { AdminNav } from "@/components/admin";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { requireAdmin } from "@/lib/admin-guard";
import { relativeTime } from "@/lib/format";

export const metadata: Metadata = { title: "Messages" };

const ref = (id: string) => `C-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin("/admin/messages");
  const { status: raw } = await searchParams;
  const status = raw === "RESOLVED" || raw === "ALL" ? raw : "NEW";
  const messages = (await api<ContactMessageDto[]>("/admin/contact-messages", { query: { status } })).data;
  return (
    <div className="container-page py-10">
      <PageHeader title="Messages" description="Sent through the Contact us form. Reply by email, then mark the message resolved." />
      <AdminNav current="/admin/messages" />
      <div className="mt-6 flex gap-2 text-sm">
        {(["NEW", "RESOLVED", "ALL"] as const).map((s) => (
          <Link key={s} href={`/admin/messages?status=${s}`} aria-current={s === status ? "page" : undefined} className="rounded-full border border-line px-3 py-1.5 font-medium aria-[current=page]:border-peacock aria-[current=page]:bg-peacock aria-[current=page]:text-white">
            {s === "NEW" ? "Open" : s === "RESOLVED" ? "Resolved" : "All"}
          </Link>
        ))}
      </div>
      {messages.length ? (
        <ul className="mt-6 divide-y divide-line rounded-2xl border border-line bg-surface">
          {messages.map((m) => (
            <li key={m.id} className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_auto]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="peacock">{CONTACT_TOPICS[m.topic as ContactTopic] ?? m.topic}</Badge>
                  <Badge tone={m.status === "NEW" ? "marigold" : "leaf"}>{m.status === "NEW" ? "Open" : "Resolved"}</Badge>
                  <span className="font-mono text-xs text-ink-2">{ref(m.id)}</span>
                </div>
                <p className="mt-2 font-semibold">
                  {m.name} · <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: your message to 1StopDesi (${ref(m.id)})`)}`} className="underline">{m.email}</a>
                  {m.phone ? <> · <a href={`tel:${m.phone}`} className="underline">{m.phone}</a></> : null}
                </p>
                <p className="mt-2 whitespace-pre-line text-sm">{m.message}</p>
                <p className="mt-2 text-xs text-ink-2">{relativeTime(m.createdAt)}</p>
              </div>
              <form action={setContactStatus} className="self-start">
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="status" value={m.status === "NEW" ? "RESOLVED" : "NEW"} />
                <button className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-peacock-2">{m.status === "NEW" ? "Mark resolved" : "Reopen"}</button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6"><EmptyState title={status === "NEW" ? "No open messages" : "Nothing here"}>New Contact us messages appear here and are emailed to the team inbox.</EmptyState></div>
      )}
    </div>
  );
}
