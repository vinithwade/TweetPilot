import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getOrCreateDefaultUser } from "@/lib/user";
import { getXClient } from "@/lib/x";
import { checkReply, checkReplyAllowingLinks } from "@/lib/guardrails";
import { rememberReply } from "@/lib/memory";
import { editDistance } from "@/lib/text";

const Body = z.object({
  tweetId: z.string(),
  text: z.string().min(1).max(280),
  selectedDraft: z.string().optional(), // the base draft the user started from
  allowLink: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid body" }, { status: 400 });
  }
  const { tweetId, text, selectedDraft, allowLink } = parsed.data;

  const user = await getOrCreateDefaultUser();
  const tweet = await prisma.tweet.findUnique({ where: { id: tweetId } });
  if (!tweet) return NextResponse.json({ ok: false, error: "tweet not found" }, { status: 404 });

  // Guardrails — human-approved, no spam/dupe/bait/link.
  const violations = allowLink
    ? checkReplyAllowingLinks(text)
    : (await checkReply({
        userId: user.id,
        tweetId,
        xTweetId: tweet.xTweetId,
        authorUsername: tweet.authorUsername,
        replyText: text,
      })).violations;

  if (violations.length) {
    return NextResponse.json({ ok: false, violations }, { status: 422 });
  }

  // Post via X (mock or live).
  let postedTweetId: string;
  try {
    const x = getXClient(user.accessToken);
    const res = await x.postReply({ text, inReplyToTweetId: tweet.xTweetId });
    postedTweetId = res.postedTweetId;
  } catch (err) {
    const message = err instanceof Error ? err.message : "post failed";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }

  // Persist the posted draft.
  const dist = selectedDraft ? editDistance(selectedDraft, text) : null;
  const existing = await prisma.replyDraft.findFirst({
    where: { tweetId, userId: user.id, status: { in: ["draft", "approved"] } },
  });
  const draftData = {
    selectedDraft: selectedDraft ?? null,
    finalText: text,
    status: "posted" as const,
    postedTweetId,
  };
  if (existing) {
    await prisma.replyDraft.update({ where: { id: existing.id }, data: draftData });
  } else {
    await prisma.replyDraft.create({ data: { tweetId, userId: user.id, ...draftData } });
  }

  // Feedback: posted (+ heavily-edited signal) and learning memory.
  await prisma.feedbackEvent.create({
    data: { userId: user.id, tweetId, action: "posted", editDistance: dist },
  });
  if (dist !== null && dist > 40) {
    await prisma.feedbackEvent.create({
      data: { userId: user.id, tweetId, action: "edited", editDistance: dist },
    });
  }
  await rememberReply({ userId: user.id, tweetText: tweet.text, replyText: text });

  return NextResponse.json({ ok: true, postedTweetId, editDistance: dist });
}
