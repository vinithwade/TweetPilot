"use client";

import { useState } from "react";

export function ToneEditor({ initialVoice }: { initialVoice: string }) {
  const [voice, setVoice] = useState(initialVoice);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setSaved(false);
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ voice }),
    });
    if ((await res.json()).ok) setSaved(true);
    setBusy(false);
  }

  return (
    <section>
      <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)] mb-2">Your voice</h2>
      <textarea
        value={voice}
        onChange={(e) => { setVoice(e.target.value); setSaved(false); }}
        rows={3}
        placeholder="Direct, builder-to-builder, lightly witty, technically credible. Short sentences. No hype."
        className="w-full rounded-md border border-[var(--border)] bg-[var(--panel2)] p-3 text-sm outline-none focus:border-[var(--accent)]"
      />
      <button
        onClick={save}
        disabled={busy}
        className="mt-2 rounded-md border border-[var(--border)] px-3 py-1.5 text-sm hover:border-[var(--accent)] disabled:opacity-50"
      >
        {busy ? "Saving…" : saved ? "Saved ✓" : "Save voice"}
      </button>
    </section>
  );
}
