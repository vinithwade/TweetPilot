import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getOrCreateDefaultUser } from "@/lib/user";

const Body = z.object({
  voice: z.string().max(600).optional(),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ ok: false, error: "invalid body" }, { status: 400 });
  const user = await getOrCreateDefaultUser();
  const tone = (user.toneProfile ?? {}) as Record<string, unknown>;
  if (parsed.data.voice !== undefined) tone.voice = parsed.data.voice;
  await prisma.user.update({
    where: { id: user.id },
    data: { toneProfile: tone as Prisma.InputJsonValue },
  });
  return NextResponse.json({ ok: true, toneProfile: tone });
}
