// Side-effect module: load .env before any lib/env evaluation.
// Imported first in standalone scripts (Next.js loads .env itself).
import process from "node:process";

try {
  process.loadEnvFile(`${process.cwd()}/.env`);
} catch {
  console.warn("[loadenv] no .env file found; relying on process env");
}
