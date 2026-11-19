import { NextResponse, type NextRequest } from "next/server";
import { authorizeUrl } from "@/lib/patreon";
import { STATE_COOKIE, cookieBase, randomToken } from "@/lib/session";

export const dynamic = "force-dynamic";

function safeNext(n: string | null | undefined): string {
  return n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : "/";
}

export async function GET(req: NextRequest) {
  const next = safeNext(req.nextUrl.searchParams.get("next"));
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
