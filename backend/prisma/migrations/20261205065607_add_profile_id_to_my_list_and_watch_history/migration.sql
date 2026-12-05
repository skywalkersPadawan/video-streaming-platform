/*
  Warnings:

  - A unique constraint covering the columns `[userId,profileId,movieId]` on the table `MyList` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[userId,profileId,movieId]` on the table `WatchHistory` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "MyList_userId_movieId_key";

-- DropIndex
DROP INDEX "WatchHistory_userId_movieId_key";

-- AlterTable
ALTER TABLE "MyList" ADD COLUMN     "profileId" TEXT;

-- AlterTable
ALTER TABLE "WatchHistory" ADD COLUMN     "profileId" TEXT;

-- CreateIndex
CREATE INDEX "MyList_userId_profileId_idx" ON "MyList"("userId", "profileId");

-- CreateIndex
CREATE UNIQUE INDEX "MyList_userId_profileId_movieId_key" ON "MyList"("userId", "profileId", "movieId");

-- CreateIndex
CREATE INDEX "WatchHistory_userId_profileId_idx" ON "WatchHistory"("userId", "profileId");

-- CreateIndex
CREATE UNIQUE INDEX "WatchHistory_userId_profileId_movieId_key" ON "WatchHistory"("userId", "profileId", "movieId");

-- AddForeignKey
ALTER TABLE "MyList" ADD CONSTRAINT "MyList_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WatchHistory" ADD CONSTRAINT "WatchHistory_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
