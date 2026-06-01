import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getOrCreateDefaultUser } from "@/lib/user";

const Body = z.object({
  tweetId: z.string(),
  action: z.enum(["skipped", "saved", "replied"]),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid body" }, { status: 400 });
  }
  const { tweetId, action } = parsed.data;
  const user = await getOrCreateDefaultUser();

  await prisma.feedbackEvent.create({ data: { userId: user.id, tweetId, action } });

  // Skipping marks a draft row skipped so it drops out of the active inbox.
  if (action === "skipped") {
    const existing = await prisma.replyDraft.findFirst({
      where: { tweetId, userId: user.id, status: { in: ["draft", "approved"] } },
    });
    if (existing) {
      await prisma.replyDraft.update({ where: { id: existing.id }, data: { status: "skipped" } });
    } else {
      await prisma.replyDraft.create({ data: { tweetId, userId: user.id, status: "skipped" } });
    }
  }

  return NextResponse.json({ ok: true });
}
