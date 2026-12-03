/** Small time-zone helpers (no library), honoring daylight saving. Bookings use the business's state time zone; Central is the default. */
export const BOOKING_TZ = "America/Chicago";

/** Offset in minutes of `tz` from UTC at the given instant (e.g. -300 for CDT). */
export function tzOffsetMinutes(instant: Date, tz = BOOKING_TZ): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
    .formatToParts(instant)
    .reduce<Record<string, string>>((acc, p) => ((acc[p.type] = p.value), acc), {});
  const asUtc = Date.UTC(+parts.year!, +parts.month! - 1, +parts.day!, +parts.hour!, +parts.minute!, +parts.second!);
  return Math.round((asUtc - instant.getTime()) / 60_000);
}

/** The UTC instant for a wall-clock date and time in `tz`, e.g. ("2026-12-05", "09:30"). */
export function zonedToUtc(date: string, time: string, tz = BOOKING_TZ): Date {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const [hh, mm] = time.split(":").map(Number) as [number, number];
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const first = guess - tzOffsetMinutes(new Date(guess), tz) * 60_000;
  // Second pass settles the answer across a daylight-saving change.
  return new Date(guess - tzOffsetMinutes(new Date(first), tz) * 60_000);
}

/** Calendar date (YYYY-MM-DD) and weekday key in `tz` for an instant. */
export function zonedDate(instant: Date, tz = BOOKING_TZ): { date: string; weekday: "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun" } {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short" });
  const p = f.formatToParts(instant).reduce<Record<string, string>>((acc, x) => ((acc[x.type] = x.value), acc), {});
  return { date: `${p.year}-${p.month}-${p.day}`, weekday: p.weekday!.toLowerCase().slice(0, 3) as "mon" };
}

export const addDays = (date: string, n: number) => {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
