import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { mapCustomSection } from "@/lib/cv-custom";
import { prisma } from "@/lib/db";
import { revalidatePortfolio } from "@/lib/revalidate-portfolio";

const defaultTitles = {
  educationTitle: "EDUCATION",
  researchTitle: "RESEARCH INTEREST(S)",
  awardsTitle: "AWARD and HONOR",
  experienceTitle: "PROFESSIONAL EXPERIENCE",
};

async function getSettings() {
  return (
    (await prisma.cvSettings.findUnique({ where: { id: 1 } })) ??
    (await prisma.cvSettings.create({ data: { id: 1, ...defaultTitles } }))
  );
}

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [education, research, awards, experience, settings, customRaw] = await Promise.all([
    prisma.cvEducation.findMany({ orderBy: { position: "asc" } }),
    prisma.cvResearchInterest.findMany({ orderBy: { position: "asc" } }),
    prisma.cvAward.findMany({ orderBy: { position: "asc" } }),
    prisma.cvExperience.findMany({ orderBy: { position: "asc" } }),
    getSettings(),
    prisma.cvCustomSection.findMany({
      orderBy: { position: "asc" },
      include: {
        fields: { orderBy: { position: "asc" } },
        entries: { orderBy: { position: "asc" } },
      },
    }),
  ]);

  return NextResponse.json({
    education,
    research,
    awards,
    experience,
    settings,
    customSections: customRaw.map(mapCustomSection),
  });
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const settings = await prisma.cvSettings.upsert({
    where: { id: 1 },
    update: {
      educationTitle: String(body.educationTitle ?? defaultTitles.educationTitle),
      researchTitle: String(body.researchTitle ?? defaultTitles.researchTitle),
      awardsTitle: String(body.awardsTitle ?? defaultTitles.awardsTitle),
      experienceTitle: String(body.experienceTitle ?? defaultTitles.experienceTitle),
    },
    create: {
      id: 1,
      educationTitle: String(body.educationTitle ?? defaultTitles.educationTitle),
      researchTitle: String(body.researchTitle ?? defaultTitles.researchTitle),
      awardsTitle: String(body.awardsTitle ?? defaultTitles.awardsTitle),
      experienceTitle: String(body.experienceTitle ?? defaultTitles.experienceTitle),
    },
  });

  revalidatePortfolio();
  return NextResponse.json(settings);
}
