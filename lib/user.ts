// Single-user MVP helper. In mock mode we auto-provision the default handle so
// the app works with zero login. Live mode populates tokens via OAuth.
import { prisma } from "./db";
import { env } from "./env";
import type { User } from "@prisma/client";

const DEFAULT_TONE = {
  voice: "Direct, builder-to-builder, lightly witty, technically credible. Short sentences. No hype.",
  dos: ["add one concrete insight", "reference real tradeoffs", "be specific"],
  donts: ["generic praise", "sales pitch", "emoji spam", "links"],
};

export async function getOrCreateDefaultUser(): Promise<User> {
  // Single-user MVP: return the existing user regardless of handle (the OAuth
  // callback updates xUsername to the real X handle, so we must not key the
  // lookup on a fixed name). Only create one if none exists yet.
  const existing = await prisma.user.findFirst({ orderBy: { createdAt: "asc" } });
  if (existing) return existing;
  return prisma.user.create({
    data: {
      xUsername: env.xDefaultUsername,
      displayName: env.xDefaultUsername,
      toneProfile: DEFAULT_TONE,
    },
  });
}
