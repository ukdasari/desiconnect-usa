import Script from "next/script";

/**
 * Site analytics, off unless configured. Set either (or both) on the web service:
 * - PLAUSIBLE_DOMAIN=1stopdesi.com  → Plausible (cookie-free, no consent banner needed)
 * - GA_MEASUREMENT_ID=G-XXXXXXX     → Google Analytics 4
 * - CF_ANALYTICS_TOKEN=<token>      → Cloudflare Web Analytics (free, cookie-free, no consent banner needed)
 * Read at request time, so it can be switched on without rebuilding.
 */
export function Analytics() {
  const plausible = process.env.PLAUSIBLE_DOMAIN?.trim();
  const ga = process.env.GA_MEASUREMENT_ID?.trim();
  const cf = process.env.CF_ANALYTICS_TOKEN?.trim();
  if (!plausible && !ga && !cf) return null;
  return (
    <>
      {cf && /^[a-f0-9]{32}$/i.test(cf) ? (
        <Script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token: cf })} strategy="afterInteractive" />
      ) : null}
      {plausible ? <Script defer data-domain={plausible} src="https://plausible.io/js/script.outbound-links.js" strategy="afterInteractive" /> : null}
      {ga && /^G-[A-Z0-9]+$/.test(ga) ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}',{anonymize_ip:true});`}
          </Script>
        </>
      ) : null}
    </>
  );
}
