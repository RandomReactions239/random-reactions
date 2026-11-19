import Link from "next/link";
import { adminListTitles, titleHref, type Title } from "@/lib/content";
import { requireAdmin } from "@/lib/viewer";
import { Notices, TitleForm } from "./forms";

type Props = { searchParams: Promise<{ error?: string; saved?: string }> };

function TitleTable({ titles, isShow }: { titles: Title[]; isShow: boolean }) {
  if (titles.length === 0) return <p className="muted">Nothing in this tab yet. Add one below.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>{isShow ? "Episodes" : "Reactions"}</th>
            <th>Order</th>
            <th>Status</th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {titles.map((t) => (
            <tr key={t.id}>
              <td>
                <Link href={`/admin/titles/${t.id}`}>{t.name}</Link>
              </td>
              <td className="num">{t.videoCount}</td>
              <td className="num">{t.sortOrder}</td>
              <td>{t.published ? <span className="badge badge-green">Live</span> : <span className="badge badge-red">Hidden</span>}</td>
              <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                <Link className="btn btn-sm" href={`/admin/titles/${t.id}`}>
                  Edit
                </Link>{" "}
                {t.published && (
                  <Link className="btn btn-sm btn-ghost" href={titleHref(t)}>
                    View
                  </Link>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function AdminHome({ searchParams }: Props) {
  await requireAdmin();
  const { error, saved } = await searchParams;
  const titles = await adminListTitles();
  const shows = titles.filter((t) => t.kind === "show");
  const movies = titles.filter((t) => t.kind === "movie");

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="display">
            Admin <em>deck</em>
          </h1>
          <p className="muted">Add and edit what's in the TV Shows and Movies tabs. Click a title to manage its reactions.</p>
        </div>
      </div>
      <Notices error={error} saved={saved} />

      <section className="panel">
        <h2>TV Shows</h2>
        <TitleTable titles={shows} isShow />
      </section>
      <section className="panel">
        <h2>Movies</h2>
        <TitleTable titles={movies} isShow={false} />
      </section>
      <section className="panel" id="add">
        <h2>Add a movie or TV show</h2>
        <TitleForm />
      </section>
    </>
  );
}
