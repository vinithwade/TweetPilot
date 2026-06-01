import "./loadenv";
import { prisma } from "../lib/db";
import { getOrCreateDefaultUser } from "../lib/user";
import { ingestForDefaultUser } from "../lib/ingest";
import { rememberReply } from "../lib/memory";

const WATCHLIST = [
  { xUsername: "swyx", category: "engineer", priority: 80 },
  { xUsername: "levelsio", category: "founder", priority: 75 },
  { xUsername: "paulg", category: "vc", priority: 70 },
  { xUsername: "sama", category: "founder", priority: 65 },
  { xUsername: "alex_vc", category: "vc", priority: 60 },
];

const SEED_MEMORIES = [
  {
    tweetText: "AI agents are getting better but companies don't trust them.",
    replyText: "Exactly — capability isn't the gap anymore, control is. Approvals, audit logs, rollback. That's the unlock.",
  },
  {
    tweetText: "Most AI SaaS is a thin wrapper.",
    replyText: "The wrapper is the demo. The moat is the workflow you own + the data flywheel it creates.",
  },
];

async function main() {
  const user = await getOrCreateDefaultUser();
  console.log(`User: @${user.xUsername} (${user.id})`);

  for (const w of WATCHLIST) {
    await prisma.watchedAccount.upsert({
      where: { userId_xUsername: { userId: user.id, xUsername: w.xUsername } },
      update: { category: w.category, priority: w.priority },
      create: { userId: user.id, ...w },
    });
  }
  console.log(`Watchlist: ${WATCHLIST.length} accounts`);

  for (const m of SEED_MEMORIES) {
    const exists = await prisma.replyMemory.findFirst({
      where: { userId: user.id, replyText: m.replyText },
    });
    if (!exists) await rememberReply({ userId: user.id, ...m, engagement: 50 });
  }
  console.log(`Seeded ${SEED_MEMORIES.length} reply memories`);

  const summary = await ingestForDefaultUser();
  console.log("Ingest:", summary);

  await prisma.$disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
