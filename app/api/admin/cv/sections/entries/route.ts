import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { parseSpacing } from "@/lib/admin-spacing";
import { prisma } from "@/lib/db";
import { revalidatePortfolio } from "@/lib/revalidate-portfolio";

function valuesJson(body: Record<string, unknown>) {
  const raw = body.values;
  const values: Record<string, string> = {};
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
      values[key] = value == null ? "" : String(value);
    }
  }
  return JSON.stringify(values);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const sectionId = Number(body.sectionId);
  if (!Number.isFinite(sectionId)) {
    return NextResponse.json({ error: "Missing sectionId" }, { status: 400 });
  }

  const count = await prisma.cvCustomEntry.count({ where: { sectionId } });
  const entry = await prisma.cvCustomEntry.create({
    data: {
      sectionId,
      valuesJson: valuesJson(body),
      spacingAfter: parseSpacing(body.spacingAfter, 0.95),
      position: typeof body.position === "number" ? body.position : count,
    },
  });
  revalidatePortfolio();
  return NextResponse.json(entry, { status: 201 });
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const id = Number(body.id);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Missing entry id" }, { status: 400 });
  }

  const entry = await prisma.cvCustomEntry.update({
    where: { id },
    data: {
      ...(body.values !== undefined ? { valuesJson: valuesJson(body) } : {}),
      ...(body.spacingAfter !== undefined
        ? { spacingAfter: parseSpacing(body.spacingAfter, 0.95) }
        : {}),
      ...(typeof body.position === "number" ? { position: body.position } : {}),
    },
  });
  revalidatePortfolio();
  return NextResponse.json(entry);
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await request.json();
  await prisma.cvCustomEntry.delete({ where: { id: Number(id) } });
  revalidatePortfolio();
  return NextResponse.json({ ok: true });
}
