import { Queue } from "bullmq";
import { connection } from "./connection";

export const POLL_QUEUE = "poll";
export const ENGAGEMENT_QUEUE = "engagement";

export const pollQueue = new Queue(POLL_QUEUE, { connection });
export const engagementQueue = new Queue(ENGAGEMENT_QUEUE, { connection });

// Register repeatable jobs (idempotent — safe to call on worker startup).
export async function scheduleRepeatables(): Promise<void> {
  await pollQueue.add(
    "poll-tick",
    {},
    { repeat: { every: 10 * 60 * 1000 }, jobId: "poll-tick", removeOnComplete: 50, removeOnFail: 50 },
  );
  await engagementQueue.add(
    "engagement-tick",
    {},
    { repeat: { every: 60 * 60 * 1000 }, jobId: "engagement-tick", removeOnComplete: 50, removeOnFail: 50 },
  );
}
