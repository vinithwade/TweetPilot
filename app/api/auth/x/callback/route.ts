import { NextRequest, NextResponse } from "next/server";
import { TwitterApi } from "twitter-api-v2";
import { env } from "@/lib/env";
import { prisma } from "@/lib/db";
import { getOrCreateDefaultUser } from "@/lib/user";
import { encrypt } from "@/lib/crypto";

// Complete X OAuth 2.0 PKCE flow: look up the verifier by state (stored
// server-side), exchange the code, store encrypted tokens, return to the app.
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");

  if (!code || !state) {
    return NextResponse.redirect(`${env.appUrl}/settings?auth=error`);
  }

  const row = await prisma.oAuthState.findUnique({ where: { state } });
  if (!row) {
    return NextResponse.redirect(`${env.appUrl}/settings?auth=error`);
  }

  try {
    const client = new TwitterApi({ clientId: env.xClientId, clientSecret: env.xClientSecret });
    const { client: logged, accessToken, refreshToken, expiresIn } = await client.loginWithOAuth2({
      code,
      codeVerifier: row.verifier,
      redirectUri: env.xCallbackUrl,
    });

    const me = await logged.v2.me({ "user.fields": ["username"] });
    const user = await getOrCreateDefaultUser();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        xUserId: me.data.id,
        xUsername: me.data.username,
        accessToken: encrypt(accessToken),
        refreshToken: refreshToken ? encrypt(refreshToken) : null,
        tokenExpiresAt: new Date(Date.now() + expiresIn * 1000),
      },
    });

    await prisma.oAuthState.delete({ where: { state } }).catch(() => {});
    return NextResponse.redirect(`${env.appUrl}/settings?auth=ok`);
  } catch {
    await prisma.oAuthState.delete({ where: { state } }).catch(() => {});
    return NextResponse.redirect(`${env.appUrl}/settings?auth=error`);
  }
}
