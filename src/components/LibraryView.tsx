import Link from "next/link";
import { listTitles, titleHref, type Kind } from "@/lib/content";
import { getViewer } from "@/lib/viewer";
import { env } from "@/lib/env";
import { Poster } from "./Poster";
import { EmptyState } from "./EmptyState";

const COPY: Record<Kind, { heading: React.ReactNode; blurb: string; empty: string; unit: [string, string] }> = {
  show: {
    heading: (
      <>
        TV Show <em>Collections</em>
      </>
    ),
    blurb: "Episode-by-episode first-watch reactions. Pick a show to see every episode.",
    empty: "No TV shows yet. They'll show up here once they're added.",
    unit: ["episode", "episodes"],
  },
  movie: {
    heading: (
      <>
        Movie <em>Reactions</em>
      </>
    ),
    blurb: "Full-length first-watch movie reactions.",
    empty: "No movies yet. They'll show up here once they're added.",
    unit: ["reaction", "reactions"],
  },
};

export async function LibraryView({ kind }: { kind: Kind }) {
  const [titles, viewer] = await Promise.all([listTitles(kind), getViewer()]);
  const c = COPY[kind];

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="display">{c.heading}</h1>
          <p className="muted">{c.blurb}</p>
        </div>
        {!viewer?.canWatch && (
          <a className="btn btn-patreon" href={viewer ? env.patreonPageUrl : "/api/auth/login"} {...(viewer ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {viewer ? "Become a patron to watch" : "Log in with Patreon to watch"}
          </a>
        )}
      </div>

      {titles.length === 0 ? (
        <EmptyState heading="The deck is empty">{c.empty}</EmptyState>
      ) : (
        <div className="grid">
          {titles.map((t) => (
            <Link key={t.id} href={titleHref(t)} className="title-card">
              <Poster title={t} />
              <h2>{t.name}</h2>
              <span className="meta">
                {t.year ? `${t.year} · ` : ""}
                {t.videoCount} {t.videoCount === 1 ? c.unit[0] : c.unit[1]}
              </span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
