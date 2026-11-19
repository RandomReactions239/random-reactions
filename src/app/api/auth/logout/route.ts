import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { SESSION_COOKIE } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST() {
  const res = NextResponse.redirect(`${env.siteUrl}/`, { status: 303 });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
