import "server-only";

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return v;
}

export const env = {
  get siteUrl() {
    return required("SITE_URL").replace(/\/+$/, "");
  },
  get databaseUrl() {
    return required("DATABASE_URL");
  },
  get sessionSecret() {
    const s = required("SESSION_SECRET");
    if (s.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters.");
    return s;
  },
  get patreonClientId() {
    return required("PATREON_CLIENT_ID");
  },
  get patreonClientSecret() {
    return required("PATREON_CLIENT_SECRET");
  },
  get patreonCampaignId() {
    return required("PATREON_CAMPAIGN_ID");
  },
  get patreonPageUrl() {
    return process.env.PATREON_PAGE_URL || "https://www.patreon.com";
  },
  get youtubeUrl() {
    return process.env.YOUTUBE_URL || "https://www.youtube.com/@RandomReactions239";
  },
  get adminIds(): string[] {
    return (process.env.ADMIN_PATREON_USER_IDS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  },
};
