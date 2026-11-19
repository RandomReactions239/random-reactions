import "server-only";
import { env } from "./env";

const AUTHORIZE_URL = "https://www.patreon.com/oauth2/authorize";
const TOKEN_URL = "https://www.patreon.com/api/oauth2/token";
const IDENTITY_URL =
  "https://www.patreon.com/api/oauth2/v2/identity" +
  "?include=memberships.campaign" +
  "&fields%5Buser%5D=full_name,image_url" +
  "&fields%5Bmember%5D=patron_status,currently_entitled_amount_cents";

export const SCOPES = "identity identity.memberships";

export function redirectUri() {
  return `${env.siteUrl}/api/auth/callback`;
}

export function authorizeUrl(state: string) {
  const p = new URLSearchParams({
    response_type: "code",
    client_id: env.patreonClientId,
    redirect_uri: redirectUri(),
    scope: SCOPES,
    state,
  });
  return `${AUTHORIZE_URL}?${p.toString()}`;
}

export type Tokens = { accessToken: string; refreshToken: string | null; expiresAt: Date };

async function tokenRequest(body: Record<string, string>): Promise<Tokens> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      ...body,
      client_id: env.patreonClientId,
      client_secret: env.patreonClientSecret,
    }).toString(),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Patreon token request failed (${res.status})`);
  const j = (await res.json()) as { access_token: string; refresh_token?: string; expires_in?: number };
  return {
    accessToken: j.access_token,
    refreshToken: j.refresh_token ?? null,
    expiresAt: new Date(Date.now() + (j.expires_in ?? 2678400) * 1000),
  };
}

export function exchangeCode(code: string) {
  return tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri() });
}

export function refreshTokens(refreshToken: string) {
  return tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });
}

export type PatreonIdentity = {
  id: string;
  name: string;
  imageUrl: string | null;
  isActivePatron: boolean;
};

/** Asks Patreon who this person is and whether they're an active patron of YOUR campaign. */
export async function fetchIdentity(accessToken: string): Promise<PatreonIdentity> {
  const res = await fetch(IDENTITY_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new Error(`Patreon identity request failed (${res.status})`);
  const j = (await res.json()) as {
    data: { id: string; attributes?: { full_name?: string; image_url?: string } };
    included?: Array<{
      id: string;
      type: string;
      attributes?: { patron_status?: string | null };
      relationships?: { campaign?: { data?: { id: string } | null } };
    }>;
  };
  const campaignId = env.patreonCampaignId;
  const isActivePatron = (j.included ?? []).some(
    (m) =>
      m.type === "member" &&
      m.relationships?.campaign?.data?.id === campaignId &&
      m.attributes?.patron_status === "active_patron",
  );
  return {
    id: j.data.id,
    name: j.data.attributes?.full_name || "Patron",
    imageUrl: j.data.attributes?.image_url || null,
    isActivePatron,
  };
}

export class UnauthorizedError extends Error {
  constructor() {
    super("Patreon token rejected");
  }
}
