"use client";

import { useState } from "react";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      const path = window.location.pathname;
      window.location.href = path === "/login" ? "/inbox" : path;
    } else {
      setError("Wrong password.");
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <form onSubmit={submit} className="w-full max-w-xs rounded-lg border border-[var(--border)] bg-[var(--panel)] p-6">
        <h1 className="text-lg font-semibold mb-1">
          Reply<span className="text-[var(--accent)]">OS</span>
        </h1>
        <p className="text-sm text-[var(--muted)] mb-4">Enter the app password to continue.</p>
        <input
          type="password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="w-full rounded-md border border-[var(--border)] bg-[var(--panel2)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
        />
        {error && <p className="mt-2 text-xs text-[var(--bad)]">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="mt-3 w-full rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {busy ? "Checking…" : "Unlock"}
        </button>
      </form>
    </div>
  );
}
