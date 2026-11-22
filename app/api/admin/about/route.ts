import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { parseSpacing } from "@/lib/admin-spacing";
import { prisma } from "@/lib/db";
import { revalidatePortfolio } from "@/lib/revalidate-portfolio";

function parseLineHeight(value: unknown) {
  const next = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(next)) return 1.52;
  return Math.min(3, Math.max(1, next));
}

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const content = await prisma.aboutContent.findFirst({ where: { id: 1 } });
  const theories = await prisma.aboutTheory.findMany({ orderBy: { position: "asc" } });
  return NextResponse.json({
    bioHtml: content?.bioHtml ?? "",
    lineHeight: content?.lineHeight ?? 1.52,
    paragraphSpacing: content?.paragraphSpacing ?? 0.75,
    theories,
  });
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { bioHtml, theories } = body;
  const lineHeight = parseLineHeight(body.lineHeight);
  const paragraphSpacing = parseSpacing(body.paragraphSpacing, 0.75);

  const content = await prisma.aboutContent.upsert({
    where: { id: 1 },
    update: { bioHtml, lineHeight, paragraphSpacing },
    create: { id: 1, bioHtml: bioHtml ?? "", lineHeight, paragraphSpacing },
  });

  if (Array.isArray(theories)) {
    await prisma.aboutTheory.deleteMany();
    if (theories.length > 0) {
      await prisma.aboutTheory.createMany({
        data: theories.map(
          (theory: { label?: string; color?: string; spacingAfter?: number }, index: number) => ({
            label: theory.label ?? "",
            color: theory.color ?? "pink",
            position: index,
            spacingAfter: parseSpacing(theory.spacingAfter),
          }),
        ),
      });
    }
  }

  const savedTheories = await prisma.aboutTheory.findMany({ orderBy: { position: "asc" } });
  revalidatePortfolio();
  return NextResponse.json({ ...content, theories: savedTheories });
}
