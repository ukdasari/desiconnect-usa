-- Session revocation and email-ownership tracking.
ALTER TABLE "users" ADD COLUMN "emailVerifiedAt" TIMESTAMPTZ(3);
ALTER TABLE "users" ADD COLUMN "tokensValidAfter" TIMESTAMPTZ(3);
-- Existing accounts predate verification tracking; treat them as verified so nobody loses a password.
UPDATE "users" SET "emailVerifiedAt" = "createdAt" WHERE "emailVerifiedAt" IS NULL;
