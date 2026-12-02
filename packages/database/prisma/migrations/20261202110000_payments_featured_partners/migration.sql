-- CreateEnum
CREATE TYPE "PaymentKind" AS ENUM ('FEATURED_LISTING', 'EVENT_TICKETS', 'PARTNER_AD');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PAID', 'CANCELLED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "PartnerAdStatus" AS ENUM ('AWAITING_PAYMENT', 'IN_REVIEW', 'ACTIVE', 'REJECTED', 'EXPIRED');

-- AlterEnum
ALTER TYPE "AttachmentPurpose" ADD VALUE 'PARTNER_LOGO';

-- AlterTable
ALTER TABLE "event_registrations" ADD COLUMN     "paidCents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "paymentId" UUID;

-- AlterTable
ALTER TABLE "events" ADD COLUMN     "ticketPriceCents" INTEGER,
ADD COLUMN     "ticketsEnabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "listings" ADD COLUMN     "featuredUntil" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "kind" "PaymentKind" NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "amountCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'usd',
    "description" TEXT NOT NULL,
    "metadata" JSONB NOT NULL,
    "stripeSessionId" TEXT,
    "stripePaymentId" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paidAt" TIMESTAMPTZ(3),

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "partner_ads" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "logoKey" TEXT NOT NULL,
    "tileColor" TEXT,
    "status" "PartnerAdStatus" NOT NULL DEFAULT 'AWAITING_PAYMENT',
    "months" INTEGER NOT NULL DEFAULT 1,
    "startsAt" TIMESTAMPTZ(3),
    "endsAt" TIMESTAMPTZ(3),
    "reviewNote" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "partner_ads_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "payments_stripeSessionId_key" ON "payments"("stripeSessionId");

-- CreateIndex
CREATE INDEX "payments_userId_createdAt_idx" ON "payments"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "payments_kind_status_idx" ON "payments"("kind", "status");

-- CreateIndex
CREATE INDEX "partner_ads_status_endsAt_idx" ON "partner_ads"("status", "endsAt");
