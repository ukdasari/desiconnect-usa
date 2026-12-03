import { DEFAULT_MARKET, marketByPath, type Market } from "@desiconnect/contracts";

/**
 * Every public page has a per-market address: /nj/restaurants, /nj/listings/<slug>, /nj/search. Outside the default
 * market (DFW) the plain address redirects there. Signed-in areas, sign-in, checkout and files keep one address.
 * Shared by the proxy (routing) and by links (so they point straight at the right address).
 */
const UNSCOPED = /^\/(account|provider|admin|auth|api|login|register|checkout|partner-logo|unsubscribe|goodbye|data-deletion|_next|monitoring)(\/|$)/;

export function isMarketable(path: string): boolean {
  // "/" is the city chooser, the same for everyone.
  return path !== "/" && !UNSCOPED.test(path) && !/\.[a-z0-9]+$/i.test(path) && !marketByPath(path.split("/")[1]);
}

/** A link for the visitor's market: "/restaurants" becomes "/nj/restaurants" in New Jersey; DFW keeps it as is. */
export function marketHref(m: Market, href: string): string {
  if (m.slug === DEFAULT_MARKET.slug || !href.startsWith("/") || href.startsWith("//")) return href;
  const path = href.split(/[?#]/)[0]!;
  if (!isMarketable(path)) return href;
  return `/${m.path}${href === "/" ? "" : href.startsWith("/?") ? href.slice(1) : href}`;
}
