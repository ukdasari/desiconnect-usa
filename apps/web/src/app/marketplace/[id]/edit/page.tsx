import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import type { MarketPostDto } from "@desiconnect/contracts";
import { PostForm } from "@/components/marketplace";
import { PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Edit your post" };

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getMe();
  if (!me) redirect(`/login?next=/marketplace/${id}/edit`);
  const p = await api<MarketPostDto>(`/marketplace/posts/${id}`).then((r) => r.data).catch(() => null);
  if (!p || !p.mine) notFound();
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <PageHeader title="Edit your post" />
      <div className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6"><PostForm post={p} market={p.market} /></div>
    </div>
  );
}
