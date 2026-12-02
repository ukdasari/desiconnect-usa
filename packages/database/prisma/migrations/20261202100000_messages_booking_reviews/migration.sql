-- AlterTable
ALTER TABLE "inquiries" ADD COLUMN     "reviewPromptedAt" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "appointments" ADD COLUMN     "phone" TEXT,
ADD COLUMN     "reviewPromptedAt" TIMESTAMPTZ(3),
ADD COLUMN     "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "provider_profiles" ADD COLUMN     "bookingEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "bookingHours" JSONB,
ADD COLUMN     "slotMinutes" INTEGER NOT NULL DEFAULT 30;

-- CreateTable
CREATE TABLE "inquiry_messages" (
    "id" UUID NOT NULL,
    "inquiryId" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inquiry_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "appointments_requesterId_startsAt_idx" ON "appointments"("requesterId", "startsAt");

-- CreateIndex
CREATE INDEX "inquiry_messages_inquiryId_createdAt_idx" ON "inquiry_messages"("inquiryId", "createdAt");

-- AddForeignKey
ALTER TABLE "inquiry_messages" ADD CONSTRAINT "inquiry_messages_inquiryId_fkey" FOREIGN KEY ("inquiryId") REFERENCES "inquiries"("id") ON DELETE CASCADE ON UPDATE CASCADE;
