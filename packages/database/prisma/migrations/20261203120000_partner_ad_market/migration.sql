-- Sponsor tiles belong to a market (city): existing tiles stay on Dallas–Fort Worth.
ALTER TABLE "partner_ads" ADD COLUMN "market" TEXT NOT NULL DEFAULT 'dfw';
CREATE INDEX "partner_ads_market_status_idx" ON "partner_ads"("market", "status");
