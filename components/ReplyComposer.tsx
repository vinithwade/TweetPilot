"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Drafts {
  draft1: string;
  draft2: string;
  draft3: string;
  groundedBy: number;
}

const LABELS = ["Founder take", "Funny / Gen-Z", "Thoughtful builder"];

export function ReplyComposer({ tweetId }: { tweetId: string }) {
  const router = useRouter();
  const [thought, setThought] = useState("");
  const [drafts, setDrafts] = useState<Drafts | null>(null);
  const [selectedBase, setSelectedBase] = useState<string>("");
  const [finalText, setFinalText] = useState("");
  const [generating, setGenerating] = useState(false);
  const [posting, setPosting] = useState(false);
  const [allowLink, setAllowLink] = useState(false);
  const [violations, setViolations] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [posted, setPosted] = useState<string | null>(null);

  async function generate() {
    setGenerating(true);
    setError(null);
    setViolations([]);
    try {
      const res = await fetch("/api/drafts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tweetId, thought }),
      });
      const data = await res.json();
      if (data.ok) setDrafts(data.drafts);
      else setError(data.error ?? "generation failed");
    } catch {
      setError("network error");
    } finally {
      setGenerating(false);
    }
  }

  function pick(text: string) {
    setSelectedBase(text);
    setFinalText(text);
    setViolations([]);
  }

  async function post() {
    setPosting(true);
    setError(null);
    setViolations([]);
    try {
      const res = await fetch("/api/post", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tweetId, text: finalText, selectedDraft: selectedBase, allowLink }),
      });
      const data = await res.json();
      if (data.ok) {
        setPosted(data.postedTweetId);
      } else if (data.violations) {
        setViolations(data.violations);
      } else {
        setError(data.error ?? "post failed");
      }
    } catch {
      setError("network error");
    } finally {
      setPosting(false);
    }
  }

  if (posted) {
    return (
      <div className="mt-5 rounded-lg border border-[var(--good)] bg-[var(--panel)] p-5 text-center">
        <p className="text-[var(--good)] font-medium">Reply posted ✓</p>
        <p className="mt-1 text-xs text-[var(--muted)]">posted id: {posted}</p>
        <button
          onClick={() => router.push("/inbox")}
          className="mt-4 rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white"
        >
          Back to inbox
        </button>
      </div>
    );
  }

  const over = finalText.length > 280;

  return (
    <div className="mt-5 space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Your rough thought</label>
        <textarea
          value={thought}
          onChange={(e) => setThought(e.target.value)}
          placeholder="e.g. agree — the missing layer is trust + approval, not intelligence"
          rows={2}
          className="w-full rounded-md border border-[var(--border)] bg-[var(--panel2)] p-3 text-sm outline-none focus:border-[var(--accent)]"
        />
        <button
          onClick={generate}
          disabled={generating}
          className="mt-2 rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {generating ? "Generating…" : drafts ? "Regenerate" : "Generate replies"}
        </button>
      </div>

      {drafts && (
        <div className="space-y-2">
          <p className="text-xs text-[var(--muted)]">
            Pick one to edit{drafts.groundedBy > 0 ? ` · grounded by ${drafts.groundedBy} past replies` : ""}
          </p>
          {[drafts.draft1, drafts.draft2, drafts.draft3].map((d, i) =>
            d ? (
              <button
                key={i}
                onClick={() => pick(d)}
                className={`block w-full text-left rounded-md border p-3 text-sm transition ${
                  selectedBase === d
                    ? "border-[var(--accent)] bg-[var(--panel2)]"
                    : "border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)]"
                }`}
              >
                <span className="block text-[10px] uppercase tracking-wide text-[var(--muted)] mb-1">
                  {LABELS[i]}
                </span>
                {d}
              </button>
            ) : null,
          )}
        </div>
      )}

      {selectedBase && (
        <div>
          <label className="block text-sm font-medium mb-1">Edit &amp; approve</label>
          <textarea
            value={finalText}
            onChange={(e) => setFinalText(e.target.value)}
            rows={3}
            className="w-full rounded-md border border-[var(--border)] bg-[var(--panel2)] p-3 text-sm outline-none focus:border-[var(--accent)]"
          />
          <div className="mt-1 flex items-center justify-between text-xs">
            <label className="flex items-center gap-1 text-[var(--muted)]">
              <input type="checkbox" checked={allowLink} onChange={(e) => setAllowLink(e.target.checked)} />
              I intentionally added a link
            </label>
            <span className={over ? "text-[var(--bad)]" : "text-[var(--muted)]"}>{finalText.length}/280</span>
          </div>

          {violations.length > 0 && (
            <ul className="mt-2 rounded-md border border-[var(--bad)] bg-[var(--panel)] p-3 text-xs text-[var(--bad)] space-y-1">
              {violations.map((v, i) => (
                <li key={i}>• {v}</li>
              ))}
            </ul>
          )}

          <button
            onClick={post}
            disabled={posting || over || !finalText.trim()}
            className="mt-3 rounded-md bg-[var(--good)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {posting ? "Posting…" : "Post reply"}
          </button>
        </div>
      )}

      {error && <p className="text-sm text-[var(--bad)]">{error}</p>}
    </div>
  );
}
