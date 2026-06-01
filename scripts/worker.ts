import "./loadenv";
import { startWorkers } from "../lib/queue/workers";
import { scheduleRepeatables } from "../lib/queue/queues";
import { logger } from "../lib/logger";

async function main() {
  startWorkers();
  await scheduleRepeatables();
  logger.info("Workers running: poll (every 10m), engagement (every 60m). Ctrl-C to stop.");
}

main().catch((err) => {
  logger.error({ err }, "worker startup failed");
  process.exit(1);
});
