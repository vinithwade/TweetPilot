import "./loadenv";
import { ingestForDefaultUser } from "../lib/ingest";
import { prisma } from "../lib/db";

async function main() {
  const summary = await ingestForDefaultUser();
  console.log("Poll ingest:", summary);
  await prisma.$disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
