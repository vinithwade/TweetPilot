import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ReplyComposer } from "@/components/ReplyComposer";

export const dynamic = "force-dynamic";

export default async function ReplyPage({
  params,
}: {
  params: Promise<{ tweetId: string }>;
}) {
  const { tweetId } = await params;
  const tweet = await prisma.tweet.findUnique({
    where: { id: tweetId },
    include: { score: true },
  });
  if (!tweet) notFound();

  return (
    <div>
      <Link href="/inbox" className="text-sm text-[var(--muted)] hover:text-[var(--foreground)]">
        ← Back to inbox
      </Link>

      <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--panel)] p-4">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-semibold">{tweet.authorName ?? tweet.authorUsername}</span>
          <span className="text-[var(--muted)]">@{tweet.authorUsername}</span>
          {tweet.authorVerified && <span className="text-[var(--accent)]">✓</span>}
          {tweet.score && (
            <span className="ml-auto text-xs text-[var(--muted)]">score {Math.round(tweet.score.finalScore)}</span>
          )}
        </div>
        <p className="mt-2 text-[15px] leading-snug whitespace-pre-wrap">{tweet.text}</p>
        {tweet.authorBio && <p className="mt-2 text-xs text-[var(--muted)]">{tweet.authorBio}</p>}
      </div>

      <ReplyComposer tweetId={tweet.id} />
    </div>
  );
}
