import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { authorizeUrl } from "@/lib/patreon";
import { STATE_COOKIE, cookieBase, randomToken } from "@/lib/session";

export const dynamic = "force-dynamic";

function safeNext(n: string | null | undefined): string {
  return n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : "/";
}

export async function GET(req: NextRequest) {
  const next = safeNext(req.nextUrl.searchParams.get("next"));

  // Patreon always sends people back to SITE_URL. If this click came from a different
  // address (like a one-off Vercel deploy link), hop to SITE_URL first so the login
  // cookie is saved on the same address Patreon returns to.
  const site = new URL(env.siteUrl);
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? req.nextUrl.host;
  if (host && host !== site.host) {
    return NextResponse.redirect(`${env.siteUrl}/api/auth/login?next=${encodeURIComponent(next)}`);
  }

  const state = randomToken();
  const res = NextResponse.redirect(authorizeUrl(state));
  res.cookies.set(STATE_COOKIE, `${state}|${next}`, {
    httpOnly: cookieBase.httpOnly,
    sameSite: cookieBase.sameSite,
    path: cookieBase.path,
    secure: cookieBase.secure,
    maxAge: 10 * 60,
  });
  return res;
}
