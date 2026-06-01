import OpenAI from "openai";
import { env, hasOpenAI } from "./env";
import { logger } from "./logger";

let client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!client) client = new OpenAI({ apiKey: env.openaiApiKey });
  return client;
}

export { hasOpenAI };

/** Chat completion that returns parsed JSON. Throws if no key (callers guard with hasOpenAI). */
export async function chatJSON<T>(system: string, user: string): Promise<T> {
  const res = await getClient().chat.completions.create({
    model: env.openaiChatModel,
    temperature: 0.4,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  const content = res.choices[0]?.message?.content ?? "{}";
  return JSON.parse(content) as T;
}

/** Plain chat completion returning text. */
export async function chatText(system: string, user: string, temperature = 0.7): Promise<string> {
  const res = await getClient().chat.completions.create({
    model: env.openaiChatModel,
    temperature,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  return res.choices[0]?.message?.content?.trim() ?? "";
}

/** Embedding vector for a string. Returns [] if no key. */
export async function embed(text: string): Promise<number[]> {
  if (!hasOpenAI) return [];
  try {
    const res = await getClient().embeddings.create({
      model: env.openaiEmbedModel,
      input: text.slice(0, 8000),
    });
    return res.data[0]?.embedding ?? [];
  } catch (err) {
    logger.warn({ err }, "embed failed");
    return [];
  }
}
