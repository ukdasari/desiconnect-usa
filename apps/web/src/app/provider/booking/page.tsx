import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { BookingSettingsDto } from "@desiconnect/contracts";
import { BookingSettingsForm } from "@/components/booking";
import { PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Online booking" };

export default async function BookingSettingsPage() {
  const me = await getMe();
  if (!me) redirect("/login?next=/provider/booking");
  if (!me.providerId) redirect("/provider/onboarding");
  const settings = (await api<BookingSettingsDto>("/provider/booking")).data;
  return (
    <div className="container-page py-10">
      <Link href="/provider" className="text-sm text-ink-2 hover:underline">Provider dashboard</Link>
      <PageHeader title="Online booking" description="Let customers pick a time from your listings. You confirm each booking, and both of you get an email." />
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="rounded-3xl border border-line bg-surface p-6"><BookingSettingsForm settings={settings} /></section>
        <aside className="space-y-4 text-sm text-ink-2">
          <div className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="font-semibold text-ink">How it works</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>Customers see open times for the next two weeks, at least 2 hours ahead.</li>
              <li>A booked time disappears for everyone else.</li>
              <li>You confirm or decline each booking under <Link href="/provider/appointments" className="font-semibold text-ink underline">Bookings</Link>.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
