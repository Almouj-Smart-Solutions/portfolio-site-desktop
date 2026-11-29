-- Custom CV sections with admin-defined fields and entries
CREATE TABLE "CvCustomSection" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "column" TEXT NOT NULL DEFAULT 'left',
    "layout" TEXT NOT NULL DEFAULT 'stack',
    "position" INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE "CvCustomField" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "sectionId" INTEGER NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'body',
    "multiline" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "CvCustomField_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "CvCustomSection" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "CvCustomField_sectionId_key_key" ON "CvCustomField"("sectionId", "key");

CREATE TABLE "CvCustomEntry" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "sectionId" INTEGER NOT NULL,
    "valuesJson" TEXT NOT NULL DEFAULT '{}',
    "position" INTEGER NOT NULL DEFAULT 0,
    "spacingAfter" REAL NOT NULL DEFAULT 0.95,
    CONSTRAINT "CvCustomEntry_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "CvCustomSection" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
