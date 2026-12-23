import type { MarketPostDto } from "@desiconnect/contracts";
import { API_URL } from "./api";

/** Posts carry web paths (/market-photo/<id>); the app loads the same photo straight from the API. */
export function marketPhotoId(url: string): string {
  return url.split("/").pop() ?? "";
}

export function marketPhotoUri(url: string): string {
  return `${API_URL}/marketplace/photos/${marketPhotoId(url)}`;
}

export function marketPrice(p: Pick<MarketPostDto, "free" | "priceCents" | "negotiable">): string {
  if (p.free) return "Free";
  if (p.priceCents == null) return "";
  const dollars = p.priceCents / 100;
  const text = `$${dollars.toLocaleString("en-US", { maximumFractionDigits: dollars % 1 ? 2 : 0, minimumFractionDigits: dollars % 1 ? 2 : 0 })}`;
  return p.negotiable ? `${text} · OBO` : text;
}

export function rentalPhotoUri(url: string): string {
  return `${API_URL}/rentals/items/${url.split("/").pop() ?? ""}/photo`;
}

export const usd = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { maximumFractionDigits: cents % 100 ? 2 : 0, minimumFractionDigits: cents % 100 ? 2 : 0 })}`;

/** YYYY-MM-DD in the device's local time. */
export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return isoDay(new Date(y!, m! - 1, d! + n));
}

export function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, m! - 1, d!).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}
