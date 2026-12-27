import Link from "next/link";
import { ChevronDown, MapPin, Menu, Sparkles, UserRound } from "lucide-react";
import { LIVE_MARKETS, MARKETS, marketTowns } from "@desiconnect/contracts";
import { logout, setLocation } from "@/app/actions/auth";
import { getLocation, getMe } from "@/lib/session";
import { getT, LANGS, type MessageKey } from "@/lib/i18n";
import { marketForLocation } from "@desiconnect/contracts";
import { marketHref } from "@/lib/market-path";
import { Suspense } from "react";
import { CloseMenusOnNavigate } from "./close-menus-on-navigate";
import { LanguageSwitcher } from "./language-switcher";
import { Logo } from "./logo";
import { NavMenu } from "./nav-menu";
import { ThemeToggle } from "./theme";
import { buttonClass } from "./ui";

const SERVICES: { href: string; key: MessageKey }[] = [
  { href: "/attorneys", key: "nav.attorneys" },
  { href: "/realtors", key: "nav.realtors" },
  { href: "/medical", key: "nav.medical" },
  { href: "/event-management", key: "nav.eventManagement" },
  { href: "/rentals", key: "nav.rentals" },
  { href: "/marketplace", key: "nav.marketplace" },
  { href: "/home-services", key: "nav.homeServices" },
  { href: "/auto", key: "nav.auto" },
  { href: "/kids", key: "nav.kids" },
  { href: "/c/nri-services", key: "nav.nriServices" },
  { href: "/c/parents-seniors", key: "nav.parentsSeniors" },
  { href: "/community", key: "nav.community" },
];

/** Desktop menu; Services sits after Restaurants as a dropdown. The mobile menu lists everything. */
const NAV_BEFORE: { href: string; key: MessageKey }[] = [
  { href: "/search", key: "nav.explore" },
  { href: "/restaurants", key: "nav.restaurants" },
];
const NAV_AFTER: { href: string; key: MessageKey }[] = [
  { href: "/events", key: "nav.events" },
  { href: "/jobs", key: "nav.jobs" },
  { href: "/real-estate", key: "nav.realEstate" },
  { href: "/emergency", key: "nav.emergency" },
];
const NAV = [...NAV_BEFORE, ...SERVICES, ...NAV_AFTER];

const popover = "fixed inset-x-4 top-16 z-40 sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 mt-2 sm:w-72 rounded-2xl border border-line bg-surface p-4 shadow-[0_12px_40px_-12px_rgba(14,59,67,0.35)]";

