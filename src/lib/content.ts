import "server-only";
import { sql } from "./db";

export type Kind = "movie" | "show";

export type Title = {
  id: number;
  kind: Kind;
  slug: string;
  name: string;
  year: string | null;
  description: string;
  posterUrl: string | null;
  sortOrder: number;
  published: boolean;
  videoCount: number;
};

export type Video = {
  id: number;
  titleId: number;
  label: string;
  season: number | null;
  episode: number | null;
  description: string;
  vimeoId: string;
  vimeoHash: string | null;
  durationMin: number | null;
  published: boolean;
};

function toTitle(r: Record<string, any>): Title {
  return {
    id: r.id,
    kind: r.kind,
    slug: r.slug,
    name: r.name,
    year: r.year ?? null,
    description: r.description ?? "",
    posterUrl: r.poster_url ?? null,
    sortOrder: r.sort_order ?? 0,
    published: !!r.published,
    videoCount: Number(r.video_count ?? 0),
  };
}

function toVideo(r: Record<string, any>): Video {
  return {
    id: r.id,
    titleId: r.title_id,
    label: r.label,
    season: r.season ?? null,
    episode: r.episode ?? null,
    description: r.description ?? "",
    vimeoId: r.vimeo_id,
    vimeoHash: r.vimeo_hash ?? null,
    durationMin: r.duration_min ?? null,
    published: !!r.published,
  };
}

/* ---------- Public reads (published only) ---------- */

export async function listTitles(kind: Kind): Promise<Title[]> {
  const rows = await sql`
    select t.*, (select count(*) from videos v where v.title_id = t.id and v.published) as video_count
    from titles t
    where t.kind = ${kind} and t.published
    order by t.sort_order asc, t.name asc`;
  return rows.map(toTitle);
}

export async function getTitleBySlug(kind: Kind, slug: string): Promise<Title | null> {
  const rows = await sql`
    select t.*, (select count(*) from videos v where v.title_id = t.id and v.published) as video_count
    from titles t
    where t.kind = ${kind} and t.slug = ${slug} and t.published
    limit 1`;
  return rows[0] ? toTitle(rows[0]) : null;
}

export async function listVideosForTitle(titleId: number, includeUnpublished = false): Promise<Video[]> {
  const rows = await sql`
    select * from videos
    where title_id = ${titleId} and (published or ${includeUnpublished})
    order by season asc nulls first, episode asc nulls last, created_at asc`;
  return rows.map(toVideo);
}

export async function getVideoWithTitle(id: number): Promise<{ video: Video; title: Title } | null> {
  const rows = await sql`
    select v.*, t.kind as t_kind, t.slug as t_slug, t.name as t_name, t.year as t_year,
           t.description as t_description, t.poster_url as t_poster_url, t.sort_order as t_sort_order,
           t.published as t_published
    from videos v join titles t on t.id = v.title_id
    where v.id = ${id} and v.published and t.published
    limit 1`;
  const r = rows[0];
  if (!r) return null;
  return {
    video: toVideo(r),
    title: toTitle({
      id: r.title_id, kind: r.t_kind, slug: r.t_slug, name: r.t_name, year: r.t_year,
      description: r.t_description, poster_url: r.t_poster_url, sort_order: r.t_sort_order,
      published: r.t_published,
    }),
  };
}

/* ---------- Admin reads (everything) ---------- */

export async function adminListTitles(): Promise<Title[]> {
  const rows = await sql`
    select t.*, (select count(*) from videos v where v.title_id = t.id) as video_count
    from titles t
    order by t.kind desc, t.sort_order asc, t.name asc`;
  return rows.map(toTitle);
}

export async function adminGetTitle(id: number): Promise<Title | null> {
  const rows = await sql`
    select t.*, (select count(*) from videos v where v.title_id = t.id) as video_count
    from titles t where t.id = ${id} limit 1`;
  return rows[0] ? toTitle(rows[0]) : null;
}

export async function adminGetVideo(id: number): Promise<Video | null> {
  const rows = await sql`select * from videos where id = ${id} limit 1`;
  return rows[0] ? toVideo(rows[0]) : null;
}

/* ---------- Helpers ---------- */

export function videoHeading(v: Pick<Video, "season" | "episode" | "label">): string {
  if (v.season != null && v.episode != null) return `S${v.season} · E${v.episode} — ${v.label}`;
  if (v.episode != null) return `Episode ${v.episode} — ${v.label}`;
  return v.label;
}

export function titleHref(t: Pick<Title, "kind" | "slug">): string {
  return t.kind === "show" ? `/tv/${t.slug}` : `/movies/${t.slug}`;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "title";
}

/** Accepts a Vimeo link or a bare ID. Handles private links (vimeo.com/123/abcd or ?h=abcd). */
export function parseVimeo(input: string): { id: string; hash: string | null } | null {
  const s = input.trim();
  if (/^\d{5,}$/.test(s)) return { id: s, hash: null };
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  if (!/(^|\.)vimeo\.com$/.test(u.hostname)) return null;
  const m = u.pathname.match(/(?:\/video)?\/(\d{5,})(?:\/([0-9a-f]{6,}))?/i);
  if (!m) return null;
  return { id: m[1], hash: m[2] || u.searchParams.get("h") || null };
}
