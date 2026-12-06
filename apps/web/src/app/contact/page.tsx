import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/contact-form";
import { PageHeader } from "@/components/ui";
import { getMe } from "@/lib/session";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Questions, listing fixes, partnerships or a problem to report: write to the 1StopDesi team.",
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const [{ topic }, me] = await Promise.all([searchParams, getMe()]);
  return (
    <div className="container-page py-10">
      <PageHeader title="Contact us" description="Write to the 1StopDesi team. We usually reply within 2 business days, and we'll email you a copy with a reference number." />
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-label="Contact form" className="rounded-3xl border border-line bg-surface p-6 md:p-8">
          <ContactForm defaults={me ? { name: me.name, email: me.email, phone: me.phone } : undefined} topic={topic} />
        </section>
        <aside className="space-y-5 text-sm">
          <div className="rounded-3xl border border-line bg-surface p-6">
            <h2 className="font-display text-lg font-semibold">Quicker ways</h2>
            <ul className="mt-3 space-y-2 text-ink-2">
              <li><Link href="/provider/onboarding" className="font-semibold text-ink underline">List your business</Link> yourself in a few minutes.</li>
              <li>Own a restaurant that&rsquo;s already listed? Open its page and choose <span className="font-semibold text-ink">Claim this listing</span>.</li>
              <li>Something wrong with a listing? Use <span className="font-semibold text-ink">Report</span> on that listing.</li>
              <li>To delete your data, see <Link href="/data-deletion" className="font-semibold text-ink underline">Delete your data</Link>.</li>
            </ul>
          </div>
          <div className="rounded-3xl border border-kumkum/40 bg-surface p-6">
            <h2 className="font-display text-lg font-semibold">In an emergency</h2>
            <p className="mt-2 text-ink-2">Call <span className="font-semibold text-ink">911</span>. For a mental health crisis, call or text <span className="font-semibold text-ink">988</span>. This form isn&rsquo;t monitored around the clock.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