export async function SiteHeader() {
  const [me, loc, t] = await Promise.all([getMe(), getLocation(), getT()]);
  const market = marketForLocation(loc.city, loc.state);
  const mh = (href: string) => marketHref(market, href);
  const label = (n: { href: string; key: MessageKey }) => ({ href: mh(n.href), label: t(n.key) });
  const services = SERVICES.map((n) => ({ ...label(n), hint: t(`${n.key}.hint` as MessageKey) }));
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur supports-[backdrop-filter]:bg-paper/75">
      <Suspense fallback={null}>
        <CloseMenusOnNavigate />
      </Suspense>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2">
        Skip to content
      </a>
      <div className="container-page flex h-16 items-center gap-2 sm:gap-3">
        <Logo href={`/${market.path}`} />
        {/* Telugu and Hindi labels run longer, so the full menu needs a wider screen. */}
        <nav aria-label="Main" className={`ml-2 hidden items-center gap-0.5 ${t.lang === "en" ? "xl:flex" : "2xl:flex"}`}>
          {NAV_BEFORE.map((n) => <TopLink key={n.href} {...label(n)} />)}
          <NavMenu label={t("nav.services")} items={services} />
          {NAV_AFTER.map((n) => <TopLink key={n.href} {...label(n)} />)}
          <Link href={mh("/ai")} className="ml-0.5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-2 text-[0.95rem] font-semibold text-peacock-2 hover:bg-peacock-soft dark:text-marigold">
            <Sparkles className="size-4" aria-hidden />
            Desi AI
          </Link>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
          <LanguageSwitcher lang={t.lang} label={t("nav.language")} options={LANGS} className="hidden lg:block" />
          <details className="group relative [&:not([open])>:not(summary)]:hidden">
            <summary className="flex h-10 cursor-pointer list-none items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 text-sm font-medium sm:px-3 [&::-webkit-details-marker]:hidden">
              <MapPin className="size-4 text-marigold-strong" aria-hidden />
              <span className={`hidden max-w-32 truncate sm:inline xl:hidden ${t.lang === "en" ? "2xl:inline" : ""}`}>{loc.label}</span>
              <ChevronDown className="size-3.5 text-ink-2 transition-transform group-open:rotate-180" aria-hidden />
              <span className="sr-only">Change location</span>
            </summary>
            <form action={setLocation} className={popover}>
              <p className="font-semibold">Where should we look?</p>
              <p className="mt-0.5 text-sm text-ink-2">1StopDesi is live in {LIVE_MARKETS.length} US cities. You&rsquo;re browsing {market.name}.</p>
              <p className="mt-2 text-sm">
                <a href="/" className="font-semibold text-peacock-2 hover:underline dark:text-marigold">All cities</a>
              </p>
              <label htmlFor="loc-place" className="mt-3 block text-sm font-medium">City</label>
              <select id="loc-place" name="place" defaultValue={loc.city && loc.state ? `${loc.city}|${loc.state}` : ""} className="mt-1 h-10 w-full rounded-xl border border-line bg-surface px-3">
                <option value="">Choose a city</option>
                {MARKETS.map((m) => (
                  <optgroup key={m.slug} label={m.live ? m.name : `${m.name} (coming soon)`}>
                    {marketTowns(m).map((c) => <option key={`${c.city}|${c.state}`} value={`${c.city}|${c.state}`}>{c.city}, {c.state}</option>)}
                  </optgroup>
                ))}
              </select>
              <label htmlFor="loc-zip" className="mt-3 block text-sm font-medium">Or ZIP code</label>
              <input id="loc-zip" name="zip" inputMode="numeric" pattern="\d{5}" maxLength={5} placeholder="75034" defaultValue={loc.zip ?? ""} className="mt-1 h-10 w-full rounded-xl border border-line bg-surface px-3" />
              <button className={buttonClass("primary", "sm", "mt-4 w-full")}>Use this location</button>
            </form>
          </details>

          <ThemeToggle />

          {me ? (
            <details className="group relative [&:not([open])>:not(summary)]:hidden">
              <summary className="flex size-10 cursor-pointer list-none items-center justify-center rounded-full bg-peacock text-sm font-bold text-white [&::-webkit-details-marker]:hidden" aria-label="Account menu">
                {(me.name ?? me.email).charAt(0).toUpperCase()}
              </summary>
              <div className={popover}>
                <p className="truncate font-semibold">{me.name ?? "Your account"}</p>
                <p className="truncate text-sm text-ink-2">{me.email}</p>
                <ul className="mt-3 space-y-0.5 text-[0.95rem]">
                  <MenuLink href="/account">Dashboard</MenuLink>
                  <MenuLink href="/account/profile">Profile &amp; security</MenuLink>
                  <MenuLink href="/account/requests">My requests</MenuLink>
                  <MenuLink href="/account/saved">Saved</MenuLink>
                  <MenuLink href="/account/alerts">Alerts</MenuLink>
                  <MenuLink href="/provider">{me.providerId || me.roles.some((r) => r !== "CONSUMER" && r !== "ADMIN") ? "Provider dashboard" : "List your business"}</MenuLink>
                  {me.roles.includes("ADMIN") ? <MenuLink href="/admin">Moderation</MenuLink> : null}
                </ul>
                <form action={logout} className="mt-3 border-t border-line pt-3">
                  <button className="w-full rounded-lg px-2 py-1.5 text-left text-[0.95rem] text-ink-2 hover:bg-surface-2 hover:text-ink">Sign out</button>
                </form>
              </div>
            </details>
          ) : (
            <Link href="/login" className={buttonClass("secondary", "sm", "ml-1 hidden sm:inline-flex")}>
              <UserRound className="size-4" aria-hidden />
              {t("nav.signIn")}
            </Link>
          )}

          <details className={`relative ${t.lang === "en" ? "xl:hidden" : "2xl:hidden"} [&:not([open])>:not(summary)]:hidden`}>
            <summary className="flex size-10 cursor-pointer list-none items-center justify-center rounded-full hover:bg-surface-2 [&::-webkit-details-marker]:hidden" aria-label="Open menu">
              <Menu className="size-5" aria-hidden />
            </summary>
            <nav aria-label="Mobile" className={popover}>
              <ul className="space-y-0.5">
                {NAV.map((n) => <MenuLink key={n.href} href={mh(n.href)}>{t(n.key)}</MenuLink>)}
                <MenuLink href={mh("/ai")}>Desi AI</MenuLink>
                {!me ? <MenuLink href="/login">{t("nav.signIn")}</MenuLink> : null}
              </ul>
              <LanguageSwitcher lang={t.lang} label={t("nav.language")} options={LANGS} className="mt-3 border-t border-line pt-3" />
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

function MenuLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="block rounded-lg px-2 py-1.5 hover:bg-surface-2">{children}</Link>
    </li>
  );
}

function TopLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="whitespace-nowrap rounded-full px-2.5 py-2 text-[0.95rem] font-medium text-ink-2 hover:bg-surface-2 hover:text-ink">
      {label}
    </Link>
  );
}
