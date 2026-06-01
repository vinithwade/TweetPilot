// Reply memory: store past well-performing replies and retrieve similar ones
// to ground new drafts. MVP uses Float[] + in-app cosine similarity; swap to
// pgvector for production scale.
import { prisma } from "./db";
import { embed } from "./openai";

function cosine(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom === 0 ? 0 : dot / denom;
}

export async function rememberReply(params: {
  userId: string;
  tweetText: string;
  replyText: string;
  engagement?: number;
}): Promise<void> {
  const embedding = await embed(`${params.tweetText}\n---\n${params.replyText}`);
  await prisma.replyMemory.create({
    data: {
      userId: params.userId,
      tweetText: params.tweetText,
      replyText: params.replyText,
      engagement: params.engagement ?? 0,
      embedding,
    },
  });
}

export interface SimilarReply {
  tweetText: string;
  replyText: string;
  engagement: number;
  similarity: number;
}

export async function findSimilarReplies(
  userId: string,
  query: string,
  limit = 3,
): Promise<SimilarReply[]> {
  const all = await prisma.replyMemory.findMany({
    where: { userId },
    orderBy: { engagement: "desc" },
    take: 200,
  });
  if (all.length === 0) return [];

  const qvec = await embed(query);
  if (!qvec.length) {
    // No embeddings available — fall back to highest-engagement examples.
    return all.slice(0, limit).map((r) => ({
      tweetText: r.tweetText,
      replyText: r.replyText,
      engagement: r.engagement,
      similarity: 0,
    }));
  }

  return all
    .map((r) => ({
      tweetText: r.tweetText,
      replyText: r.replyText,
      engagement: r.engagement,
      similarity: cosine(qvec, r.embedding),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}
