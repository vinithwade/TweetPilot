"use client";

import { useState } from "react";

interface Mute {
  id: string;
  kind: string;
  value: string;
}

export function MutesManager({ initial }: { initial: Mute[] }) {
  const [mutes, setMutes] = useState(initial);
  const [kind, setKind] = useState("author");
  const [value, setValue] = useState("");

  async function add() {
    if (!value.trim()) return;
    const res = await fetch("/api/mutes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, value }),
    });
    const data = await res.json();
    if (data.ok) {
      setMutes((m) => [data.mute, ...m.filter((x) => x.id !== data.mute.id)]);
      setValue("");
    }
  }

  async function remove(id: string) {
    await fetch("/api/mutes", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setMutes((m) => m.filter((x) => x.id !== id));
  }

  return (
    <section>
      <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)] mb-2">Mute / block</h2>
      <div className="flex flex-wrap gap-2 mb-3">
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value)}
          className="rounded-md border border-[var(--border)] bg-[var(--panel2)] px-2 py-1.5 text-sm"
        >
          <option value="author">author</option>
          <option value="keyword">keyword</option>
          <option value="topic">topic</option>
        </select>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={kind === "author" ? "@handle" : "word or topic"}
          className="rounded-md border border-[var(--border)] bg-[var(--panel2)] px-3 py-1.5 text-sm outline-none focus:border-[var(--accent)]"
        />
        <button onClick={add} className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm text-white">
          Mute
        </button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {mutes.map((m) => (
          <li key={m.id} className="flex items-center gap-2 text-xs rounded-full border border-[var(--border)] bg-[var(--panel)] px-3 py-1">
            <span className="text-[var(--muted)]">{m.kind}:</span>
            <span>{m.value}</span>
            <button onClick={() => remove(m.id)} className="text-[var(--bad)]">×</button>
          </li>
        ))}
        {mutes.length === 0 && <li className="text-sm text-[var(--muted)]">Nothing muted.</li>}
      </ul>
    </section>
  );
}
