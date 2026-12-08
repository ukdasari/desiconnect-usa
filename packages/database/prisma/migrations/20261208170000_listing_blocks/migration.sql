-- Members can block a single unclaimed listing.
CREATE TABLE "listing_blocks" (
    "userId" UUID NOT NULL,
    "listingId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "listing_blocks_pkey" PRIMARY KEY ("userId","listingId")
);
CREATE INDEX "listing_blocks_listingId_idx" ON "listing_blocks"("listingId");
ALTER TABLE "listing_blocks" ADD CONSTRAINT "listing_blocks_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "listing_blocks" ADD CONSTRAINT "listing_blocks_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
