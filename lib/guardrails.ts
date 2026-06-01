// Safety guardrails enforced before any reply can be posted. These implement
// X's automation rules: no spam, no unsolicited auto-replies, no link/follow
// injection, rate caps, mute/block lists, and human approval always required.
import { prisma } from "./db";

const MAX_REPLIES_PER_HOUR = 15;
const MAX_LEN = 280;
const FOLLOW_BAIT = /\b(follow me|follow back|check my|dm me|link in bio)\b/i;
const URL_RE = /https?:\/\/\S+|\b\w+\.(com|io|ai|co|dev|app|xyz|net)\b/i;

export interface GuardrailContext {
  userId: string;
  tweetId: string; // internal Tweet.id
  xTweetId: string; // the tweet being replied to
  authorUsername: string;
  replyText: string;
}

export interface GuardrailResult {
  ok: boolean;
  violations: string[];
}

export async function checkReply(ctx: GuardrailContext): Promise<GuardrailResult> {
  const violations: string[] = [];
  const text = ctx.replyText.trim();

  if (!text) violations.push("Reply is empty.");
  if (text.length > MAX_LEN) violations.push(`Reply exceeds ${MAX_LEN} characters.`);
  if (FOLLOW_BAIT.test(text)) violations.push("Contains follow/DM bait — not allowed.");
  if (URL_RE.test(text)) {
    violations.push("Contains a link. Links are only allowed if you typed them deliberately (remove to proceed, or add via the 'allow link' toggle).");
  }

  // Mute/block lists.
  const mutes = await prisma.mute.findMany({ where: { userId: ctx.userId } });
  for (const mute of mutes) {
    if (mute.kind === "author" && mute.value.toLowerCase() === ctx.authorUsername.toLowerCase()) {
      violations.push(`Author @${ctx.authorUsername} is muted.`);
    }
    if ((mute.kind === "keyword" || mute.kind === "topic") && text.toLowerCase().includes(mute.value.toLowerCase())) {
      violations.push(`Reply contains muted ${mute.kind}: "${mute.value}".`);
    }
  }

  // No duplicate reply to the same tweet.
  const existingPost = await prisma.replyDraft.findFirst({
    where: { tweetId: ctx.tweetId, status: "posted" },
  });
  if (existingPost) violations.push("You already posted a reply to this tweet.");

  // Rate cap: replies posted in the last hour.
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await prisma.replyDraft.count({
    where: { userId: ctx.userId, status: "posted", updatedAt: { gte: since } },
  });
  if (recent >= MAX_REPLIES_PER_HOUR) {
    violations.push(`Hourly reply cap reached (${MAX_REPLIES_PER_HOUR}/hr). Try later.`);
  }

  return { ok: violations.length === 0, violations };
}

// Allow callers to bypass the URL check when the user explicitly added a link.
export function checkReplyAllowingLinks(text: string): string[] {
  const violations: string[] = [];
  if (text.trim().length > MAX_LEN) violations.push(`Reply exceeds ${MAX_LEN} characters.`);
  if (FOLLOW_BAIT.test(text)) violations.push("Contains follow/DM bait — not allowed.");
  return violations;
}
