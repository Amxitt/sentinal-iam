-- AlterTable
ALTER TABLE "BlockchainAnchor" ADD COLUMN     "batchId" UUID,
ADD COLUMN     "leafIndex" INTEGER;

-- CreateTable
CREATE TABLE "MerkleBatch" (
    "id" UUID NOT NULL,
    "merkleRoot" TEXT NOT NULL,
    "network" TEXT NOT NULL DEFAULT 'LOCAL',
    "status" "AnchorStatus" NOT NULL DEFAULT 'PENDING',
    "transactionHash" TEXT,
    "blockNumber" BIGINT,
    "eventCount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "anchoredAt" TIMESTAMP(3),

    CONSTRAINT "MerkleBatch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MerkleBatch_merkleRoot_key" ON "MerkleBatch"("merkleRoot");

-- AddForeignKey
ALTER TABLE "BlockchainAnchor" ADD CONSTRAINT "BlockchainAnchor_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "MerkleBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
