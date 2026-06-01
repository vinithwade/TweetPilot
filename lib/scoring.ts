// Tweet scoring engine. Rule-based baseline + optional LLM refinement.
// Final = 30 audience + 20 author + 20 opportunity + 15 velocity + 10 topic
//         + 5 relationship - risk penalty.  (all components normalized 0-100)
import type { XTweet } from "./x/types";
import { chatJSON, hasOpenAI } from "./openai";
import { logger } from "./logger";

const TOPIC_KEYWORDS = [
  "ai", "agent", "agents", "llm", "devtools", "developer", "saas", "startup",
  "startups", "founder", "founders", "build in public", "building in public",
  "prompt", "model", "infra", "api", "open source", "shipping", "ship",
  "product", "yc", "fundraise", "seed", "trust", "audit", "prod", "deploy",
];

const FOUNDER_BIO_KEYWORDS = [
  "founder", "co-founder", "cofounder", "ceo", "building", "indie", "startup",
  "vc", "investor", "partner", "engineer", "ai", "devtools", "maker", "yc",
];

const RISK_KEYWORDS = [
  "politics", "political", "election", "nsfw", "porn", "racist", "nazi",
  "kill", "hate", "slur", "drama", "ratio", "cancel", "woke", "maga",
  "republican", "democrat", "gaza", "israel", "palestine", "trump", "biden",
];

function clamp(n: number, lo = 0, hi = 100): number {
  return Math.max(lo, Math.min(hi, n));
}

function keywordHits(text: string, words: string[]): string[] {
  const t = text.toLowerCase();
  return words.filter((w) => t.includes(w));
}

export interface ScoreInput {
  tweet: XTweet;
  watchedCategory?: string; // founder|vc|engineer|devtools
  watchedPriority?: number; // 0-100
  relationship?: number; // 0-100 prior engagement signal
}

export interface ScoreResult {
  audienceScore: number;
  authorScore: number;
  opportunityScore: number;
  velocityScore: number;
  topicScore: number;
  relationshipScore: number;
  riskScore: number;
  finalScore: number;
  reason: string;
  topics: string[];
  scoredBy: "rules" | "llm";
}

function ruleScore(input: ScoreInput): ScoreResult {
  const { tweet } = input;
  const bio = (tweet.author.bio ?? "").toLowerCase();
  const text = tweet.text;

  // Audience: is the author the founder/VC/devtools crowd we care about?
  const bioHits = keywordHits(bio, FOUNDER_BIO_KEYWORDS);
  const categoryBoost = input.watchedCategory ? 35 : 0;
  const audienceScore = clamp(categoryBoost + bioHits.length * 12 + (tweet.author.verified ? 8 : 0));

  // Author quality: followers + verified.
  const followers = tweet.author.followers ?? 0;
  const followerScore = followers >= 1_000_000 ? 95 : followers >= 100_000 ? 80 : followers >= 20_000 ? 65 : followers >= 3_000 ? 45 : 25;
  const authorScore = clamp(followerScore + (tweet.author.verified ? 5 : 0));

  // Topic match.
  const topics = keywordHits(text, TOPIC_KEYWORDS);
  const topicScore = clamp(topics.length * 18);

  // Opportunity (heuristic): questions, hot takes, and "missing/gap/problem"
  // framing are easy to add value to. Penalize very long threads/links.
  const lower = text.toLowerCase();
  let opportunity = 30;
  if (text.includes("?")) opportunity += 30;
  if (/\b(missing|gap|problem|nobody|why|how|what if|hot take|unpopular)\b/.test(lower)) opportunity += 25;
  if (/\b(trust|audit|approval|control|safe|permission)\b/.test(lower)) opportunity += 15;
  if (text.length > 260) opportunity -= 10;
  const opportunityScore = clamp(opportunity);

  // Velocity from engagement metrics.
  const m = tweet.metrics ?? {};
  const eng = (m.like_count ?? 0) + (m.reply_count ?? 0) * 2 + (m.retweet_count ?? 0) * 1.5;
  const velocityScore = clamp(Math.log10(Math.max(eng, 1)) * 28);

  // Relationship.
  const relationshipScore = clamp(input.relationship ?? 0);

  // Risk penalty.
  const riskHits = keywordHits(text, RISK_KEYWORDS);
  const replyRatio = (m.reply_count ?? 0) / Math.max(m.like_count ?? 1, 1);
  const riskScore = clamp(riskHits.length * 30 + (replyRatio > 2 ? 30 : 0)); // high reply:like = drama

  const priorityBoost = ((input.watchedPriority ?? 50) - 50) * 0.2;

  const weighted =
    audienceScore * 0.3 +
    authorScore * 0.2 +
    opportunityScore * 0.2 +
    velocityScore * 0.15 +
    topicScore * 0.1 +
    relationshipScore * 0.05;

  const finalScore = clamp(Math.round(weighted - riskScore * 0.5 + priorityBoost));

  const reasonBits: string[] = [];
  if (input.watchedCategory) reasonBits.push(`${input.watchedCategory} you watch`);
  if (topics.length) reasonBits.push(`topics: ${topics.slice(0, 3).join(", ")}`);
  if (opportunityScore >= 60) reasonBits.push("clear angle to add value");
  if (velocityScore >= 60) reasonBits.push("high engagement");
  if (riskScore >= 30) reasonBits.push("⚠ risk (politics/drama)");
  const reason = reasonBits.join(" · ") || "low signal";

  return {
    audienceScore,
    authorScore,
    opportunityScore,
    velocityScore,
    topicScore,
    relationshipScore,
    riskScore,
    finalScore,
    reason,
    topics,
    scoredBy: "rules",
  };
}

