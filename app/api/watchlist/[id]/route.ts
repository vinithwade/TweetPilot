import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getOrCreateDefaultUser } from "@/lib/user";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const user = await getOrCreateDefaultUser();
  await prisma.watchedAccount.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
