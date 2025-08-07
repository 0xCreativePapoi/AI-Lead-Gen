-- AlterTable
ALTER TABLE "Magnet" ADD COLUMN     "isPublic" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "publishData" JSONB,
ADD COLUMN     "publishedAt" TIMESTAMP(3);
