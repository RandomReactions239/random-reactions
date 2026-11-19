import Link from "next/link";
import { notFound } from "next/navigation";
import { adminGetTitle, listVideosForTitle, titleHref } from "@/lib/content";
import { requireAdmin } from "@/lib/viewer";
import { ConfirmButton } from "@/components/ConfirmButton";
import { deleteTitle, deleteVideo } from "../../actions";
import { Notices, TitleForm, VideoForm } from "../../forms";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
};

export default async function AdminTitlePage({ params, searchParams }: Props) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const { error, saved } = await searchParams;
  const title = await adminGetTitle(id);
  if (!title) notFound();
  const videos = await listVideosForTitle(title.id, true);
  const isShow = title.kind === "show";

  return (
    <>
      <div className="crumbs">
        <Link href="/admin">Admin</Link>
        <span aria-hidden="true">/</span>
        <span>{title.name}</span>
      </div>
      <div className="page-head">
        <div>
          <h1 className="display">{title.name}</h1>
          <p className="muted">
            {isShow ? "TV Shows" : "Movies"} tab · {videos.length} {videos.length === 1 ? "reaction" : "reactions"}
          </p>
        </div>
        {title.published && (
          <Link className="btn" href={titleHref(title)}>
            View on site
          </Link>
        )}
      </div>
      <Notices error={error} saved={saved} />

      <section className="panel">
        <h2>{isShow ? "Episode reactions" : "Reactions"}</h2>
        {videos.length === 0 ? (
          <p className="muted">No reactions yet. Add the first one below.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {isShow && <th>Ep.</th>}
                  <th>Name</th>
                  <th>Vimeo</th>
                  <th>Status</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {videos.map((v) => (
                  <tr key={v.id}>
                    {isShow && (
                      <td className="num">
                        {v.season != null ? `S${v.season}` : ""}
                        {v.episode != null ? `E${v.episode}` : ""}
                      </td>
                    )}
                    <td>
                      <Link href={`/admin/videos/${v.id}`}>{v.label}</Link>
                    </td>
                    <td className="num">
                      <code>{v.vimeoId}</code>
                    </td>
                    <td>{v.published ? <span className="badge badge-green">Live</span> : <span className="badge badge-red">Hidden</span>}</td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <Link className="btn btn-sm" href={`/admin/videos/${v.id}`}>
                        Edit
                      </Link>{" "}
                      {v.published && title.published && (
                        <>
                          <Link className="btn btn-sm btn-ghost" href={`/watch/${v.id}`}>
                            Watch
                          </Link>{" "}
                        </>
                      )}
                      <form action={deleteVideo} style={{ display: "inline" }}>
                        <input type="hidden" name="id" value={v.id} />
                        <input type="hidden" name="title_id" value={title.id} />
                        <ConfirmButton message={`Delete "${v.label}"? This removes it from the site (the video stays on Vimeo).`}>Delete</ConfirmButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel" id="add-video">
        <h2>{isShow ? "Add an episode reaction" : "Add a reaction"}</h2>
        <VideoForm titleId={title.id} isShow={isShow} />
      </section>

      <section className="panel">
        <h2>Title details</h2>
        <TitleForm title={title} />
      </section>

      <section className="panel">
        <h2>Delete this title</h2>
        <p className="muted">Removes {title.name} and all of its reactions from the site. The videos stay on Vimeo.</p>
        <form action={deleteTitle}>
          <input type="hidden" name="id" value={title.id} />
          <ConfirmButton message={`Delete ${title.name} and all ${videos.length} of its reactions from the site?`}>Delete {title.name}</ConfirmButton>
        </form>
      </section>
    </>
  );
}
