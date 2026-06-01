// Ingestion orchestration: pull mentions + watched timelines + keyword search,
// dedupe by xTweetId, persist, and score. Used by the Refresh button, the
// `poll` script, and the BullMQ poll worker.
import { prisma } from "./db";
import { getXClient } from "./x";
import type { XTweet } from "./x/types";
import { scoreTweet } from "./scoring";
import { getOrCreateDefaultUser } from "./user";
import { notifyUser } from "./push";
import { logger } from "./logger";

// Default keyword queries when the user hasn't customized them.
const DEFAULT_QUERIES = [
  "AI agents trust prod",
  "devtools startup building in public",
  "AI SaaS moat",
];

export interface IngestSummary {
  fetched: number;
  newTweets: number;
  scored: number;
}

export async function ingestForDefaultUser(): Promise<IngestSummary> {
  const user = await getOrCreateDefaultUser();
  const x = getXClient(user.accessToken);

  const collected: XTweet[] = [];

  // 1. Mentions (needs xUserId in live mode; mock ignores it).
  try {
    const mentions = await x.getMentions(user.xUserId ?? "me");
    collected.push(...mentions);
  } catch (err) {
    logger.warn({ err }, "mentions fetch failed");
  }

  // 2. Watched account timelines.
  const watched = await prisma.watchedAccount.findMany({ where: { userId: user.id } });
  for (const w of watched) {
    try {
      const author = await x.resolveUser(w.xUsername);
      if (!author) continue;
      if (!w.xUserId && author.id) {
        await prisma.watchedAccount.update({ where: { id: w.id }, data: { xUserId: author.id } });
      }
      const tweets = await x.getUserTimeline(author);
      collected.push(...tweets);
    } catch (err) {
      logger.warn({ err, handle: w.xUsername }, "timeline fetch failed");
    }
  }

  // 3. Keyword search.
  for (const q of DEFAULT_QUERIES) {
    try {
      collected.push(...(await x.searchRecent(q, 10)));
    } catch (err) {
      logger.warn({ err, q }, "search failed");
    }
  }

  // Dedupe within this batch.
  const byId = new Map<string, XTweet>();
  for (const t of collected) byId.set(t.id, t);

  let newTweets = 0;
  let scored = 0;
  const topOpportunities: { author: string; score: number }[] = [];

  for (const t of byId.values()) {
    const existing = await prisma.tweet.findUnique({ where: { xTweetId: t.id } });
    if (existing) continue;

    const watchMatch = watched.find(
      (w) => w.xUsername.toLowerCase() === t.author.username.toLowerCase(),
    );

    // Relationship signal: have we engaged with this author before?
    const priorPosts = await prisma.tweet.count({
      where: { authorUsername: t.author.username, drafts: { some: { status: "posted" } } },
    });
    const relationship = Math.min(priorPosts * 25, 100);

    const created = await prisma.tweet.create({
      data: {
        xTweetId: t.id,
        authorId: t.author.id,
        authorUsername: t.author.username,
        authorName: t.author.name,
        authorBio: t.author.bio,
        authorFollowers: t.author.followers,
        authorVerified: t.author.verified ?? false,
        text: t.text,
        conversationId: t.conversationId,
        inReplyToId: t.inReplyToId,
        metrics: t.metrics ?? {},
        source: t.source,
        lang: t.lang,
        tweetCreatedAt: t.createdAt ? new Date(t.createdAt) : new Date(),
      },
    });
    newTweets++;

    const s = await scoreTweet({
      tweet: t,
      watchedCategory: watchMatch?.category,
      watchedPriority: watchMatch?.priority,
      relationship,
    });
    await prisma.tweetScore.create({
      data: {
        tweetId: created.id,
        audienceScore: s.audienceScore,
        authorScore: s.authorScore,
        opportunityScore: s.opportunityScore,
        velocityScore: s.velocityScore,
        topicScore: s.topicScore,
        relationshipScore: s.relationshipScore,
        riskScore: s.riskScore,
        finalScore: s.finalScore,
        reason: s.reason,
        topics: s.topics,
        scoredBy: s.scoredBy,
      },
    });
    scored++;
    if (s.finalScore >= 80) topOpportunities.push({ author: t.author.username, score: s.finalScore });
  }

  // Notify on high-signal opportunities (no-op without VAPID keys).
  if (topOpportunities.length) {
    const top = topOpportunities.sort((a, b) => b.score - a.score)[0];
    await notifyUser(user.id, {
      title: `${topOpportunities.length} new reply opportunit${topOpportunities.length === 1 ? "y" : "ies"}`,
      body: `Top: @${top.author} (score ${top.score}).`,
      url: "/inbox",
    });
  }

  logger.info({ fetched: byId.size, newTweets, scored }, "ingest complete");
  return { fetched: byId.size, newTweets, scored };
}
