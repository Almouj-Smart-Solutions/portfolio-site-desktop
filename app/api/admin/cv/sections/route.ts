import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  mapCustomSection,
  parseSectionColumn,
  parseSectionLayout,
} from "@/lib/cv-custom";
import { prisma } from "@/lib/db";
import { revalidatePortfolio } from "@/lib/revalidate-portfolio";

const include = {
  fields: { orderBy: { position: "asc" as const } },
  entries: { orderBy: { position: "asc" as const } },
};

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sections = await prisma.cvCustomSection.findMany({
    orderBy: { position: "asc" },
    include,
  });
  return NextResponse.json(sections.map(mapCustomSection));
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const count = await prisma.cvCustomSection.count();
  const section = await prisma.cvCustomSection.create({
    data: {
      title: String(body.title ?? "NEW SECTION").trim() || "NEW SECTION",
      column: parseSectionColumn(body.column),
      layout: parseSectionLayout(body.layout),
      position: typeof body.position === "number" ? body.position : count,
    },
    include,
  });
  revalidatePortfolio();
  return NextResponse.json(mapCustomSection(section), { status: 201 });
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const id = Number(body.id);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Missing section id" }, { status: 400 });
  }

  const section = await prisma.cvCustomSection.update({
    where: { id },
    data: {
      ...(body.title !== undefined
        ? { title: String(body.title).trim() || "NEW SECTION" }
        : {}),
      ...(body.column !== undefined ? { column: parseSectionColumn(body.column) } : {}),
      ...(body.layout !== undefined ? { layout: parseSectionLayout(body.layout) } : {}),
      ...(typeof body.position === "number" ? { position: body.position } : {}),
    },
    include,
  });
  revalidatePortfolio();
  return NextResponse.json(mapCustomSection(section));
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await request.json();
  await prisma.cvCustomSection.delete({ where: { id: Number(id) } });
  revalidatePortfolio();
  return NextResponse.json({ ok: true });
}
