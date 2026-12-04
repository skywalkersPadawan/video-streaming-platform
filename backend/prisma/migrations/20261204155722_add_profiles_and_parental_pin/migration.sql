-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "avatarColor" TEXT NOT NULL DEFAULT 'red',
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "isKids" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "maturityRating" TEXT NOT NULL DEFAULT 'all';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "parentalPinHash" TEXT;

-- AddForeignKey
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
