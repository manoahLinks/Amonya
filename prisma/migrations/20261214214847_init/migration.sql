-- CreateEnum
CREATE TYPE "Category" AS ENUM ('MR', 'MISS');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'PAID', 'FAILED');

-- CreateTable
CREATE TABLE "Contestant" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "Category" NOT NULL,
    "number" INTEGER NOT NULL,
    "bio" TEXT NOT NULL DEFAULT '',
    "votes" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "hasPhoto" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Contestant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContestantPhoto" (
    "contestantId" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "mimeType" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContestantPhoto_pkey" PRIMARY KEY ("contestantId")
);

-- CreateTable
CREATE TABLE "VoteOrder" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "contestantId" TEXT NOT NULL,
    "votes" INTEGER NOT NULL,
    "amountKobo" INTEGER NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "phone" TEXT,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
    "channel" TEXT,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoteOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "votingOpen" BOOLEAN NOT NULL DEFAULT true,
    "closesAt" TIMESTAMP(3),
    "showLeaderboard" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Contestant_category_votes_idx" ON "Contestant"("category", "votes");

-- CreateIndex
CREATE UNIQUE INDEX "Contestant_category_number_key" ON "Contestant"("category", "number");

-- CreateIndex
CREATE UNIQUE INDEX "VoteOrder_reference_key" ON "VoteOrder"("reference");

-- CreateIndex
CREATE INDEX "VoteOrder_status_createdAt_idx" ON "VoteOrder"("status", "createdAt");

-- CreateIndex
CREATE INDEX "VoteOrder_contestantId_idx" ON "VoteOrder"("contestantId");

-- AddForeignKey
ALTER TABLE "ContestantPhoto" ADD CONSTRAINT "ContestantPhoto_contestantId_fkey" FOREIGN KEY ("contestantId") REFERENCES "Contestant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoteOrder" ADD CONSTRAINT "VoteOrder_contestantId_fkey" FOREIGN KEY ("contestantId") REFERENCES "Contestant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
