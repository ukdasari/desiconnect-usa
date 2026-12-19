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
  if (!value.startsWith("/") || /[\\\u0000-\u001f\u007f]/.test(decoded) || decoded.startsWith("//")) return fallback;
  try {
    const base = "https://1stopdesi.invalid";
    const url = new URL(value, base);
    if (url.origin !== base) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
