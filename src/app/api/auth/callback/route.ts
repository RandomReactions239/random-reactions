import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { exchangeCode, fetchIdentity } from "@/lib/patreon";
import { SESSION_COOKIE, STATE_COOKIE, cookieBase, createSessionValue } from "@/lib/session";
import { saveUser } from "@/lib/viewer";

export const dynamic = "force-dynamic";

function fail(reason: string) {
  const res = NextResponse.redirect(`${env.siteUrl}/account?error=${encodeURIComponent(reason)}`);
  res.cookies.delete(STATE_COOKIE);
  return res;
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  if (params.get("error")) return fail("cancelled");

  const code = params.get("code");
  const state = params.get("state");
  const stored = req.cookies.get(STATE_COOKIE)?.value ?? "";
  const [expectedState, next = "/"] = stored.split("|");
  if (!code || !state || !expectedState || state !== expectedState) return fail("expired");

  try {
    const tokens = await exchangeCode(code);
    const identity = await fetchIdentity(tokens.accessToken);
    await saveUser(identity, tokens);

    const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/";
    const res = NextResponse.redirect(`${env.siteUrl}${safe}`);
    const session = createSessionValue(identity.id);
    res.cookies.set(SESSION_COOKIE, session.value, {
      httpOnly: cookieBase.httpOnly,
      sameSite: cookieBase.sameSite,
      path: cookieBase.path,
      secure: cookieBase.secure,
      maxAge: session.maxAge,
    });
    res.cookies.delete(STATE_COOKIE);
    return res;
  } catch (e) {
    console.error("Patreon login failed", e);
    return fail("patreon");
  }
}
