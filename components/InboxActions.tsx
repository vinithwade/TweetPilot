"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export function InboxActions({ tweetId }: { tweetId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [done, setDone] = useState<string | null>(null);

  async function act(action: "skipped" | "saved") {
    await fetch("/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tweetId, action }),
    });
    setDone(action);
    start(() => router.refresh());
  }

  if (done === "skipped") return <p className="mt-3 text-xs text-[var(--muted)]">Skipped.</p>;

  return (
    <div className="mt-3 flex items-center gap-2">
      <button
        onClick={() => router.push(`/reply/${tweetId}`)}
        className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white"
      >
        Reply
      </button>
      <button
        onClick={() => act("skipped")}
        disabled={pending}
        className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-50"
      >
        Skip
      </button>
      <button
        onClick={() => act("saved")}
        disabled={pending}
        className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-50"
      >
        {done === "saved" ? "Saved ✓" : "Save"}
      </button>
    </div>
  );
}
