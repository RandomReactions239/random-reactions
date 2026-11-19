import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getVideoWithTitle, listVideosForTitle, titleHref, videoHeading } from "@/lib/content";
import { getViewer } from "@/lib/viewer";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

function parseId(raw: string) {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).id);
  const found = id ? await getVideoWithTitle(id).catch(() => null) : null;
  return { title: found ? `${found.title.name}: ${found.video.label}` : "Reaction not found" };
}

function vimeoSrc(id: string, hash: string | null) {
  const p = new URLSearchParams({ dnt: "1", title: "0", byline: "0", portrait: "0", color: "6be35a" });
  if (hash) p.set("h", hash);
  return `https://player.vimeo.com/video/${encodeURIComponent(id)}?${p.toString()}`;
}

export default async function WatchPage({ params }: Props) {
  const id = parseId((await params).id);
  if (!id) notFound();
  const found = await getVideoWithTitle(id);
  if (!found) notFound();
  const { video, title } = found;

  const [viewer, siblings] = await Promise.all([getViewer(), listVideosForTitle(title.id)]);
  const idx = siblings.findIndex((v) => v.id === video.id);
  const prev = idx > 0 ? siblings[idx - 1] : null;
  const next = idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null;
  const isShow = title.kind === "show";

  return (
    <>
      <div className="crumbs">
        <Link href={isShow ? "/tv" : "/movies"}>{isShow ? "TV Shows" : "Movies"}</Link>
        <span aria-hidden="true">/</span>
        <Link href={titleHref(title)}>{title.name}</Link>
        {isShow && (
          <>
            <span aria-hidden="true">/</span>
            <span>{video.season != null && video.episode != null ? `S${video.season}E${video.episode}` : video.label}</span>
          </>
        )}
      </div>

      <div className="player-frame">
        {viewer?.canWatch ? (
          // The Vimeo ID is only ever sent to patrons. Vimeo's domain restriction stops it playing anywhere else.
          <iframe
            src={vimeoSrc(video.vimeoId, video.vimeoHash)}
            title={`${title.name}: ${video.label}`}
            allow="autoplay; fullscreen; picture-in-picture; clipboard-write"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <div className="locked">
            <div className="inner">
              <div className="card-icon" aria-hidden="true">♥</div>
              <h2 className="display">Patrons only</h2>
              {viewer ? (
                <>
                  <p>
                    You're logged in as {viewer.name}, but Patreon doesn't show an active membership yet. Join, then come back and
                    refresh this page.
                  </p>
                  <div className="actions">
                    <a className="btn btn-patreon" href={env.patreonPageUrl} target="_blank" rel="noopener noreferrer">
                      Become a patron
                    </a>
                    <a className="btn" href={`/api/auth/login?next=/watch/${video.id}`}>
                      I just joined
                    </a>
                  </div>
                </>
              ) : (
                <>
                  <p>Log in with the Patreon account you support Random Reactions with to watch this reaction.</p>
                  <div className="actions">
                    <a className="btn btn-patreon" href={`/api/auth/login?next=/watch/${video.id}`}>
                      Log in with Patreon
                    </a>
                    <a className="btn" href={env.patreonPageUrl} target="_blank" rel="noopener noreferrer">
                      Become a patron
                    </a>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="watch-meta">
        <div>
          <h1 className="display">{isShow ? videoHeading(video) : video.label}</h1>
          <span className="muted">
            {title.name}
            {video.durationMin ? ` · ${video.durationMin} min` : ""}
          </span>
          {video.description ? <p className="desc">{video.description}</p> : null}
        </div>
        {(prev || next) && (
          <nav className="pager" aria-label={isShow ? "Episodes" : "Reactions"}>
            {prev && (
              <Link className="btn" href={`/watch/${prev.id}`}>
                ← {isShow ? "Previous episode" : "Previous"}
              </Link>
            )}
            {next && (
              <Link className="btn btn-primary" href={`/watch/${next.id}`}>
                {isShow ? "Next episode" : "Next"} →
              </Link>
            )}
          </nav>
        )}
      </div>
    </>
  );
}
