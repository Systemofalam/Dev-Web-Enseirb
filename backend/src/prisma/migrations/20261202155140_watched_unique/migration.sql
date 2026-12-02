/*
  Warnings:

  - A unique constraint covering the columns `[userId,contractId]` on the table `Watched` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "Watched_userId_contractId_key" ON "Watched"("userId", "contractId");
