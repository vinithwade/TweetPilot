import { NextRequest, NextResponse } from "next/server";

// Password gate. When APP_PASSWORD is set, every route requires the app_auth
// cookie — EXCEPT the OAuth callback (X must reach it) and the login flow.
// Page requests are rewritten to /login (keeps the URL, host-agnostic so it
// works behind a tunnel); API requests get a 401.

const EXEMPT = ["/login", "/api/login", "/api/auth/x/callback"];

export function middleware(req: NextRequest) {
  const password = process.env.APP_PASSWORD ?? "";
  if (!password) return NextResponse.next(); // gate disabled (pure local dev)

  const { pathname } = req.nextUrl;
  if (EXEMPT.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    return NextResponse.next();
  }

  const token = req.cookies.get("app_auth")?.value;
  if (token && token === (process.env.APP_AUTH_TOKEN ?? "")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  return NextResponse.rewrite(new URL("/login", req.url));
}

export const config = {
  // Run on everything except Next internals and static assets.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sw.js|icon.png|.*\\.png|.*\\.ico|.*\\.svg).*)"],
};
