-- CreateTable
CREATE TABLE "UserMagnet" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "originalTemplateId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "type" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserMagnet_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "UserMagnet" ADD CONSTRAINT "UserMagnet_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
