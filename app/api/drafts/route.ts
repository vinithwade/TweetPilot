import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getOrCreateDefaultUser } from "@/lib/user";
import { generateDrafts } from "@/lib/drafts";

const Body = z.object({
  tweetId: z.string(),
  thought: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid body" }, { status: 400 });
  }
  const { tweetId, thought } = parsed.data;

  const user = await getOrCreateDefaultUser();
  const tweet = await prisma.tweet.findUnique({ where: { id: tweetId } });
  if (!tweet) return NextResponse.json({ ok: false, error: "tweet not found" }, { status: 404 });

  try {
    const drafts = await generateDrafts(user, tweet, thought ?? null);

    // Upsert a draft row capturing the thought + generated variants.
    const existing = await prisma.replyDraft.findFirst({
      where: { tweetId, userId: user.id, status: { in: ["draft", "approved"] } },
    });
    const data = {
      userThought: thought ?? null,
      draft1: drafts.draft1,
      draft2: drafts.draft2,
      draft3: drafts.draft3,
      status: "draft" as const,
    };
    const row = existing
      ? await prisma.replyDraft.update({ where: { id: existing.id }, data })
      : await prisma.replyDraft.create({ data: { tweetId, userId: user.id, ...data } });

    return NextResponse.json({ ok: true, draftId: row.id, drafts });
  } catch (err) {
    const message = err instanceof Error ? err.message : "draft generation failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
