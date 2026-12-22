import type { Metadata, Viewport } from "next";
import type { PartnerAdDto } from "@desiconnect/contracts";
import { Analytics } from "@/components/analytics";
import { apiOrNull } from "@/lib/api";
import type { Partner } from "@/lib/partners";
import { SiteFooter } from "@/components/site-footer";
import { getLang, HTML_LANG } from "@/lib/i18n";
import { getMarket } from "@/lib/market";
import { PartnerRail } from "@/components/partner-rail";
import { SiteHeader } from "@/components/site-header";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { marketHref } from "@/lib/market-path";
import { getToken } from "@/lib/session";
import { ThemeProvider } from "@/components/theme";
import "./globals.css";

export const metadata: Metadata = {
  // Absolute links for the share image (app/opengraph-image.png) when the site is shared.
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  openGraph: { siteName: "1StopDesi", type: "website" },
  // Safari on iPhone shows its "Open in the App Store" banner for the live app.
  itunes: { appId: "6838508041" },
  title: { default: "1StopDesi — services, events, jobs and homes for the Desi community", template: "%s | 1StopDesi" },
  description:
    "Find trusted South Asian service providers, events, jobs and rentals across the USA, city by city. Contact providers, apply and RSVP in one place.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f5f4" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1a1c" },
  ],
};

/** Paid partner ads that are live (cached for 5 minutes; the panel still works if the API is down). */
async function partnerAds(market: string): Promise<Partner[]> {
  const ads = await apiOrNull<PartnerAdDto[]>("/partner-ads", { query: { market }, auth: false, revalidate: 300 }).then((r) => r?.data ?? []).catch(() => []);
  return ads.map((a) => ({ name: a.name, kind: "Partner", href: a.url, logo: a.logoUrl, tile: a.tileColor ?? undefined, market: a.market }));
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const market = await getMarket();
  const extra = await partnerAds(market.slug);
  const city = { slug: market.slug, name: market.name };
  const signedIn = Boolean(await getToken());
  return (
    <html lang={HTML_LANG[await getLang()]} suppressHydrationWarning>
      <body className="min-h-dvh pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <ThemeProvider>
          <SiteHeader />
          <div className="page-with-rail">
            <main id="main" className="min-w-0 xl:flex-1">{children}</main>
            <PartnerRail variant="rail" extra={extra} market={city} />
          </div>
          <PartnerRail variant="strip" extra={extra} market={city} />
          <SiteFooter />
          <MobileTabBar home={marketHref(market, "/")} signedIn={signedIn} />
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
