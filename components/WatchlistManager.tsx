"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Account {
  id: string;
  xUsername: string;
  category: string;
  priority: number;
}

const CATEGORIES = ["founder", "vc", "engineer", "devtools", "other"];

export function WatchlistManager({ initial }: { initial: Account[] }) {
  const router = useRouter();
  const [accounts, setAccounts] = useState(initial);
  const [username, setUsername] = useState("");
  const [category, setCategory] = useState("founder");
  const [priority, setPriority] = useState(60);
  const [busy, setBusy] = useState(false);

  async function add() {
    if (!username.trim()) return;
    setBusy(true);
    const res = await fetch("/api/watchlist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ xUsername: username, category, priority }),
    });
    const data = await res.json();
    if (data.ok) {
      setAccounts((a) => [...a.filter((x) => x.id !== data.account.id), data.account].sort((x, y) => y.priority - x.priority));
      setUsername("");
      router.refresh();
    }
    setBusy(false);
  }

  async function remove(id: string) {
    await fetch(`/api/watchlist/${id}`, { method: "DELETE" });
    setAccounts((a) => a.filter((x) => x.id !== id));
    router.refresh();
  }

  return (
    <section>
      <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)] mb-2">Watched accounts</h2>
      <div className="flex flex-wrap gap-2 mb-3">
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="@handle"
          className="rounded-md border border-[var(--border)] bg-[var(--panel2)] px-3 py-1.5 text-sm outline-none focus:border-[var(--accent)]"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-md border border-[var(--border)] bg-[var(--panel2)] px-2 py-1.5 text-sm"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <input
          type="number"
          min={0}
          max={100}
          value={priority}
          onChange={(e) => setPriority(Number(e.target.value))}
          className="w-20 rounded-md border border-[var(--border)] bg-[var(--panel2)] px-2 py-1.5 text-sm"
          title="priority 0-100"
        />
        <button
          onClick={add}
          disabled={busy}
          className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm text-white disabled:opacity-50"
        >
          Add
        </button>
      </div>
      <ul className="space-y-1">
        {accounts.map((a) => (
          <li key={a.id} className="flex items-center gap-2 text-sm rounded-md border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5">
            <span className="font-medium">@{a.xUsername}</span>
            <span className="text-xs text-[var(--muted)]">{a.category} · p{a.priority}</span>
            <button onClick={() => remove(a.id)} className="ml-auto text-xs text-[var(--bad)] hover:underline">
              remove
            </button>
          </li>
        ))}
        {accounts.length === 0 && <li className="text-sm text-[var(--muted)]">No accounts yet.</li>}
      </ul>
    </section>
  );
}
