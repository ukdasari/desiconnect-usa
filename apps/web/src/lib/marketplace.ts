import { MARKET_CONDITIONS, type MarketPostDto } from "@desiconnect/contracts";
import { money } from "./rentals";

export const priceLabel = (p: Pick<MarketPostDto, "free" | "priceCents">) => (p.free ? "Free" : p.priceCents != null ? money(p.priceCents) : "");
export const conditionLabel = (c: string) => MARKET_CONDITIONS.find((x) => x.value === c)?.label ?? c;
export const POST_STATUS = {
  ACTIVE: { tone: "leaf", label: "Up for grabs" },
  SOLD: { tone: "neutral", label: "Sold" },
  EXPIRED: { tone: "marigold", label: "Expired" },
  REMOVED: { tone: "kumkum", label: "Taken down" },
} as const;
