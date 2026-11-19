import Link from "next/link";
import { notFound } from "next/navigation";
import { getTitleBySlug, listVideosForTitle, type Kind, type Video } from "@/lib/content";
import { getViewer } from "@/lib/viewer";
import { env } from "@/lib/env";
import { Poster } from "./Poster";
import { EmptyState } from "./EmptyState";

function groupBySeason(videos: Video[]) {
  const groups = new Map<string, Video[]>();
  for (const v of videos) {
    const key = v.season != null ? `Season ${v.season}` : "Episodes";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(v);
  }
  return [...groups.entries()];
}

function numberLabel(v: Video) {
  if (v.season != null && v.episode != null) return `S${v.season}E${v.episode}`;
  if (v.episode != null) return `E${v.episode}`;
  return "▶";
}

export async function TitleView({ kind, slug }: { kind: Kind; slug: string }) {
  const title = await getTitleBySlug(kind, slug);
  if (!title) notFound();
  const [videos, viewer] = await Promise.all([listVideosForTitle(title.id), getViewer()]);
  const canWatch = !!viewer?.canWatch;
  const isShow = kind === "show";
  const groups = isShow ? groupBySeason(videos) : [["Reactions", videos] as [string, Video[]]];

  return (
    <>
      <div className="crumbs">
        <Link href={isShow ? "/tv" : "/movies"}>{isShow ? "TV Shows" : "Movies"}</Link>
        <span aria-hidden="true">/</span>
        <span>{title.name}</span>
      </div>

      <section className="title-hero">
        <Poster title={title} />
        <div>
          <h1 className="display">{title.name}</h1>
          <span className="muted">
            {title.year ? `${title.year} · ` : ""}
            {videos.length} {isShow ? (videos.length === 1 ? "episode reaction" : "episode reactions") : videos.length === 1 ? "reaction" : "reactions"}
          </span>
          {title.description ? <p className="desc">{title.description}</p> : <div style={{ height: 16 }} />}
          {videos[0] && (
            <Link className="btn btn-primary" href={`/watch/${videos[0].id}`}>
              ▶ {isShow ? "Start from the first episode" : "Watch the reaction"}
            </Link>
          )}
          {!canWatch && (
            <p className="muted" style={{ marginTop: 12 }}>
              {viewer ? (
                <>
                  Reactions are for patrons.{" "}
                  <a href={env.patreonPageUrl} target="_blank" rel="noopener noreferrer">
                    Join on Patreon
                  </a>{" "}
                  to watch.
                </>
              ) : (
                <>
                  Patrons can watch every reaction. <a href={`/api/auth/login?next=${encodeURIComponent(isShow ? `/tv/${slug}` : `/movies/${slug}`)}`}>Log in with Patreon</a>.
                </>
              )}
            </p>
          )}
        </div>
      </section>

      {videos.length === 0 ? (
        <EmptyState heading="No reactions yet">
          {isShow ? `${title.name} episode reactions will show up here.` : `The ${title.name} reaction will show up here.`}
        </EmptyState>
      ) : (
        groups.map(([label, list]) => (
          <section className="season" key={label}>
            <h2 className="display">{label}</h2>
            <ul className="episodes">
              {list.map((v) => (
                <li key={v.id}>
                  <Link className="episode" href={`/watch/${v.id}`}>
                    <span className="num">{numberLabel(v)}</span>
                    <span className="name">
                      {v.label}
                      {v.description ? <span className="sub">{v.description.slice(0, 120)}{v.description.length > 120 ? "…" : ""}</span> : null}
                    </span>
                    <span className="state">
                      {v.durationMin ? `${v.durationMin} min · ` : ""}
                      {canWatch ? "Watch" : "🔒 Patrons"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
