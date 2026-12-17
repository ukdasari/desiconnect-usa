import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ProviderDashboardDto } from "@desiconnect/contracts";
import { PageHeader } from "@/components/ui";
import { WhatsappSettingsForm } from "@/components/whatsapp-settings";
import { api } from "@/lib/api";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "WhatsApp button" };

export default async function WhatsappSettingsPage() {
  const me = await getMe();
  if (!me) redirect("/login?next=/provider/whatsapp");
  if (!me.providerId) redirect("/provider/onboarding");
  const { provider } = (await api<ProviderDashboardDto>("/provider/dashboard")).data;
  return (
    <div className="container-page py-10">
      <Link href="/provider" className="text-sm text-ink-2 hover:underline">Provider dashboard</Link>
      <PageHeader title="WhatsApp button" description="Let customers message you on WhatsApp with one tap from your listings." />
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="rounded-3xl border border-line bg-surface p-6">
          <WhatsappSettingsForm current={provider.whatsapp} businessPhone={provider.phone} />
        </section>
        <aside className="space-y-4 text-sm text-ink-2">
          <div className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="font-semibold text-ink">Good to know</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>It&rsquo;s off unless you turn it on. When it&rsquo;s on, customers can see this number.</li>
              <li>Price requests through 1StopDesi still keep your phone and email private.</li>
              <li>The chat opens with your listing&rsquo;s name filled in, so you know where the customer found you.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