interface LLMScore {
  audience: number;
  opportunity: number;
  risk: number;
  topics: string[];
  reason: string;
}

// Optional LLM refinement of the subjective components (audience fit,
// opportunity, risk). Falls back silently to rules on any error / no key.
export async function scoreTweet(input: ScoreInput): Promise<ScoreResult> {
  const base = ruleScore(input);
  if (!hasOpenAI) return base;

  try {
    const sys =
      "You score tweets for a founder building AI devtools who wants to write high-signal replies. " +
      "Return strict JSON: {audience:0-100, opportunity:0-100, risk:0-100, topics:string[], reason:string}. " +
      "audience = how much this author/tweet fits the startup/AI/devtools/VC crowd. " +
      "opportunity = how easily the founder can add a genuinely useful, non-generic reply. " +
      "risk = politics/hate/nsfw/drama/bait (high = avoid). reason = one short phrase.";
    const usr = `Author: @${input.tweet.author.username} — ${input.tweet.author.bio ?? ""} (${input.tweet.author.followers ?? 0} followers)\nTweet: ${input.tweet.text}`;
    const llm = await chatJSON<LLMScore>(sys, usr);

    const audienceScore = clamp(llm.audience ?? base.audienceScore);
    const opportunityScore = clamp(llm.opportunity ?? base.opportunityScore);
    const riskScore = clamp(llm.risk ?? base.riskScore);
    const topics = llm.topics?.length ? llm.topics.slice(0, 5) : base.topics;

    const weighted =
      audienceScore * 0.3 +
      base.authorScore * 0.2 +
      opportunityScore * 0.2 +
      base.velocityScore * 0.15 +
      base.topicScore * 0.1 +
      base.relationshipScore * 0.05;
    const priorityBoost = ((input.watchedPriority ?? 50) - 50) * 0.2;
    const finalScore = clamp(Math.round(weighted - riskScore * 0.5 + priorityBoost));

    return {
      ...base,
      audienceScore,
      opportunityScore,
      riskScore,
      topics,
      finalScore,
      reason: llm.reason || base.reason,
      scoredBy: "llm",
    };
  } catch (err) {
    logger.warn({ err }, "LLM scoring failed; using rules");
    return base;
  }
}
