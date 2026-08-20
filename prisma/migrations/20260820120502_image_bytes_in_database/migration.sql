-- AlterTable
ALTER TABLE "ProfilePhoto" ADD COLUMN     "blurData" BYTEA,
ADD COLUMN     "bytes" INTEGER,
ADD COLUMN     "data" BYTEA,
ADD COLUMN     "mime" TEXT;

-- AlterTable
ALTER TABLE "ListingImage" ADD COLUMN     "bytes" INTEGER,
ADD COLUMN     "data" BYTEA,
ADD COLUMN     "mime" TEXT;

