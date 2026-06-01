// Engagement tracking: for posted replies, fetch current metrics and record
// engagement_after_24h on the FeedbackEvent + bump ReplyMemory so future
// drafts favor angles that performed.
import { prisma } from "./db";
import { getXClient } from "./x";
import { getOrCreateDefaultUser } from "./user";
import { logger } from "./logger";

export async function trackEngagement(): Promise<{ updated: number }> {
  const user = await getOrCreateDefaultUser();
  const x = getXClient(user.accessToken);

  const posted = await prisma.replyDraft.findMany({
    where: { status: "posted", postedTweetId: { not: null } },
    include: { tweet: true },
    take: 100,
  });
  if (posted.length === 0) return { updated: 0 };

  const ids = posted.map((p) => p.postedTweetId!).filter(Boolean);
  const metrics = await x.getMetrics(ids);

  let updated = 0;
  for (const p of posted) {
    const m = metrics[p.postedTweetId!];
    if (!m) continue;
    const engagement = (m.like_count ?? 0) + (m.reply_count ?? 0) * 2 + (m.retweet_count ?? 0) * 2;

    const fb = await prisma.feedbackEvent.findFirst({
      where: { tweetId: p.tweetId, action: "posted" },
      orderBy: { createdAt: "desc" },
    });
    if (fb) {
      await prisma.feedbackEvent.update({
        where: { id: fb.id },
        data: { engagementAfter24h: engagement },
      });
    }
    // Boost the matching memory so it surfaces for similar future tweets.
    await prisma.replyMemory.updateMany({
      where: { userId: user.id, tweetText: p.tweet.text, replyText: p.finalText ?? "" },
      data: { engagement },
    });
    updated++;
  }

  logger.info({ updated }, "engagement tracked");
  return { updated };
}
