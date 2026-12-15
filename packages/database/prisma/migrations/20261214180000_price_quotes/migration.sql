-- Price quotes on requests, relayed through 1StopDesi (contact details stay private).
ALTER TABLE "inquiries" ADD COLUMN "timeline" TEXT;
ALTER TABLE "inquiries" ADD COLUMN "budget" TEXT;
ALTER TABLE "inquiry_messages" ADD COLUMN "amountCents" INTEGER;
ALTER TABLE "inquiry_messages" ADD COLUMN "priceUnit" TEXT;
