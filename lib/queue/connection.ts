import type { ConnectionOptions } from "bullmq";
import { env } from "../env";

// Parsed connection options for BullMQ. Using options (not a shared IORedis
// instance) avoids the dual-ioredis type clash and defers connecting until a
// Queue/Worker actually uses it. maxRetriesPerRequest must be null for BullMQ.
const u = new URL(env.redisUrl);
export const connection: ConnectionOptions = {
  host: u.hostname || "localhost",
  port: u.port ? Number(u.port) : 6379,
  username: u.username || undefined,
  password: u.password || undefined,
  maxRetriesPerRequest: null,
};
