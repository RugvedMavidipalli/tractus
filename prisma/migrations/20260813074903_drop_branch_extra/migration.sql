/*
  Warnings:

  - You are about to drop the column `extra` on the `Branch` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Branch" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "parentId" TEXT,
    "concept" TEXT,
    "title" TEXT NOT NULL,
    "excerpt" TEXT,
    "view" TEXT NOT NULL DEFAULT 'chat',
    "messages" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Branch_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Branch_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Branch" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Branch" ("concept", "createdAt", "excerpt", "id", "messages", "parentId", "sessionId", "title", "updatedAt", "view") SELECT "concept", "createdAt", "excerpt", "id", "messages", "parentId", "sessionId", "title", "updatedAt", "view" FROM "Branch";
DROP TABLE "Branch";
ALTER TABLE "new_Branch" RENAME TO "Branch";
CREATE INDEX "Branch_sessionId_idx" ON "Branch"("sessionId");
CREATE INDEX "Branch_parentId_idx" ON "Branch"("parentId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
