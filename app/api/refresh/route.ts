import { NextResponse } from "next/server";
import { ingestForDefaultUser } from "@/lib/ingest";

export async function POST() {
  try {
    const summary = await ingestForDefaultUser();
    return NextResponse.json({ ok: true, summary });
  } catch (err) {
    const message = err instanceof Error ? err.message : "ingest failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
