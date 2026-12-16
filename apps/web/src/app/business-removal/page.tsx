import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/contact-form";
import { PageHeader } from "@/components/ui";
import { getMe } from "@/lib/session";

export const metadata: Metadata = {
  title: "Correct or remove a business listing",
  description: "Own a business listed on 1StopDesi? Claim it, fix its details or ask us to remove it.",
};

export default async function BusinessRemovalPage({ searchParams }: { searchParams: Promise<{ listing?: string }> }) {
  const [{ listing }, me] = await Promise.all([searchParams, getMe()]);
  const slug = listing && /^[a-z0-9-]{1,140}$/.test(listing) ? listing : undefined;
  const message = slug
    ? `Listing: https://1stopdesi.com/listings/${slug}\n\nI'm the owner or an authorized representative. Please (correct / remove) it:\n`
    : undefined;
  return (
    <div className="container-page py-10">
      <PageHeader
        title="Correct or remove a business listing"
        description="Some listings were added from public information, like a business's website or map listing, so the community can find them. If it's your business, you decide what happens to it."
      />
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-label="Request form" className="rounded-3xl border border-line bg-surface p-6 md:p-8">
          <h2 className="font-display text-lg font-semibold">Tell us what to change</h2>
          <p className="mt-1 text-sm text-ink-2">
            Include the listing link, what&rsquo;s wrong or that you want it removed, and how you&rsquo;re connected to the business. We act on removal
            requests within 5 business days and email you when it&rsquo;s done.
          </p>
          <div className="mt-6">
            <ContactForm defaults={me ? { name: me.name, email: me.email, phone: me.phone } : undefined} topic="removal" message={message} />
          </div>
        </section>
        <aside className="space-y-5 text-sm">
          <div className="rounded-3xl border border-line bg-surface p-6">
            <h2 className="font-display text-lg font-semibold">Your options</h2>
            <ul className="mt-3 space-y-3 text-ink-2">
              <li>
                <span className="font-semibold text-ink">Claim it.</span> Open the listing and choose <span className="font-semibold text-ink">Claim this listing</span>. You can then edit it
                yourself and receive price requests without showing your phone or email.
              </li>
              <li><span className="font-semibold text-ink">Correct it.</span> Tell us the right address, phone, hours or category and we&rsquo;ll fix it.</li>
              <li><span className="font-semibold text-ink">Remove it.</span> We&rsquo;ll take it down and won&rsquo;t add it back from public sources.</li>
            </ul>
          </div>
          <div className="rounded-3xl border border-line bg-surface p-6 text-ink-2">
            <h2 className="font-display text-lg font-semibold text-ink">What we show</h2>
            <p className="mt-2">
              For listings we added, we show only facts a business publishes itself: its name, category, city, address, phone and website. We never copy
              ratings, reviews or photos from other sites.
            </p>
            <p className="mt-2">Photos or text of yours used without permission? Send a <Link href="/dmca" className="font-semibold text-ink underline">copyright notice</Link>.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
