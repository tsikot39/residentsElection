/*
  Warnings:

  - You are about to drop the column `hasVoted` on the `users` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userId,electionId,position]` on the table `candidates` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[electionId,voterId,position]` on the table `votes` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `electionId` to the `candidates` table without a default value. This is not possible if the table is not empty.
  - Added the required column `position` to the `votes` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "candidates_userId_key";

-- DropIndex
DROP INDEX "votes_electionId_voterId_key";

-- Step 1: Add electionId column as nullable first
ALTER TABLE "candidates" ADD COLUMN "electionId" TEXT;

-- Step 2: Set electionId for existing candidates to the first available election
UPDATE "candidates" 
SET "electionId" = (SELECT id FROM "elections" ORDER BY "createdAt" LIMIT 1)
WHERE "electionId" IS NULL;

-- Step 3: Make electionId required
ALTER TABLE "candidates" ALTER COLUMN "electionId" SET NOT NULL;

-- Step 4: Add position column to votes as nullable
ALTER TABLE "votes" ADD COLUMN "position" TEXT;

-- Step 5: Set default position for existing votes (assuming single position 'General' for legacy data)
UPDATE "votes" 
SET "position" = 'President'
WHERE "position" IS NULL;

-- Step 6: Make position required
ALTER TABLE "votes" ALTER COLUMN "position" SET NOT NULL;

-- AlterTable
ALTER TABLE "elections" ALTER COLUMN "positions" SET DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "users" DROP COLUMN "hasVoted";

-- CreateIndex
CREATE UNIQUE INDEX "candidates_userId_electionId_position_key" ON "candidates"("userId", "electionId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "votes_electionId_voterId_position_key" ON "votes"("electionId", "voterId", "position");

-- AddForeignKey
ALTER TABLE "candidates" ADD CONSTRAINT "candidates_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "elections"("id") ON DELETE CASCADE ON UPDATE CASCADE;
