/**
 * Where to send someone after sign-in. Only paths on this site are allowed: "/\evil.com", "/%5Cevil.com",
 * "//evil.com" and "https://evil.com" all fall back, because browsers treat backslashes like slashes.
 */
export function safeNext(value: string | null | undefined, fallback = "/account"): string {
  if (!value || typeof value !== "string" || value.length > 2048) return fallback;
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return fallback;
  }
  const hasControl = [...decoded].some((c) => c.charCodeAt(0) < 0x20 || c.charCodeAt(0) === 0x7f);
  if (!value.startsWith("/") || decoded.includes("\\") || hasControl || decoded.startsWith("//")) return fallback;
  try {
    const base = "https://1stopdesi.invalid";
    const url = new URL(value, base);
    if (url.origin !== base) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
