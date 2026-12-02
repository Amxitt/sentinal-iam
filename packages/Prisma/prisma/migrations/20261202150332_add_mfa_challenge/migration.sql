-- CreateTable
CREATE TABLE "MFAChallenge" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "accessRequestId" UUID NOT NULL,
    "otpHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MFAChallenge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MFAChallenge_userId_idx" ON "MFAChallenge"("userId");

-- CreateIndex
CREATE INDEX "MFAChallenge_accessRequestId_idx" ON "MFAChallenge"("accessRequestId");

-- CreateIndex
CREATE INDEX "MFAChallenge_expiresAt_idx" ON "MFAChallenge"("expiresAt");

-- AddForeignKey
ALTER TABLE "MFAChallenge" ADD CONSTRAINT "MFAChallenge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MFAChallenge" ADD CONSTRAINT "MFAChallenge_accessRequestId_fkey" FOREIGN KEY ("accessRequestId") REFERENCES "AccessRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
