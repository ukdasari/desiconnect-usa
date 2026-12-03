import type { Metadata, Viewport } from "next";
import type { PartnerAdDto } from "@desiconnect/contracts";
import { Analytics } from "@/components/analytics";
import { apiOrNull } from "@/lib/api";
import type { Partner } from "@/lib/partners";
import { SiteFooter } from "@/components/site-footer";
import { getLang, HTML_LANG } from "@/lib/i18n";
import { PartnerRail } from "@/components/partner-rail";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme";
import "./globals.css";

export const metadata: Metadata = {
  // Absolute links for the share image (app/opengraph-image.png) when the site is shared.
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  openGraph: { siteName: "1StopDesi", type: "website" },
  title: { default: "1StopDesi — services, events, jobs and homes for the Desi community", template: "%s | 1StopDesi" },
  description:
    "Find trusted South Asian service providers, events, jobs and rentals across the USA, live in Dallas–Fort Worth and New Jersey. Contact providers, apply and RSVP in one place.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f5f4" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1a1c" },
  ],
};

/** Paid partner ads that are live (cached for 5 minutes; the panel still works if the API is down). */
async function partnerAds(): Promise<Partner[]> {
  const ads = await apiOrNull<PartnerAdDto[]>("/partner-ads", { auth: false, revalidate: 300 }).then((r) => r?.data ?? []).catch(() => []);
  return ads.map((a) => ({ name: a.name, kind: "Partner", href: a.url, logo: a.logoUrl, tile: a.tileColor ?? undefined }));
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const extra = await partnerAds();
  return (
    <html lang={HTML_LANG[await getLang()]} suppressHydrationWarning>
      <body className="min-h-dvh">
        <ThemeProvider>
          <SiteHeader />
          <div className="page-with-rail">
            <main id="main" className="min-w-0 xl:flex-1">{children}</main>
            <PartnerRail variant="rail" extra={extra} />
          </div>
          <PartnerRail variant="strip" extra={extra} />
          <SiteFooter />
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
