import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePortfolio } from "@/lib/revalidate-portfolio";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const settings = await prisma.siteSettings.findFirst({ where: { id: 1 } });
  return NextResponse.json(settings);
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const data = {
    name: String(body.name ?? ""),
    tagline: String(body.tagline ?? ""),
    accentPink: String(body.accentPink ?? "#F43454"),
    accentOrange: String(body.accentOrange ?? "#FB7A04"),
    accentGreen: String(body.accentGreen ?? "#83E01B"),
  };

  const settings = await prisma.siteSettings.upsert({
    where: { id: 1 },
    update: data,
    create: { id: 1, ...data },
  });
  revalidatePortfolio();
  return NextResponse.json(settings);
}
