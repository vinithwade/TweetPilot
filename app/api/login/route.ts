import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { env } from "@/lib/env";

export async function POST(req: NextRequest) {
  const { password } = await req.json().catch(() => ({ password: "" }));
  if (!env.appPassword || password !== env.appPassword) {
    return NextResponse.json({ ok: false, error: "wrong password" }, { status: 401 });
  }
  const jar = await cookies();
  jar.set("app_auth", env.appAuthToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return NextResponse.json({ ok: true });
}
