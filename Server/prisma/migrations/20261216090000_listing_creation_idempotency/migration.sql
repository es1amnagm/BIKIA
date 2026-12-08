CREATE TYPE "ListingCreationStatus" AS ENUM ('PROCESSING', 'COMPLETED', 'FAILED');

ALTER TABLE "Listing"
ADD COLUMN "idempotencyKey" TEXT;

CREATE UNIQUE INDEX "Listing_createdById_idempotencyKey_key"
ON "Listing"("createdById", "idempotencyKey");

CREATE TABLE "ListingCreationOperation" (
    "id" UUID NOT NULL,
    "sellerId" UUID NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "status" "ListingCreationStatus" NOT NULL DEFAULT 'PROCESSING',
    "listingId" UUID,
    "failureMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ListingCreationOperation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ListingCreationOperation_sellerId_idempotencyKey_key"
ON "ListingCreationOperation"("sellerId", "idempotencyKey");

CREATE UNIQUE INDEX "ListingCreationOperation_listingId_key"
ON "ListingCreationOperation"("listingId");

CREATE INDEX "ListingCreationOperation_status_updatedAt_idx"
ON "ListingCreationOperation"("status", "updatedAt");

ALTER TABLE "ListingCreationOperation"
ADD CONSTRAINT "ListingCreationOperation_sellerId_fkey"
FOREIGN KEY ("sellerId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
