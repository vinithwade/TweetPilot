import Link from "next/link";
import { prisma } from "@/lib/db";
import { getOrCreateDefaultUser } from "@/lib/user";
import { RefreshButton } from "@/components/RefreshButton";
import { InboxActions } from "@/components/InboxActions";

export const dynamic = "force-dynamic";

function scoreColor(score: number): string {
  if (score >= 75) return "var(--good)";
  if (score >= 50) return "var(--accent)";
  if (score >= 25) return "var(--warn)";
  return "var(--bad)";
}

export default async function InboxPage() {
  await getOrCreateDefaultUser();

  const tweets = await prisma.tweet.findMany({
    where: {
      score: { isNot: null },
      drafts: { none: { status: { in: ["posted", "skipped"] } } },
    },
    include: { score: true },
    orderBy: { score: { finalScore: "desc" } },
    take: 30,
  });

  const postedCount = await prisma.replyDraft.count({ where: { status: "posted" } });

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-semibold">Today&apos;s Opportunities</h1>
          <p className="text-sm text-[var(--muted)]">
            {tweets.length} ranked · {postedCount} replied
          </p>
        </div>
        <RefreshButton />
      </div>

      {tweets.length === 0 ? (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--panel)] p-8 text-center text-[var(--muted)]">
          No opportunities yet. Click <span className="text-[var(--foreground)]">Refresh</span> to pull tweets,
          or add accounts in <Link href="/settings" className="text-[var(--accent)]">Settings</Link>.
        </div>
      ) : (
        <ul className="space-y-3">
          {tweets.map((t) => {
            const score = Math.round(t.score?.finalScore ?? 0);
            return (
              <li key={t.id} className="rounded-lg border border-[var(--border)] bg-[var(--panel)] p-4">
                <div className="flex items-start gap-3">
                  <div
                    className="shrink-0 w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm border"
                    style={{ color: scoreColor(score), borderColor: scoreColor(score) }}
                  >
                    {score}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-semibold">{t.authorName ?? t.authorUsername}</span>
                      <span className="text-[var(--muted)]">@{t.authorUsername}</span>
                      {t.authorVerified && <span className="text-[var(--accent)]">✓</span>}
                      <span className="ml-auto text-xs uppercase tracking-wide text-[var(--muted)]">{t.source}</span>
                    </div>
                    <p className="mt-1 text-[15px] leading-snug whitespace-pre-wrap">{t.text}</p>
                    {t.score?.reason && (
                      <p className="mt-2 text-xs text-[var(--muted)]">
                        <span className="text-[var(--foreground)]">Why:</span> {t.score.reason}
                      </p>
                    )}
                    <InboxActions tweetId={t.id} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
