import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getOrCreateDefaultUser } from "@/lib/user";

export async function GET() {
  const user = await getOrCreateDefaultUser();
  const mutes = await prisma.mute.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ ok: true, mutes });
}

const Body = z.object({
  kind: z.enum(["author", "topic", "keyword"]),
  value: z.string().min(1).max(80),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ ok: false, error: "invalid body" }, { status: 400 });
  const user = await getOrCreateDefaultUser();
  const value = parsed.data.value.replace(/^@/, "");
  const mute = await prisma.mute.upsert({
    where: { userId_kind_value: { userId: user.id, kind: parsed.data.kind, value } },
    update: {},
    create: { userId: user.id, kind: parsed.data.kind, value },
  });
  return NextResponse.json({ ok: true, mute });
}

export async function DELETE(req: NextRequest) {
  const { id } = await req.json();
  const user = await getOrCreateDefaultUser();
  await prisma.mute.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
