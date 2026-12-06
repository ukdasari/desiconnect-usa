import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_MARKET, LEGACY_MARKET_PATHS, marketByPath, marketForLocation, type Market } from "@desiconnect/contracts";
import { isMarketable } from "@/lib/market-path";
import { AUTH_MODE, client, COOKIES, oidcConfig, sessionCookies, toTokenSet } from "@/lib/oidc";

const LOCATION_COOKIE = "dc_loc";

const isPrefetch = (h: Headers) => !!(h.get("next-router-prefetch") || h.get("purpose") === "prefetch" || h.get("sec-purpose")?.includes("prefetch"));

/** The market named by the first path segment (/nj, /nj/restaurants), and the rest of the path. */
function marketPath(pathname: string): { market: Market; rest: string } | null {
  const m = /^\/([a-z-]+)(\/.*)?$/.exec(pathname);
  const market = m ? marketByPath(m[1]) : undefined;
  if (!market) return null;
  const rest = m![2] && m![2] !== "/" ? m![2].replace(/\/$/, "") : "";
  if (rest && !isMarketable(rest)) return null;
  return { market, rest };
}

/** The market of the visitor's saved area. */
function savedMarket(request: NextRequest): Market {
  try {
    const saved = JSON.parse(request.cookies.get(LOCATION_COOKIE)?.value ?? "null") as { city?: string; state?: string } | null;
    return saved?.city || saved?.state ? marketForLocation(saved.city, saved.state) : DEFAULT_MARKET;
  } catch {
    return DEFAULT_MARKET;
  }
}

/** Visiting a market's pages (/nj, /nj/restaurants, /dfw) makes that market the visitor's area, unless they already picked a town in it. */
function marketLocation(request: NextRequest, market: Market): string | null {
  // Only a real visit changes the area, never a background prefetch of a link to the page.
  if (isPrefetch(request.headers)) return null;
  try {
    const saved = JSON.parse(request.cookies.get(LOCATION_COOKIE)?.value ?? "null") as { city?: string; state?: string } | null;
    if (saved?.city && marketForLocation(saved.city, saved.state).slug === market.slug && saved.state === market.state) return null;
  } catch {
    // replace an unreadable cookie
  }
  return JSON.stringify({ city: market.center.city, state: market.state, label: market.name });
}

const PRIVATE = [/^\/account(\/|$)/, /^\/provider(\/|$)/, /^\/admin(\/|$)/, /^\/listings\/[^/]+\/(apply|claim)$/];
const REFRESH_SKEW_SECONDS = 60;

/**
 * Runs before pages and server actions.
 * 1. OIDC mode: refreshes the access token shortly before it expires, so server components always send a valid
 *    bearer to the API. The new cookies are applied to this request and returned to the browser.
 * 2. Redirects signed-out visitors away from private areas. (This only checks for a session; the API verifies the
 *    token and enforces roles and ownership on every request.)
 */
export async function proxy(request: NextRequest) {
  let refreshed: ReturnType<typeof sessionCookies> | null = null;
  let signedOut = false;

  if (AUTH_MODE === "oidc" && request.cookies.has(COOKIES.session)) {
    const exp = Number(request.cookies.get(COOKIES.expires)?.value ?? 0);
    if (!exp || exp - REFRESH_SKEW_SECONDS < Date.now() / 1000) {
      const refreshToken = request.cookies.get(COOKIES.refresh)?.value;
      if (refreshToken) {
        try {
          const tokens = await client.refreshTokenGrant(await oidcConfig(), refreshToken);
          refreshed = sessionCookies(toTokenSet(tokens, { refreshToken, idToken: request.cookies.get(COOKIES.idToken)?.value }));
        } catch {
          signedOut = true; // refresh token revoked or expired
        }
      } else {
        signedOut = true;
      }
    }
  }

  // Make the new state visible to the page rendering for this same request.
  if (refreshed) for (const [name, value] of refreshed) request.cookies.set(name, value);
  if (signedOut) for (const name of [COOKIES.session, COOKIES.refresh, COOKIES.expires, COOKIES.idToken]) request.cookies.delete(name);

  const { pathname, search } = request.nextUrl;
  // Old market addresses: /dallas and /dallas/... now live at /dfw.
  const legacy = /^\/([a-z-]+)(\/.*)?$/.exec(pathname);
  if (legacy && LEGACY_MARKET_PATHS[legacy[1]!]) {
    return NextResponse.redirect(new URL(`/${LEGACY_MARKET_PATHS[legacy[1]!]}${legacy[2] ?? ""}${search}`, request.url), 308);
  }
  const inMarket = marketPath(pathname);
  const area = inMarket ? marketLocation(request, inMarket.market) : null;
  if (area) request.cookies.set(LOCATION_COOKIE, area);

  // A New Jersey visitor opening /restaurants (or any public page) goes to /nj/restaurants; DFW keeps plain addresses.
  if (!inMarket && request.method === "GET" && isMarketable(pathname)) {
    const m = savedMarket(request);
    if (m.slug !== DEFAULT_MARKET.slug) {
      const tail = pathname === "/" ? "" : pathname.replace(/\/$/, "");
      return NextResponse.redirect(new URL(`/${m.path}${tail}${search}`, request.url));
    }
  }

  const isPrivate = PRIVATE.some((re) => re.test(request.nextUrl.pathname));
  const hasSession = request.cookies.has(COOKIES.session);
  const res = isPrivate && !hasSession
    ? NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`, request.url))
    : inMarket?.rest
      ? // /nj/restaurants renders the shared /restaurants page for that market; the address stays /nj/restaurants.
        NextResponse.rewrite(new URL(`${inMarket.rest}${search}`, request.url), { request: { headers: request.headers } })
      : NextResponse.next({ request: { headers: request.headers } });

  if (refreshed) for (const [name, value, opts] of refreshed) res.cookies.set(name, value, opts);
  if (signedOut) for (const name of [COOKIES.session, COOKIES.refresh, COOKIES.expires, COOKIES.idToken]) res.cookies.delete(name);
  if (area) res.cookies.set(LOCATION_COOKIE, area, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  return res;
}

export const config = {
  // Everything except static assets, images and the OIDC endpoints themselves.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|auth/|api/resume).*)"],
};
