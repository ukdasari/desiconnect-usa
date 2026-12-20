/** "$2", "$12.50", "$1,200". */
export function money(cents: number | null | undefined): string {
  const c = cents ?? 0;
  return `$${(c / 100).toLocaleString("en-US", { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
}

/** "Sat, Jan 9" or "Sat, Jan 9 – Sun, Jan 10" for YYYY-MM-DD dates. */
export function fmtDates(start: string, end?: string | null): string {
  const f = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
  return !end || end === start ? f(start) : `${f(start)} – ${f(end)}`;
}

export const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Query string for the shop's date range, e.g. "?start=2027-01-09&end=2027-01-10". */
export function datesQuery(start?: string, end?: string): string {
  const p = new URLSearchParams();
  if (isDate(start)) p.set("start", start);
  if (isDate(end)) p.set("end", end);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export const RENTAL_STATUS = {
  REQUESTED: { tone: "marigold", label: "Waiting for the shop" },
  CONFIRMED: { tone: "leaf", label: "Confirmed" },
  DECLINED: { tone: "kumkum", label: "Declined" },
  CANCELLED: { tone: "neutral", label: "Cancelled" },
  COMPLETED: { tone: "peacock", label: "Completed" },
} as const;

const ICON: Record<string, string> = { chairs: "🪑", tables: "🍽️", linens: "🧺", decor: "💐", stages: "🎭", stands: "🪧", lighting: "💡", "dj-sound": "🎧", tents: "⛺", other: "🎉" };
export const categoryIcon = (c: string) => ICON[c] ?? "🎉";
