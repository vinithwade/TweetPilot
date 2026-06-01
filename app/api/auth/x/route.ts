import { NextResponse } from "next/server";
import { TwitterApi } from "twitter-api-v2";
import { env, isLive } from "@/lib/env";
import { prisma } from "@/lib/db";

// Begin X OAuth 2.0 PKCE flow (live mode only). The PKCE verifier + state are
// stored server-side (keyed by state) so the callback works even when it's
// reached on a different origin (e.g. a public tunnel) — no cookies needed.
export async function GET() {
  if (!isLive) {
    return NextResponse.json(
      { ok: false, error: "X_MODE=mock — login not required. Set X_MODE=live + credentials to use." },
      { status: 400 },
    );
  }
  if (!env.xClientId || !env.xClientSecret) {
    return NextResponse.json({ ok: false, error: "X_CLIENT_ID / X_CLIENT_SECRET not set" }, { status: 500 });
  }

  const client = new TwitterApi({ clientId: env.xClientId, clientSecret: env.xClientSecret });
  const { url, codeVerifier, state } = client.generateOAuth2AuthLink(env.xCallbackUrl, {
    scope: ["tweet.read", "tweet.write", "users.read", "offline.access"],
  });

  await prisma.oAuthState.create({ data: { state, verifier: codeVerifier } });

  return NextResponse.redirect(url);
}
