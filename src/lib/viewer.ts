import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { sql } from "./db";
import { env } from "./env";
import { readSession, encrypt, decrypt } from "./session";
import { fetchIdentity, refreshTokens, UnauthorizedError, type PatreonIdentity, type Tokens } from "./patreon";

/** How often to re-ask Patreon whether someone is still a patron. */
const RECHECK_MS = 6 * 60 * 60 * 1000;
/** If Patreon can't be reached, trust the last answer for at most this long. */
const GRACE_MS = 3 * 24 * 60 * 60 * 1000;

export type Viewer = {
  id: string;
  name: string;
  imageUrl: string | null;
  isPatron: boolean;
  isAdmin: boolean;
  canWatch: boolean;
};

export async function saveUser(identity: PatreonIdentity, tokens: Tokens) {
  await sql`
    insert into users (patreon_id, name, image_url, is_patron, checked_at, access_token_enc, refresh_token_enc, token_expires_at)
    values (${identity.id}, ${identity.name}, ${identity.imageUrl}, ${identity.isActivePatron}, now(),
            ${encrypt(tokens.accessToken)}, ${tokens.refreshToken ? encrypt(tokens.refreshToken) : null}, ${tokens.expiresAt.toISOString()})
    on conflict (patreon_id) do update set
      name = excluded.name,
      image_url = excluded.image_url,
      is_patron = excluded.is_patron,
      checked_at = now(),
      access_token_enc = excluded.access_token_enc,
      refresh_token_enc = coalesce(excluded.refresh_token_enc, users.refresh_token_enc),
      token_expires_at = excluded.token_expires_at`;
}

async function recheck(row: Record<string, any>): Promise<boolean | null> {
  let access = decrypt(row.access_token_enc);
  const refresh = decrypt(row.refresh_token_enc);
  const expiresAt = row.token_expires_at ? new Date(row.token_expires_at).getTime() : 0;

  try {
    if ((!access || expiresAt < Date.now() + 60_000) && refresh) {
      const t = await refreshTokens(refresh);
      access = t.accessToken;
      await sql`
        update users set access_token_enc = ${encrypt(t.accessToken)},
          refresh_token_enc = ${t.refreshToken ? encrypt(t.refreshToken) : row.refresh_token_enc},
          token_expires_at = ${t.expiresAt.toISOString()}
        where patreon_id = ${row.patreon_id}`;
    }
    if (!access) return false;
    const identity = await fetchIdentity(access);
    await sql`
      update users set is_patron = ${identity.isActivePatron}, name = ${identity.name},
        image_url = ${identity.imageUrl}, checked_at = now()
      where patreon_id = ${row.patreon_id}`;
    return identity.isActivePatron;
  } catch (e) {
    if (e instanceof UnauthorizedError) {
      // They revoked access on Patreon: treat as not a patron until they log in again.
      await sql`update users set is_patron = false, checked_at = now() where patreon_id = ${row.patreon_id}`;
      return false;
    }
    return null; // Patreon unreachable: caller falls back to the last known answer.
  }
}

/** Who is looking at this page, and can they watch? Cached per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const session = await readSession();
  if (!session) return null;

  const rows = await sql`select * from users where patreon_id = ${session.uid} limit 1`;
  const row = rows[0];
  if (!row) return null;

  const isAdmin = env.adminIds.includes(row.patreon_id);
  let isPatron: boolean = !!row.is_patron;
  const age = Date.now() - new Date(row.checked_at).getTime();

  if (age > RECHECK_MS) {
    const fresh = await recheck(row);
    if (fresh !== null) isPatron = fresh;
    else if (age > GRACE_MS) isPatron = false;
  }

  return {
    id: row.patreon_id,
    name: row.name || "Patron",
    imageUrl: row.image_url ?? null,
    isPatron,
    isAdmin,
    canWatch: isPatron || isAdmin,
  };
});

export async function requireAdmin(): Promise<Viewer> {
  const v = await getViewer();
  if (!v) redirect("/api/auth/login?next=/admin");
  if (!v.isAdmin) redirect("/account");
  return v;
}
