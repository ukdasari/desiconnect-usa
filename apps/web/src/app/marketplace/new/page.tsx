import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PostForm } from "@/components/marketplace";
import { PageHeader } from "@/components/ui";
import { getMarket } from "@/lib/market";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Post an item" };

export default async function NewPostPage() {
  const me = await getMe();
  if (!me) redirect("/login?next=/marketplace/new");
  const market = await getMarket();
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <PageHeader title="Post an item" description="Sell it or give it away. It stays up for 30 days and you can renew it." />
      <div className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6"><PostForm market={market.slug} /></div>
    </div>
  );
}
