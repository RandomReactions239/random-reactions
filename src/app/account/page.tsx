import type { Metadata } from "next";
import Link from "next/link";
import { getViewer } from "@/lib/viewer";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your account" };

const ERRORS: Record<string, string> = {
  cancelled: "Patreon login was cancelled. Try again whenever you're ready.",
  expired: "That login link expired. Please log in again.",
  patreon: "Patreon didn't respond as expected. Please try logging in again in a minute.",
};

type Props = { searchParams: Promise<{ error?: string }> };

export default async function AccountPage({ searchParams }: Props) {
  const { error } = await searchParams;
  const viewer = await getViewer();

  return (
    <>
      <div className="page-head">
        <h1 className="display">Your account</h1>
      </div>

      {error && <div className="notice notice-error">{ERRORS[error] ?? "Something went wrong logging in. Please try again."}</div>}

      {!viewer ? (
        <div className="panel">
          <h2>You're not logged in</h2>
          <p className="muted">Log in with Patreon to watch reactions. Your patron status is checked with Patreon automatically.</p>
          <a className="btn btn-patreon" href="/api/auth/login">
            Log in with Patreon
          </a>
        </div>
      ) : (
        <div className="panel">
          <h2>{viewer.name}</h2>
          <dl className="kv">
            <dt>Status</dt>
            <dd>
              {viewer.isPatron ? (
                <span className="badge badge-green">Active patron</span>
              ) : (
                <span className="badge badge-red">Not an active patron</span>
              )}{" "}
              {viewer.isAdmin && <span className="badge badge-purple">Admin</span>}
            </dd>
            <dt>Patreon user ID</dt>
            <dd>
              <code>{viewer.id}</code>
            </dd>
          </dl>
          <p className="muted" style={{ marginTop: 16 }}>
            {viewer.isPatron
              ? "Thanks for supporting Random Reactions. Every reaction is unlocked for you."
              : "Join on Patreon to unlock every reaction. Already joined? Log in again to refresh your status."}
          </p>
          <div className="form-actions">
            {!viewer.isPatron && (
              <>
                <a className="btn btn-patreon" href={env.patreonPageUrl} target="_blank" rel="noopener noreferrer">
                  Become a patron
                </a>
                <a className="btn" href="/api/auth/login?next=/account">
                  Refresh my status
                </a>
              </>
            )}
            {viewer.isAdmin && (
              <Link className="btn" href="/admin">
                Open admin
              </Link>
            )}
            <form action="/api/auth/logout" method="post">
              <button className="btn btn-ghost" type="submit">
                Log out
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
