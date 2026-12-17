// Contact masking: customers and businesses talk through 1StopDesi, so neither side sees the
// other's email address or phone number. Emails, phone numbers and chat links typed into a
// request or a message are replaced before the message is stored and passed on.

export const CONTACT_HIDDEN = "[contact details hidden by 1StopDesi]";

const EMAIL_RE = /[A-Z0-9._%+-]+\s*(?:@|\(at\)|\[at\])\s*[A-Z0-9-]+(?:\s*(?:\.|\(dot\)|\[dot\])\s*[A-Z0-9-]+)*\s*(?:\.|\(dot\)|\[dot\])\s*[A-Z]{2,}/gi;
// 10+ digits, allowing spaces, dots, dashes, brackets and a leading +, e.g. (214) 555-0123, +91 98480 22338.
const PHONE_RE = /\+?\(?\d(?:[\s.\-()]*\d){9,}/g;
const CHAT_LINK_RE = /\b(?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com|t\.me|m\.me)\/\S*/gi;

/** Replaces email addresses, phone numbers and chat links in free text. */
export function maskContactInfo(text: string): string {
  return text.replace(CHAT_LINK_RE, CONTACT_HIDDEN).replace(EMAIL_RE, CONTACT_HIDDEN).replace(PHONE_RE, (m) => (m.replace(/\D/g, "").length >= 10 ? CONTACT_HIDDEN : m));
}

/** True when the text had contact details that were masked. */
export function hadContactInfo(original: string, masked: string): boolean {
  return original !== masked;
}

/** "Priya Sharma" → "Priya S." so a business sees who wrote, but not their full name. */
export function maskedName(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Customer";
  return parts.length === 1 ? parts[0]! : `${parts[0]} ${parts.at(-1)![0]!.toUpperCase()}.`;
}

/** How a business states a price. */
export const PRICE_UNITS = ["TOTAL", "HOUR", "DAY", "MONTH", "VISIT", "PERSON"] as const;
export type PriceUnit = (typeof PRICE_UNITS)[number];
export const PRICE_UNIT_LABEL: Record<PriceUnit, string> = { TOTAL: "total", HOUR: "per hour", DAY: "per day", MONTH: "per month", VISIT: "per visit", PERSON: "per person" };

/** When the customer needs the work done. */
export const REQUEST_TIMELINES = ["ASAP", "THIS_WEEK", "THIS_MONTH", "FLEXIBLE"] as const;
export type RequestTimeline = (typeof REQUEST_TIMELINES)[number];
export const REQUEST_TIMELINE_LABEL: Record<RequestTimeline, string> = { ASAP: "As soon as possible", THIS_WEEK: "This week", THIS_MONTH: "This month", FLEXIBLE: "Flexible" };

export function formatPrice(cents: number, unit: PriceUnit | null | undefined): string {
  const dollars = cents % 100 === 0 ? `$${(cents / 100).toLocaleString("en-US")}` : `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return `${dollars} ${PRICE_UNIT_LABEL[unit ?? "TOTAL"]}`;
}

/** A wa.me chat link for a business's opt-in WhatsApp number. US 10-digit numbers get the +1 country code. */
export function whatsappHref(number: string, text?: string): string | null {
  let digits = number.replace(/\D/g, "");
  if (digits.length === 10) digits = `1${digits}`;
  if (digits.length < 8 || digits.length > 15) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
