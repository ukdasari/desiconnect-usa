import { AppStoreLink } from "./app-store-link";
import Link from "next/link";
import { CATEGORIES } from "@desiconnect/contracts";
import { getT, LANGS } from "@/lib/i18n";
import { getMarket } from "@/lib/market";
import { marketHref } from "@/lib/market-path";
import { LanguageSwitcher } from "./language-switcher";
import { Logo } from "./logo";

export async function SiteFooter() {
  const [t, market] = await Promise.all([getT(), getMarket()]);
  const mh = (href: string) => marketHref(market, href);
  const half = Math.ceil(CATEGORIES.length / 2);
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="container-page grid grid-cols-1 gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr_minmax(0,1fr)]">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-ink-2">
            A community marketplace for Indians and South Asians in the United States, live in cities across the country.
          </p>
          <AppStoreLink />
          <LanguageSwitcher lang={t.lang} label={t("nav.language")} options={LANGS} className="inline-block" />
          <p className="text-sm text-ink-2">In an emergency, call 911. For mental health crisis support, call or text 988.</p>
        </div>
        <FooterList title={t("footer.browse")} items={CATEGORIES.slice(0, half).map((c) => ({ href: mh(`/c/${c.slug}`), label: c.name }))} />
        <FooterList title={t("footer.more")} items={CATEGORIES.slice(half).map((c) => ({ href: mh(`/c/${c.slug}`), label: c.name }))} />
        <FooterList
          title={t("footer.business")}
          items={[
            { href: "/provider/onboarding", label: "List your business" },
            { href: "/provider/listings/new", label: "Post an event, job or rental" },
            { href: "/provider", label: "Provider dashboard" },
            { href: mh("/ai"), label: "Ask Desi AI" },
            { href: "/provider/partner", label: "Partner with us" },
            { href: mh("/local"), label: "Browse by city" },
          ]}
        />
      </div>
      <div className="border-t border-line">
        <p className="container-page py-5 text-xs text-ink-2">
          1StopDesi is a directory. It does not provide legal, insurance, medical or tax advice, and it does not guarantee any provider.
          Listings marked Demo are sample data.
          <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            <Link href={mh("/contact")} className="hover:text-ink hover:underline">{t("footer.contact")}</Link>
            <Link href={mh("/privacy")} className="hover:text-ink hover:underline">{t("footer.privacy")}</Link>
            <Link href={mh("/terms")} className="hover:text-ink hover:underline">{t("footer.terms")}</Link>
            <Link href="/data-deletion" className="hover:text-ink hover:underline">Delete your data</Link>
          </span>
        </p>
      </div>
    </footer>
  );
}

function FooterList({ title, items }: { title: string; items: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="font-display text-base font-semibold">{title}</h2>
      <ul className="mt-3 space-y-1.5 text-sm text-ink-2">
        {items.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="hover:text-ink hover:underline">{i.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
