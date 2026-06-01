import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getOrCreateDefaultUser } from "@/lib/user";
import { getXClient } from "@/lib/x";

export async function GET() {
  const user = await getOrCreateDefaultUser();
  const accounts = await prisma.watchedAccount.findMany({
    where: { userId: user.id },
    orderBy: { priority: "desc" },
  });
  return NextResponse.json({ ok: true, accounts });
}

const Body = z.object({
  xUsername: z.string().min(1).max(40),
  category: z.enum(["founder", "vc", "engineer", "devtools", "other"]).default("founder"),
  priority: z.number().int().min(0).max(100).default(50),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid body" }, { status: 400 });
  }
  const user = await getOrCreateDefaultUser();
  const username = parsed.data.xUsername.replace(/^@/, "");

  let xUserId: string | undefined;
  try {
    const author = await getXClient(user.accessToken).resolveUser(username);
    xUserId = author?.id;
  } catch {
    // resolution is best-effort; the poller will retry.
  }

  const account = await prisma.watchedAccount.upsert({
    where: { userId_xUsername: { userId: user.id, xUsername: username } },
    update: { category: parsed.data.category, priority: parsed.data.priority, xUserId },
    create: {
      userId: user.id,
      xUsername: username,
      category: parsed.data.category,
      priority: parsed.data.priority,
      xUserId,
    },
  });
  return NextResponse.json({ ok: true, account });
}
