import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ProviderDashboardDto } from "@desiconnect/contracts";
import { PageHeader } from "@/components/ui";
import { WeddingServicesForm } from "@/components/wedding";
import { api } from "@/lib/api";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Wedding & event services" };

export default async function ServicesPage() {
  const me = await getMe();
  if (!me) redirect("/login?next=/provider/services");
  if (!me.providerId) redirect("/provider/onboarding");
  const { provider } = (await api<ProviderDashboardDto>("/provider/dashboard")).data;
  return (
    <div className="container-page py-10">
      <Link href="/provider" className="text-sm text-ink-2 hover:underline">Provider dashboard</Link>
      <PageHeader title="Wedding & event services" description="Families planning a wedding find you under every service you tick, with your one business profile." />
      <section className="mt-8 rounded-3xl border border-line bg-surface p-6">
        <WeddingServicesForm selected={provider.services ?? []} />
      </section>
      <p className="mt-4 text-sm text-ink-2">On each listing you can also tick the exact services (e.g. South Indian Catering) and the events you cover (e.g. Sangeet, Haldi), so families can filter for them.</p>
    </div>
  );
}
