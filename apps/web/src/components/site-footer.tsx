import { AppStoreLink } from "./app-store-link";
import Link from "next/link";
import { CATEGORIES } from "@desiconnect/contracts";
import { getT, LANGS } from "@/lib/i18n";
import { getMarket } from "@/lib/market";
import { marketHref } from "@/lib/market-path";
import { LanguageSwitcher } from "./language-switcher";
import { Logo } from "./logo";
import { SOCIAL_LINKS } from "@/lib/social-links";

export async function SiteFooter() {
  const [t, market] = await Promise.all([getT(), getMarket()]);
  const mh = (href: string) => marketHref(market, href);
  const half = Math.ceil(CATEGORIES.length / 2);
  return (
    <footer className="mt-12 border-t border-line bg-surface md:mt-16">
      <div className="container-page grid grid-cols-1 gap-6 py-8 md:grid-cols-[1.4fr_1fr_1fr_minmax(0,1fr)] md:gap-10 md:py-10">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-ink-2">
            A community marketplace for Indians and South Asians in the United States, live in cities across the country.
          </p>
          <AppStoreLink />
          {SOCIAL_LINKS.length > 0 && (
            <div className="flex items-center gap-2" aria-label="Follow 1StopDesi">
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.name}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`1StopDesi on ${s.name}`}
                  title={`1StopDesi on ${s.name}`}
                  className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink-2 transition hover:border-ink hover:text-ink"
                >
                  <SocialIcon name={s.name} />
                </a>
              ))}
            </div>
          )}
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
            { href: "/rentals", label: "Party rentals" },
            { href: "/marketplace", label: "Buy, sell & free" },
            { href: "/weddings", label: "Wedding services" },
            { href: "/provider/rentals", label: "Rent out party gear" },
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
            <Link href="/community-guidelines" className="hover:text-ink hover:underline">Community guidelines</Link>
            <Link href="/business-removal" className="hover:text-ink hover:underline">Correct or remove a listing</Link>
            <Link href="/dmca" className="hover:text-ink hover:underline">Copyright</Link>
          </span>
        </p>
      </div>
    </footer>
  );
}

function FooterList({ title, items }: { title: string; items: { href: string; label: string }[] }) {
  const list = (
    <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm text-ink-2 md:grid-cols-1">
      {items.map((i) => (
        <li key={i.href}>
          <Link href={i.href} className="hover:text-ink hover:underline">{i.label}</Link>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="border-t border-line pt-3 md:border-0 md:pt-0">
      {/* Phones: each group folds away so the footer stays short. */}
      <details className="group md:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between font-display text-base font-semibold">
          {title}
          <span aria-hidden className="text-ink-2 transition group-open:rotate-45">+</span>
        </summary>
        {list}
      </details>
      <div className="hidden md:block">
        <h2 className="font-display text-base font-semibold">{title}</h2>
        {list}
      </div>
    </div>
  );
}

function SocialIcon({ name }: { name: "Facebook" | "Instagram" | "X" }) {
  const common = { width: 18, height: 18, viewBox: "0 0 24 24", "aria-hidden": true, fill: "currentColor" } as const;
  if (name === "Facebook")
    return (
      <svg {...common}>
        <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9z" />
      </svg>
    );
  if (name === "Instagram")
    return (
      <svg {...common} fill="none" stroke="currentColor" strokeWidth={1.8}>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  return (
    <svg {...common}>
      <path d="M17.8 3.5h3l-6.6 7.5 7.7 9.5h-6l-4.7-6-5.4 6h-3l7-8L2.3 3.5h6.1l4.3 5.5 5.1-5.5zm-1 15.3h1.7L7.3 5.1H5.5l11.3 13.7z" />
    </svg>
  );
}
