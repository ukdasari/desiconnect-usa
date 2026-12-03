import { marketForLocation, type Market } from "@desiconnect/contracts";
import { getLocation } from "./session";

/** The market for the visitor's saved area (DFW when they haven't picked one). */
export async function getMarket(): Promise<Market> {
  const loc = await getLocation();
  return marketForLocation(loc.city, loc.state);
}

/** Search query fields covering a whole market (its center and radius). */
export function marketQuery(m: Market) {
  return { city: m.center.city, state: m.state, radiusMiles: m.radiusMiles };
}
