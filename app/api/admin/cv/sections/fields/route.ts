import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { parseFieldRole, slugFieldKey } from "@/lib/cv-custom";
import { prisma } from "@/lib/db";
import { revalidatePortfolio } from "@/lib/revalidate-portfolio";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const sectionId = Number(body.sectionId);
  if (!Number.isFinite(sectionId)) {
    return NextResponse.json({ error: "Missing sectionId" }, { status: 400 });
  }

  const existing = await prisma.cvCustomField.findMany({
    where: { sectionId },
    select: { key: true },
  });
  const used = new Set(existing.map((field) => field.key));
  const label = String(body.label ?? "Field").trim() || "Field";
  const key =
    typeof body.key === "string" && body.key.trim()
      ? slugFieldKey(body.key, used)
      : slugFieldKey(label, used);
  const count = existing.length;

  const field = await prisma.cvCustomField.create({
    data: {
      sectionId,
      key,
      label,
      role: parseFieldRole(body.role),
      multiline: Boolean(body.multiline),
      position: typeof body.position === "number" ? body.position : count,
    },
  });
  revalidatePortfolio();
  return NextResponse.json(field, { status: 201 });
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const id = Number(body.id);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Missing field id" }, { status: 400 });
  }

  const field = await prisma.cvCustomField.update({
    where: { id },
    data: {
      ...(body.label !== undefined ? { label: String(body.label).trim() || "Field" } : {}),
      ...(body.role !== undefined ? { role: parseFieldRole(body.role) } : {}),
      ...(body.multiline !== undefined ? { multiline: Boolean(body.multiline) } : {}),
      ...(typeof body.position === "number" ? { position: body.position } : {}),
    },
  });
  revalidatePortfolio();
  return NextResponse.json(field);
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await request.json();
  await prisma.cvCustomField.delete({ where: { id: Number(id) } });
  revalidatePortfolio();
  return NextResponse.json({ ok: true });
}
