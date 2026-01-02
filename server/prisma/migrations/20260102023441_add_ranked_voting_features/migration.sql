-- CreateEnum
CREATE TYPE "VotingType" AS ENUM ('STANDARD', 'RANKED_CHOICE', 'APPROVAL');

-- AlterTable
ALTER TABLE "elections" ADD COLUMN     "allowRunoff" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "eligibilityRules" JSONB,
ADD COLUMN     "isTemplate" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "maxRankings" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "runoffThreshold" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
ADD COLUMN     "templateId" TEXT,
ADD COLUMN     "votingType" "VotingType" NOT NULL DEFAULT 'STANDARD';

-- CreateTable
CREATE TABLE "ranked_votes" (
    "id" TEXT NOT NULL,
    "electionId" TEXT NOT NULL,
    "voterId" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "rankings" JSONB NOT NULL,
    "verificationCode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ranked_votes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ranked_votes_verificationCode_key" ON "ranked_votes"("verificationCode");

-- CreateIndex
CREATE UNIQUE INDEX "ranked_votes_electionId_voterId_position_key" ON "ranked_votes"("electionId", "voterId", "position");

-- AddForeignKey
ALTER TABLE "ranked_votes" ADD CONSTRAINT "ranked_votes_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "elections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ranked_votes" ADD CONSTRAINT "ranked_votes_voterId_fkey" FOREIGN KEY ("voterId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
