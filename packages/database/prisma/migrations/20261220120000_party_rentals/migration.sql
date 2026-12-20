-- Party Rentals: businesses rent out items and packages; customers request dates; the business confirms.
CREATE TYPE "RentalRequestStatus" AS ENUM ('REQUESTED', 'CONFIRMED', 'DECLINED', 'CANCELLED', 'COMPLETED');

ALTER TABLE "provider_profiles"
  ADD COLUMN "rentalsEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "rentalPickup" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "rentalDelivery" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "rentalDeliveryFeeCents" INTEGER,
  ADD COLUMN "rentalMinOrderCents" INTEGER,
  ADD COLUMN "rentalLeadDays" INTEGER NOT NULL DEFAULT 2,
  ADD COLUMN "rentalPickupArea" TEXT,
  ADD COLUMN "rentalNotes" TEXT,
  ADD COLUMN "rentalMarket" TEXT NOT NULL DEFAULT 'dfw';

CREATE TABLE "rental_items" (
  "id" UUID NOT NULL,
  "providerId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "category" TEXT NOT NULL,
  "priceCents" INTEGER NOT NULL,
  "depositCents" INTEGER,
  "quantity" INTEGER NOT NULL,
  "photoKey" TEXT,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "rental_items_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "rental_items_providerId_active_idx" ON "rental_items"("providerId", "active");
CREATE INDEX "rental_items_category_idx" ON "rental_items"("category");

CREATE TABLE "rental_packages" (
  "id" UUID NOT NULL,
  "providerId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "priceCents" INTEGER NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "rental_packages_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "rental_packages_providerId_active_idx" ON "rental_packages"("providerId", "active");

CREATE TABLE "rental_package_items" (
  "packageId" UUID NOT NULL,
  "itemId" UUID NOT NULL,
  "quantity" INTEGER NOT NULL,
  CONSTRAINT "rental_package_items_pkey" PRIMARY KEY ("packageId", "itemId")
);

CREATE TABLE "rental_requests" (
  "id" UUID NOT NULL,
  "providerId" UUID NOT NULL,
  "requesterId" UUID NOT NULL,
  "startDate" DATE NOT NULL,
  "endDate" DATE NOT NULL,
  "fulfillment" TEXT NOT NULL,
  "address" TEXT,
  "eventType" TEXT,
  "notes" TEXT,
  "phone" TEXT,
  "status" "RentalRequestStatus" NOT NULL DEFAULT 'REQUESTED',
  "subtotalCents" INTEGER NOT NULL,
  "deliveryFeeCents" INTEGER NOT NULL DEFAULT 0,
  "totalCents" INTEGER NOT NULL,
  "sellerNote" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "rental_requests_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "rental_requests_providerId_startDate_idx" ON "rental_requests"("providerId", "startDate");
CREATE INDEX "rental_requests_requesterId_createdAt_idx" ON "rental_requests"("requesterId", "createdAt");

CREATE TABLE "rental_request_lines" (
  "id" UUID NOT NULL,
  "requestId" UUID NOT NULL,
  "itemId" UUID,
  "packageId" UUID,
  "name" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "unitPricePerDayCents" INTEGER NOT NULL,
  "lineTotalCents" INTEGER NOT NULL,
  CONSTRAINT "rental_request_lines_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "rental_request_lines_requestId_idx" ON "rental_request_lines"("requestId");

ALTER TABLE "rental_items" ADD CONSTRAINT "rental_items_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "provider_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "rental_packages" ADD CONSTRAINT "rental_packages_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "provider_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "rental_package_items" ADD CONSTRAINT "rental_package_items_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "rental_packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rental_package_items" ADD CONSTRAINT "rental_package_items_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "rental_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "rental_requests" ADD CONSTRAINT "rental_requests_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "provider_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "rental_requests" ADD CONSTRAINT "rental_requests_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "rental_request_lines" ADD CONSTRAINT "rental_request_lines_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "rental_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rental_request_lines" ADD CONSTRAINT "rental_request_lines_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "rental_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "rental_request_lines" ADD CONSTRAINT "rental_request_lines_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "rental_packages"("id") ON DELETE SET NULL ON UPDATE CASCADE;
