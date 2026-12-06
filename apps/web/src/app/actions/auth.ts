"use server";

import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import type { SessionDto } from "@desiconnect/contracts";
import { api } from "@/lib/api";
import { fromError, formValues, str, type ActionState } from "@/lib/action-state";
import { AUTH_MODE, client, COOKIES, oidcConfig, settings } from "@/lib/oidc";
import { clearSession, LOCATION_COOKIE, setSession } from "@/lib/session";
import { DEFAULT_MARKET, marketByPath, marketForLocation } from "@desiconnect/contracts";
import { marketHref } from "@/lib/market-path";

/** Only allow same-site relative redirects after sign-in. */
function safeNext(value: string | undefined) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/account";
}

export async function login(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let session: SessionDto;
  try {
    session = (await api<SessionDto>("/auth/login", { method: "POST", auth: false, body: { email: str(fd, "email") ?? "", password: fd.get("password") ?? "" } })).data;
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  await setSession(session.token, session.expiresAt);
  redirect(safeNext(str(fd, "next")));
}

export async function register(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (fd.get("terms") !== "on") {
    return { ok: false, message: "Agree to the terms and privacy policy to create an account.", fieldErrors: { terms: ["Required"] }, values: formValues(fd) };
  }
  let session: SessionDto;
  try {
    session = (
      await api<SessionDto>("/auth/register", {
        method: "POST",
        auth: false,
        body: { name: str(fd, "name") ?? "", email: str(fd, "email") ?? "", password: fd.get("password") ?? "" },
      })
    ).data;
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  await setSession(session.token, session.expiresAt);
  // New members land on their dashboard with a welcome, unless they were on their way somewhere.
  const next = str(fd, "next");
  redirect(next && next !== "/account" ? safeNext(next) : "/account?welcome=1");
}

/** "Email me a sign-in link": works for new accounts, existing ones and forgotten passwords. */
export async function requestEmailLink(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd, "email") ?? "";
  const next = str(fd, "next");
  try {
    await api("/auth/email-link", { method: "POST", auth: false, body: { email, next: next && safeNext(next) === next ? next : undefined } });
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  return { ok: true, message: `Check your inbox. We sent a sign-in link to ${email.toLowerCase()}. It works once and expires in 20 minutes.`, values: { email } };
}

/** The "Continue" button on /auth/email. A click (not the page load) uses the link, so email scanners can't burn it. */
export async function verifyEmailLink(fd: FormData) {
  let result: SessionDto & { next: string | null; created: boolean };
  try {
    result = (await api<SessionDto & { next: string | null; created: boolean }>("/auth/email-link/verify", { method: "POST", auth: false, body: { token: str(fd, "token") ?? "" } })).data;
  } catch {
    redirect("/login?error=link_expired");
  }
  await setSession(result.token, result.expiresAt);
  redirect(result.created ? "/account?welcome=1" : safeNext(result.next ?? undefined));
}

export async function logout() {
  const jar = await cookies();
  const idToken = jar.get(COOKIES.idToken)?.value;
  await clearSession();
  if (AUTH_MODE === "oidc") {
    // RP-initiated logout so the provider session ends too; falls back to a local sign-out.
    let target: string | null = null;
    try {
      const config = await oidcConfig();
      const params: Record<string, string> = { post_logout_redirect_uri: settings().appUrl, client_id: settings().clientId };
      if (idToken) params.id_token_hint = idToken;
      target = client.buildEndSessionUrl(config, params).toString();
    } catch {
      target = null;
    }
    if (target) redirect(target);
  }
  redirect("/");
}

/** Saves the visitor's location choice (city/state or ZIP) in a cookie used to pre-fill searches. */
export async function setLocation(fd: FormData) {
  const zip = str(fd, "zip");
  const [city, state] = (str(fd, "place") ?? "").split("|");
  const value =
    zip && /^\d{5}$/.test(zip)
      ? { zip, label: `ZIP ${zip}` }
      : city && state
        ? { city, state, label: `${city}, ${state}` }
        : null;
  const jar = await cookies();
  if (value) jar.set(LOCATION_COOKIE, JSON.stringify(value), { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  else jar.delete(LOCATION_COOKIE);
  let back = str(fd, "back");
  if (!back) {
    const referer = (await headers()).get("referer");
    try {
      back = referer ? new URL(referer).pathname : undefined;
    } catch {
      back = undefined;
    }
  }
  // Same page, at the address for the newly chosen city (/nj/restaurants -> /restaurants after picking Plano).
  const safe = back && back.startsWith("/") && !back.startsWith("//") ? back : "/";
  const m = value && "city" in value ? marketForLocation(value.city, value.state) : DEFAULT_MARKET;
  const prefixed = /^\/([a-z-]+)(\/.*)?$/.exec(safe);
  const inMarket = prefixed && marketByPath(prefixed[1]);
  const target = inMarket ? (prefixed![2] ? marketHref(m, prefixed![2]) : `/${m.path}`) : safe === "/" ? "/" : marketHref(m, safe);
  redirect(target);
}

export async function setLanguage(fd: FormData) {
  const lang = str(fd, "lang");
  const jar = await cookies();
  if (lang === "te" || lang === "hi") jar.set("lang", lang, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  else jar.delete("lang");
  const referer = (await headers()).get("referer");
  let back = "/";
  try {
    if (referer) {
      const u = new URL(referer);
      back = `${u.pathname}${u.search}`;
    }
  } catch {
    // keep "/"
  }
  redirect(safeNext(back));
}
