import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { parseSpacing } from "@/lib/admin-spacing";
import { prisma } from "@/lib/db";
import { revalidatePortfolio } from "@/lib/revalidate-portfolio";

function fields(body: Record<string, unknown>, position?: number) {
  return {
    dateRange: String(body.dateRange ?? ""),
    organization: String(body.organization ?? ""),
    location: String(body.location ?? ""),
    spacingAfter: parseSpacing(body.spacingAfter),
    ...(position !== undefined ? { position } : {}),
  };
}

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await prisma.cvExperience.findMany({ orderBy: { position: "asc" } }));
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json();
  const count = await prisma.cvExperience.count();
  const item = await prisma.cvExperience.create({ data: fields(body, count) });
  revalidatePortfolio();
  return NextResponse.json(item, { status: 201 });
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json();
  const item = await prisma.cvExperience.update({
    where: { id: Number(body.id) },
    data: {
      ...fields(body),
      ...(typeof body.position === "number" ? { position: body.position } : {}),
    },
  });
  revalidatePortfolio();
  return NextResponse.json(item);
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await request.json();
  await prisma.cvExperience.delete({ where: { id } });
  revalidatePortfolio();
  return NextResponse.json({ ok: true });
}
