import Link from "next/link";
import { notFound } from "next/navigation";
import { adminGetTitle, adminGetVideo } from "@/lib/content";
import { requireAdmin } from "@/lib/viewer";
import { ConfirmButton } from "@/components/ConfirmButton";
import { deleteVideo } from "../../actions";
import { Notices, VideoForm } from "../../forms";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
};

export default async function AdminVideoPage({ params, searchParams }: Props) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const { error, saved } = await searchParams;
  const video = await adminGetVideo(id);
  if (!video) notFound();
  const title = await adminGetTitle(video.titleId);
  if (!title) notFound();
  const isShow = title.kind === "show";

  return (
    <>
      <div className="crumbs">
        <Link href="/admin">Admin</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/admin/titles/${title.id}`}>{title.name}</Link>
        <span aria-hidden="true">/</span>
        <span>{video.label}</span>
      </div>
      <div className="page-head">
        <h1 className="display">Edit reaction</h1>
        <Link className="btn" href={`/watch/${video.id}`}>
          Watch on site
        </Link>
      </div>
      <Notices error={error} saved={saved} />

      <section className="panel">
        <VideoForm titleId={title.id} isShow={isShow} video={video} />
      </section>

      <section className="panel">
        <h2>Delete this reaction</h2>
        <form action={deleteVideo}>
          <input type="hidden" name="id" value={video.id} />
          <input type="hidden" name="title_id" value={title.id} />
          <ConfirmButton message={`Delete "${video.label}" from the site? The video stays on Vimeo.`}>Delete reaction</ConfirmButton>
        </form>
      </section>
    </>
  );
}
