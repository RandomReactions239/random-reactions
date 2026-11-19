import Link from "next/link";
import { env } from "@/lib/env";
import { getViewer } from "@/lib/viewer";
import { NavTabs } from "./NavTabs";

export async function SiteHeader() {
  const viewer = await getViewer().catch(() => null);

  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Link href="/" className="logo" aria-label="Random Reactions home">
          <span className="logo-card" aria-hidden="true">♠</span>
          <span className="logo-text display">
            Random <span>Reactions</span>
          </span>
        </Link>

        <NavTabs />

        <div className="header-end">
          <a className="btn btn-ghost btn-sm" href={env.youtubeUrl} target="_blank" rel="noopener noreferrer">
            ▶ YouTube
          </a>
          {viewer ? (
            <>
              {viewer.isAdmin && (
                <Link className="btn btn-sm" href="/admin">
                  Admin
                </Link>
              )}
              <Link className="who" href="/account">
                {viewer.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="avatar" src={viewer.imageUrl} alt="" />
                ) : null}
                <span>{viewer.name.split(" ")[0]}</span>
              </Link>
            </>
          ) : (
            <a className="btn btn-patreon btn-sm" href="/api/auth/login">
              Log in with Patreon
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
