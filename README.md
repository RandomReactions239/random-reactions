# Random Reactions

A patron-only reaction site. Anyone can browse the TV Shows and Movies tabs, but only active patrons of your Patreon (and you) can play videos. You add and edit everything from `/admin` on the live site.

**Built with:** Next.js · Patreon login · Vimeo (domain-restricted embeds) · Neon Postgres · Vercel

---

## How it works

- **Library:** `/tv` and `/movies` show your titles as cards. Each title has its own page (`/tv/true-detective`), and each reaction has its own page (`/watch/12`).
- **Log in with Patreon:** visitors sign in with Patreon. The site asks Patreon whether they're an `active_patron` of *your* campaign, and it checks again every 6 hours. Someone who cancels loses access at the next check.
- **Protected playback:** the Vimeo player is only put on the page for patrons. Your Vimeo videos are set to play **only on your domain**, so a copied player link won't work on other sites.
- **Admin:** `/admin` lets you add, edit, hide and delete movies, shows and episode reactions. Only Patreon accounts listed in `ADMIN_PATREON_USER_IDS` can open it.

---

## Setup (about 30–45 minutes, one time)

### 1. Put the code on GitHub
1. Create a free account at github.com, then click **New repository** and name it `random-reactions` (Private is fine).
2. Click **uploading an existing file** and drag in everything from this folder. Leave out `node_modules` if you ever create one.
3. Click **Commit changes**.

### 2. Create the site on Vercel
1. Sign up at vercel.com with your GitHub account.
2. Click **Add New → Project**, pick `random-reactions` and click **Deploy**. The first deploy will fail because settings are missing. That's expected.
3. Note your site's address, e.g. `https://random-reactions.vercel.app`.

### 3. Add the database (free)
1. In your Vercel project, open **Storage → Create Database → Neon** (Postgres) and connect it to the project. This adds `DATABASE_URL` for you.
2. Click **Open in Neon**, go to **SQL Editor**, paste the whole of `db/schema.sql` and click **Run**. This creates the tables and your four shows: True Detective, Game of Thrones, The Boys and Chernobyl.

### 4. Create your Patreon API client
1. Go to https://www.patreon.com/portal/registration/register-clients and click **Create Client**.
2. Fill in the app name (Random Reactions) and description, and set **Redirect URIs** to
   `https://YOUR-SITE.vercel.app/api/auth/callback`
   For local testing, also add `http://localhost:3000/api/auth/callback` on a new line.
3. Save. Copy the **Client ID** and **Client Secret**.
4. Find your **campaign ID**. On the same page, copy the **Creator's Access Token**, then run this in a terminal (on Windows, use PowerShell and type `curl.exe`):
   ```
   curl -H "Authorization: Bearer YOUR_CREATOR_TOKEN" https://www.patreon.com/api/oauth2/v2/campaigns
   ```
   The number after `"id":` in the result is your campaign ID.

### 5. Set up Vimeo
Vimeo's domain restriction needs a paid plan (Starter or higher). For **each** video:
1. Upload it to Vimeo.
2. Open **Privacy**. Set **Who can watch** to **Hide from Vimeo**, and set **Where can this be embedded?** to **Specific domains**. Add your site's domain, e.g. `random-reactions.vercel.app`, and your own domain if you add one later.
3. Copy the video's link (e.g. `https://vimeo.com/123456789`). You'll paste it in `/admin`.

> Tip: In Vimeo you can set these privacy options as your **upload defaults** so every new video is protected automatically.

### 6. Add the settings to Vercel
In Vercel, open **Settings → Environment Variables** and add these. `.env.example` explains each one.

| Name | Value |
|---|---|
| `SITE_URL` | `https://YOUR-SITE.vercel.app` (no slash at the end) |
| `SESSION_SECRET` | A long random string. Run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` or use any password generator (64+ characters). |
| `PATREON_CLIENT_ID` | from step 4 |
| `PATREON_CLIENT_SECRET` | from step 4 |
| `PATREON_CAMPAIGN_ID` | from step 4 |
| `PATREON_PAGE_URL` | your Patreon page, e.g. `https://www.patreon.com/RandomReactions` |
| `YOUTUBE_URL` | `https://www.youtube.com/@RandomReactions239` |
| `ADMIN_PATREON_USER_IDS` | leave empty for now |

Then go to **Deployments**, open the latest one and click **Redeploy**.

### 7. Make yourself the admin
1. Open your site and click **Log in with Patreon**. Use your creator account.
2. Go to `/account` and copy the **Patreon user ID** shown there.
3. Paste it into `ADMIN_PATREON_USER_IDS` in Vercel and redeploy. To add more admins later, separate the IDs with commas.
4. An **Admin** button now appears in the header.

---

## Adding content

- **New movie or show:** open **Admin**, scroll to **Add a movie or TV show**, choose the tab and click **Add title**.
- **New reaction:** click a title in Admin, then fill in **Add an episode reaction** with the season, episode, title and Vimeo link.
- **Hide something without deleting it:** untick **Show on the site**.
- **Poster art:** paste an `https://` image link into **Poster image link**. Leave it blank to use the playing-card design.

Changes show up on the site right away. You don't need to redeploy.

---

## Using your own domain
In Vercel, open **Settings → Domains** and add your domain. Then:
1. Change `SITE_URL` to the new address and redeploy.
2. Add `https://yourdomain.com/api/auth/callback` to your Patreon client's Redirect URIs.
3. Add the domain to each Vimeo video's allowed embed domains.

---

## Running it on your computer (optional)
Needs Node.js 20 or newer.
```
npm install
cp .env.example .env.local   # then fill it in, with SITE_URL=http://localhost:3000
npm run dev
```
Open http://localhost:3000. Add `localhost` to the Vimeo allowed domains if you want videos to play locally.

---

## What this protects against, and what it doesn't
- ✅ Non-patrons can't get the video player or the Vimeo IDs from your site.
- ✅ Vimeo links copied by a patron won't play on any other website.
- ✅ Cancelled patrons lose access within about 6 hours.
- ⚠️ A patron could still screen-record. No web player can fully stop that.
- ⚠️ Vimeo domain restriction blocks other *websites*. Someone with the link could still try to open the player directly. Choosing **Hide from Vimeo** and keeping the IDs patron-only makes that hard. For signed, expiring video links, you'd switch to Bunny Stream, Mux or Cloudflare Stream later.

## Project map
```
db/schema.sql                Database tables and the four starting shows
src/app/tv, src/app/movies   The two tabs and each title's page
src/app/watch/[id]           One page per reaction (player or "patrons only")
src/app/admin                Admin pages and the save/delete actions
src/app/api/auth             Patreon login, callback and logout
src/lib/viewer.ts            Who's logged in, and the 6-hourly patron re-check
src/lib/patreon.ts           Patreon API calls
src/app/globals.css          The joker theme (colors at the top)
```
