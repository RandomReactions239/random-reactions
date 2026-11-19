import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { env } from "./env";

export const SESSION_COOKIE = "rr_session";
export const STATE_COOKIE = "rr_oauth_state";
const SESSION_DAYS = 30;

/* ---------- Signed session cookie: holds only the Patreon user id + expiry ---------- */

type SessionPayload = { uid: string; exp: number };

function b64url(buf: Buffer | string) {
  return Buffer.from(buf).toString("base64url");
}

function sign(data: string) {
  return createHmac("sha256", env.sessionSecret).update(data).digest("base64url");
}

export function createSessionValue(uid: string): { value: string; maxAge: number } {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const payload: SessionPayload = { uid, exp: Math.floor(Date.now() / 1000) + maxAge };
  const data = b64url(JSON.stringify(payload));
  return { value: `${data}.${sign(data)}`, maxAge };
}

export function verifySessionValue(value: string | undefined): SessionPayload | null {
  if (!value) return null;
  const [data, sig] = value.split(".");
  if (!data || !sig) return null;
  const expected = Buffer.from(sign(data));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const p = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SessionPayload;
    if (typeof p.uid !== "string" || typeof p.exp !== "number") return null;
    if (p.exp < Math.floor(Date.now() / 1000)) return null;
    return p;
  } catch {
    return null;
  }
}

export async function readSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  return verifySessionValue(jar.get(SESSION_COOKIE)?.value);
}

export const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  get secure() {
    return env.siteUrl.startsWith("https://");
  },
};

export function randomToken(bytes = 24) {
  return randomBytes(bytes).toString("base64url");
}

/* ---------- Encrypt Patreon tokens before they go in the database ---------- */

function tokenKey() {
  return createHash("sha256").update(`${env.sessionSecret}:patreon-tokens`).digest();
}

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", tokenKey(), iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), ct].map((b) => b.toString("base64url")).join(".");
}

export function decrypt(packed: string | null | undefined): string | null {
  if (!packed) return null;
  try {
    const [iv, tag, ct] = packed.split(".").map((p) => Buffer.from(p, "base64url"));
    const d = createDecipheriv("aes-256-gcm", tokenKey(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(ct), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}
