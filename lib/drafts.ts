// Reply draft generation. Produces 3 distinct variants in the user's voice,
// grounded by tone profile + similar past replies. Falls back to deterministic
// templates when no OpenAI key is set.
import { chatText, hasOpenAI } from "./openai";
import { findSimilarReplies } from "./memory";
import type { Tweet, User } from "@prisma/client";

export interface DraftSet {
  draft1: string; // founder-style
  draft2: string; // funny / Gen-Z
  draft3: string; // thoughtful builder
  groundedBy: number; // # of past-reply examples used
}

const RULES = [
  "Keep it short (1-2 sentences, well under 280 chars).",
  "Sound human and specific — no generic praise, no corporate tone.",
  "Add exactly one concrete thought or angle.",
  "No emojis unless genuinely natural; never more than one.",
  "No sales pitch, no 'follow me', no links.",
  "Don't restate the tweet; build on it.",
].join("\n- ");

function toneText(user: User): string {
  const tp = (user.toneProfile ?? {}) as Record<string, unknown>;
  const voice = (tp.voice as string) ?? "Direct, builder-to-builder, lightly witty, technically credible.";
  return voice;
}

export async function generateDrafts(
  user: User,
  tweet: Tweet,
  userThought: string | null,
): Promise<DraftSet> {
  const thought = (userThought ?? "").trim();

  if (!hasOpenAI) {
    return templateDrafts(tweet, thought);
  }

  const examples = await findSimilarReplies(user.id, `${tweet.text}\n${thought}`, 3);
  const exampleBlock = examples.length
    ? "\nPast replies that performed well (match this voice):\n" +
      examples.map((e, i) => `${i + 1}. (to "${e.tweetText.slice(0, 80)}…") ${e.replyText}`).join("\n")
    : "";

  const sys =
    `You write X (Twitter) replies for @${user.xUsername}, a founder building AI devtools.\n` +
    `Voice: ${toneText(user)}\n` +
    `Rules:\n- ${RULES}\n` +
    `Return THREE replies separated by a line containing only "---". ` +
    `Reply 1 = sharp founder take. Reply 2 = funny/Gen-Z but still smart. Reply 3 = thoughtful builder insight. ` +
    `Output only the three replies and the separators, nothing else.`;

  const usr =
    `Tweet by @${tweet.authorUsername}${tweet.authorBio ? ` (${tweet.authorBio})` : ""}:\n"${tweet.text}"\n\n` +
    (thought ? `My rough thought to build on: "${thought}"` : "I don't have a specific thought — infer a strong angle.") +
    exampleBlock;

  const raw = await chatText(sys, usr, 0.8);
  const parts = raw.split(/^\s*---\s*$/m).map((p) => p.trim()).filter(Boolean);

  return {
    draft1: parts[0] ?? raw.trim(),
    draft2: parts[1] ?? "",
    draft3: parts[2] ?? "",
    groundedBy: examples.length,
  };
}

function templateDrafts(tweet: Tweet, thought: string): DraftSet {
  const core = thought || "the missing piece is trust, approval, and audit before agents act";
  const topic = tweet.text.slice(0, 60);
  return {
    draft1: `Exactly — ${core}. That's the real gap, not raw capability.`,
    draft2: `the scary part isn't the agent doing the work, it's the "who let this touch prod" moment 😅 ${core}.`,
    draft3: `This is where the next category gets built: ${core}. Not smarter models — safer execution and clear control.`,
    groundedBy: 0,
  };
}
