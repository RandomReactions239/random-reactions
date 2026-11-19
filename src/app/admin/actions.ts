"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { parseVimeo, slugify } from "@/lib/content";
import { requireAdmin } from "@/lib/viewer";

function str(fd: FormData, key: string, max = 2000) {
  return String(fd.get(key) ?? "").trim().slice(0, max);
}
function optInt(fd: FormData, key: string): number | null {
  const s = str(fd, key, 12);
  if (!s) return null;
  const n = Number(s);
  return Number.isInteger(n) && n >= 0 ? n : NaN;
}
function back(path: string, params: Record<string, string>): never {
  redirect(`${path}?${new URLSearchParams(params).toString()}`);
}
function refreshPublic() {
  revalidatePath("/", "layout");
}

/* ---------- Titles (movies and TV shows) ---------- */

export async function saveTitle(fd: FormData) {
  await requireAdmin();
  const id = optInt(fd, "id");
  const returnTo = id ? `/admin/titles/${id}` : "/admin";

  const kind = str(fd, "kind") === "movie" ? "movie" : "show";
  const name = str(fd, "name", 200);
  const slug = slugify(str(fd, "slug", 100) || name);
  const year = str(fd, "year", 20) || null;
  const description = str(fd, "description", 4000);
  const posterUrl = str(fd, "poster_url", 1000) || null;
  const sortOrder = optInt(fd, "sort_order") ?? 0;
  const published = fd.get("published") === "on";

  if (!name) back(returnTo, { error: "Give the title a name." });
  if (Number.isNaN(sortOrder)) back(returnTo, { error: "Order must be a whole number." });
  if (posterUrl && !/^https:\/\//i.test(posterUrl)) back(returnTo, { error: "The poster image link must start with https://" });

  let newId = id;
  try {
    if (id) {
      await sql`
        update titles set kind = ${kind}, name = ${name}, slug = ${slug}, year = ${year}, description = ${description},
          poster_url = ${posterUrl}, sort_order = ${sortOrder}, published = ${published}
        where id = ${id}`;
    } else {
      const rows = await sql`
        insert into titles (kind, name, slug, year, description, poster_url, sort_order, published)
        values (${kind}, ${name}, ${slug}, ${year}, ${description}, ${posterUrl}, ${sortOrder}, ${published})
        returning id`;
      newId = rows[0].id;
    }
  } catch (e: any) {
    if (String(e?.message ?? "").includes("titles_slug_key") || e?.code === "23505") {
      back(returnTo, { error: `The web address "${slug}" is already used by another title. Pick a different one.` });
    }
    console.error(e);
    back(returnTo, { error: "Couldn't save. Please try again." });
  }

  refreshPublic();
  back(`/admin/titles/${newId}`, { saved: id ? "Title updated." : "Title added. Now add its reactions below." });
}

export async function deleteTitle(fd: FormData) {
  await requireAdmin();
  const id = optInt(fd, "id");
  if (!id) back("/admin", { error: "Missing title." });
  await sql`delete from titles where id = ${id}`;
  refreshPublic();
  back("/admin", { saved: "Title and its reactions deleted." });
}

/* ---------- Videos (episode or movie reactions) ---------- */

export async function saveVideo(fd: FormData) {
  await requireAdmin();
  const id = optInt(fd, "id");
  const titleId = optInt(fd, "title_id");
  if (!titleId) back("/admin", { error: "Missing title." });
  const returnTo = id ? `/admin/videos/${id}` : `/admin/titles/${titleId}`;

  const label = str(fd, "label", 200);
  const season = optInt(fd, "season");
  const episode = optInt(fd, "episode");
  const durationMin = optInt(fd, "duration_min");
  const description = str(fd, "description", 4000);
  const published = fd.get("published") === "on";
  const vimeo = parseVimeo(str(fd, "vimeo", 500));

  if (!label) back(returnTo, { error: "Give the reaction a name, such as the episode title." });
  if (!vimeo) back(returnTo, { error: "That Vimeo link wasn't recognized. Paste the video's link from Vimeo, like https://vimeo.com/123456789." });
  if ([season, episode, durationMin].some((n) => Number.isNaN(n))) back(returnTo, { error: "Season, episode and length must be whole numbers." });

  try {
    if (id) {
      await sql`
        update videos set label = ${label}, season = ${season}, episode = ${episode}, description = ${description},
          vimeo_id = ${vimeo.id}, vimeo_hash = ${vimeo.hash}, duration_min = ${durationMin}, published = ${published}
        where id = ${id}`;
    } else {
      await sql`
        insert into videos (title_id, label, season, episode, description, vimeo_id, vimeo_hash, duration_min, published)
        values (${titleId}, ${label}, ${season}, ${episode}, ${description}, ${vimeo.id}, ${vimeo.hash}, ${durationMin}, ${published})`;
    }
  } catch (e) {
    console.error(e);
    back(returnTo, { error: "Couldn't save. Please try again." });
  }

  refreshPublic();
  back(`/admin/titles/${titleId}`, { saved: id ? "Reaction updated." : "Reaction added." });
}

export async function deleteVideo(fd: FormData) {
  await requireAdmin();
  const id = optInt(fd, "id");
  const titleId = optInt(fd, "title_id");
  if (!id || !titleId) back("/admin", { error: "Missing reaction." });
  await sql`delete from videos where id = ${id}`;
  refreshPublic();
  back(`/admin/titles/${titleId}`, { saved: "Reaction deleted." });
}
