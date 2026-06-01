"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export function RefreshButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch("/api/refresh", { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        setMsg(`+${data.summary.newTweets} new`);
        start(() => router.refresh());
      } else {
        setMsg(data.error ?? "failed");
      }
    } catch {
      setMsg("network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      {msg && <span className="text-xs text-[var(--muted)]">{msg}</span>}
      <button
        onClick={refresh}
        disabled={loading || pending}
        className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {loading || pending ? "Refreshing…" : "Refresh"}
      </button>
    </div>
  );
}
