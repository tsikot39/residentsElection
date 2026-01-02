-- AlterTable
ALTER TABLE "candidates" ADD COLUMN     "campaignPdfUrl" TEXT,
ADD COLUMN     "socialLinks" JSONB,
ADD COLUMN     "videoUrl" TEXT;

-- CreateTable
CREATE TABLE "candidate_qas" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "askedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "candidate_qas_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "candidate_qas" ADD CONSTRAINT "candidate_qas_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE;
