import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { xModeLabel } from "@/lib/x";
import { hasOpenAI } from "@/lib/env";
import { FetchPatch } from "@/components/FetchPatch";

export const metadata: Metadata = {
  title: "ReplyOS — Human-in-the-loop X reply assistant",
  description: "Find high-signal tweets, draft replies in your voice, approve before posting.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const mode = xModeLabel();
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <FetchPatch />
        <header className="border-b border-[var(--border)] bg-[var(--panel)]">
          <div className="mx-auto max-w-3xl px-4 h-14 flex items-center gap-6">
            <Link href="/inbox" className="font-bold tracking-tight text-lg">
              Reply<span className="text-[var(--accent)]">OS</span>
            </Link>
            <nav className="flex gap-4 text-sm text-[var(--muted)]">
              <Link href="/inbox" className="hover:text-[var(--foreground)]">Inbox</Link>
              <Link href="/settings" className="hover:text-[var(--foreground)]">Settings</Link>
            </nav>
            <div className="ml-auto flex items-center gap-2 text-xs">
              <span className={`rounded px-2 py-0.5 border border-[var(--border)] ${mode === "live" ? "text-[var(--good)]" : "text-[var(--warn)]"}`}>
                X: {mode}
              </span>
              <span className={`rounded px-2 py-0.5 border border-[var(--border)] ${hasOpenAI ? "text-[var(--good)]" : "text-[var(--muted)]"}`}>
                AI: {hasOpenAI ? "openai" : "fallback"}
              </span>
            </div>
          </div>
        </header>
        <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
