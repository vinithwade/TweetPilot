import { Worker } from "bullmq";
import { connection } from "./connection";
import { POLL_QUEUE, ENGAGEMENT_QUEUE } from "./queues";
import { ingestForDefaultUser } from "../ingest";
import { trackEngagement } from "../engagement";
import { logger } from "../logger";

export function startWorkers(): { pollWorker: Worker; engagementWorker: Worker } {
  const pollWorker = new Worker(
    POLL_QUEUE,
    async () => {
      const res = await ingestForDefaultUser();
      logger.info(res, "poll job done");
      return res;
    },
    { connection },
  );

  const engagementWorker = new Worker(
    ENGAGEMENT_QUEUE,
    async () => {
      const res = await trackEngagement();
      logger.info(res, "engagement job done");
      return res;
    },
    { connection },
  );

  for (const w of [pollWorker, engagementWorker]) {
    w.on("failed", (job, err) => logger.error({ job: job?.name, err }, "job failed"));
  }

  return { pollWorker, engagementWorker };
}
