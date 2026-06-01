import { prisma } from "@/lib/db";
import { getOrCreateDefaultUser } from "@/lib/user";
import { isLive } from "@/lib/env";
import { WatchlistManager } from "@/components/WatchlistManager";
import { MutesManager } from "@/components/MutesManager";
import { ToneEditor } from "@/components/ToneEditor";
import { PushToggle } from "@/components/PushToggle";

export const dynamic = "force-dynamic";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ auth?: string }>;
}) {
  const { auth } = await searchParams;
  const user = await getOrCreateDefaultUser();
  const accounts = await prisma.watchedAccount.findMany({
    where: { userId: user.id },
    orderBy: { priority: "desc" },
  });
  const mutes = await prisma.mute.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  const voice = ((user.toneProfile as Record<string, unknown> | null)?.voice as string) ?? "";
  const connected = Boolean(user.accessToken);

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-semibold">Settings</h1>

      {auth === "ok" && <p className="text-sm text-[var(--good)]">X account connected ✓</p>}
      {auth === "error" && <p className="text-sm text-[var(--bad)]">X connection failed — try again.</p>}

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)] mb-2">X account</h2>
        {isLive ? (
          <div className="flex items-center gap-3 text-sm">
            <span className={connected ? "text-[var(--good)]" : "text-[var(--muted)]"}>
              {connected ? `Connected as @${user.xUsername}` : "Not connected"}
            </span>
            <a href="/api/auth/x" className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-white">
              {connected ? "Reconnect" : "Connect X"}
            </a>
          </div>
        ) : (
          <p className="text-sm text-[var(--muted)]">
            Running in <span className="text-[var(--warn)]">mock mode</span> — no login needed. Set{" "}
            <code className="text-[var(--foreground)]">X_MODE=live</code> + credentials in{" "}
            <code className="text-[var(--foreground)]">.env</code> to post for real.
          </p>
        )}
      </section>

      <WatchlistManager initial={accounts} />
      <ToneEditor initialVoice={voice} />
      <MutesManager initial={mutes} />
      <PushToggle />
    </div>
  );
}
