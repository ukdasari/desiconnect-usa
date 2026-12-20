-- Buy, sell & free: member classifieds with private buyer/seller messages.
ALTER TYPE "ReportTargetType" ADD VALUE IF NOT EXISTS 'MARKET_POST';

CREATE TYPE "MarketPostStatus" AS ENUM ('ACTIVE', 'SOLD', 'REMOVED', 'EXPIRED');

CREATE TABLE "market_posts" (
    "id" UUID NOT NULL,
    "sellerId" UUID NOT NULL,
    "market" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "condition" TEXT NOT NULL DEFAULT 'GOOD',
    "free" BOOLEAN NOT NULL DEFAULT false,
    "priceCents" INTEGER,
    "negotiable" BOOLEAN NOT NULL DEFAULT false,
    "area" TEXT NOT NULL,
    "pickupOnly" BOOLEAN NOT NULL DEFAULT true,
    "status" "MarketPostStatus" NOT NULL DEFAULT 'ACTIVE',
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "market_posts_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "market_posts_market_status_createdAt_idx" ON "market_posts"("market", "status", "createdAt");
CREATE INDEX "market_posts_sellerId_idx" ON "market_posts"("sellerId");
ALTER TABLE "market_posts" ADD CONSTRAINT "market_posts_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "market_photos" (
    "id" UUID NOT NULL,
    "postId" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "market_photos_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "market_photos_postId_idx" ON "market_photos"("postId");
ALTER TABLE "market_photos" ADD CONSTRAINT "market_photos_postId_fkey" FOREIGN KEY ("postId") REFERENCES "market_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "market_threads" (
    "id" UUID NOT NULL,
    "postId" UUID NOT NULL,
    "buyerId" UUID NOT NULL,
    "lastAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "buyerReadAt" TIMESTAMPTZ(3),
    "sellerReadAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "market_threads_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "market_threads_postId_buyerId_key" ON "market_threads"("postId", "buyerId");
CREATE INDEX "market_threads_buyerId_lastAt_idx" ON "market_threads"("buyerId", "lastAt");
ALTER TABLE "market_threads" ADD CONSTRAINT "market_threads_postId_fkey" FOREIGN KEY ("postId") REFERENCES "market_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "market_threads" ADD CONSTRAINT "market_threads_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "market_messages" (
    "id" UUID NOT NULL,
    "threadId" UUID NOT NULL,
    "senderId" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "market_messages_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "market_messages_threadId_createdAt_idx" ON "market_messages"("threadId", "createdAt");
ALTER TABLE "market_messages" ADD CONSTRAINT "market_messages_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "market_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "market_messages" ADD CONSTRAINT "market_messages_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
