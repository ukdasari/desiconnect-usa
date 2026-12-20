-- Wedding & event services a business offers (one profile shows under each).
ALTER TABLE "provider_profiles" ADD COLUMN "services" TEXT[] DEFAULT ARRAY[]::TEXT[];
UPDATE "provider_profiles" SET "services" = ARRAY[]::TEXT[] WHERE "services" IS NULL;
ALTER TABLE "provider_profiles" ALTER COLUMN "services" SET NOT NULL;
CREATE INDEX "provider_profiles_services_idx" ON "provider_profiles" USING GIN ("services");
