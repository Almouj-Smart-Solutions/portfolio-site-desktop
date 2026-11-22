-- About spacing controls
ALTER TABLE "AboutContent" ADD COLUMN "lineHeight" REAL NOT NULL DEFAULT 1.52;
ALTER TABLE "AboutContent" ADD COLUMN "paragraphSpacing" REAL NOT NULL DEFAULT 0.75;

-- Theory spacing
ALTER TABLE "AboutTheory" ADD COLUMN "spacingAfter" REAL NOT NULL DEFAULT 0.95;

-- CV section titles
CREATE TABLE "CvSettings" (
    "id" INTEGER NOT NULL PRIMARY KEY DEFAULT 1,
    "educationTitle" TEXT NOT NULL DEFAULT 'EDUCATION',
    "researchTitle" TEXT NOT NULL DEFAULT 'RESEARCH INTEREST(S)',
    "awardsTitle" TEXT NOT NULL DEFAULT 'AWARD and HONOR',
    "experienceTitle" TEXT NOT NULL DEFAULT 'PROFESSIONAL EXPERIENCE'
);

INSERT INTO "CvSettings" ("id") VALUES (1);

-- CV entry spacing
ALTER TABLE "CvEducation" ADD COLUMN "spacingAfter" REAL NOT NULL DEFAULT 0.95;
ALTER TABLE "CvResearchInterest" ADD COLUMN "spacingAfter" REAL NOT NULL DEFAULT 0.95;
ALTER TABLE "CvAward" ADD COLUMN "spacingAfter" REAL NOT NULL DEFAULT 0.95;
ALTER TABLE "CvExperience" ADD COLUMN "spacingAfter" REAL NOT NULL DEFAULT 0.95;
