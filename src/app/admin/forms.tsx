import type { Title, Video } from "@/lib/content";
import { saveTitle, saveVideo } from "./actions";

export function Notices({ error, saved }: { error?: string; saved?: string }) {
  return (
    <>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {saved && <div className="notice notice-ok" role="status">{saved}</div>}
    </>
  );
}

export function TitleForm({ title, defaultKind = "show" }: { title?: Title; defaultKind?: "show" | "movie" }) {
  const p = title ? "edit-title" : "new-title";
  return (
    <form action={saveTitle} className="form">
      {title && <input type="hidden" name="id" value={title.id} />}
      <div className="form-row">
        <div className="field">
          <label htmlFor={`${p}-kind`}>Tab</label>
          <select id={`${p}-kind`} name="kind" defaultValue={title?.kind ?? defaultKind}>
            <option value="show">TV Shows</option>
            <option value="movie">Movies</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${p}-name`}>Name</label>
          <input id={`${p}-name`} type="text" name="name" required maxLength={200} defaultValue={title?.name} placeholder="e.g. Breaking Bad" />
        </div>
        <div className="field">
          <label htmlFor={`${p}-year`}>Year (optional)</label>
          <input id={`${p}-year`} type="text" name="year" maxLength={20} defaultValue={title?.year ?? ""} placeholder="e.g. 2008" />
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${p}-description`}>Description (optional)</label>
        <textarea id={`${p}-description`} name="description" maxLength={4000} defaultValue={title?.description} />
      </div>
      <div className="form-row">
        <div className="field">
          <label htmlFor={`${p}-poster`}>Poster image link (optional)</label>
          <input id={`${p}-poster`} type="url" name="poster_url" defaultValue={title?.posterUrl ?? ""} placeholder="https://…" />
          <span className="hint">Leave blank to use the playing-card design.</span>
        </div>
        <div className="field">
          <label htmlFor={`${p}-slug`}>Web address (optional)</label>
          <input id={`${p}-slug`} type="text" name="slug" maxLength={100} defaultValue={title?.slug ?? ""} placeholder="made from the name" />
          <span className="hint">The end of the page link, like /tv/breaking-bad</span>
        </div>
        <div className="field">
          <label htmlFor={`${p}-order`}>Order in tab</label>
          <input id={`${p}-order`} type="number" name="sort_order" min={0} step={1} defaultValue={title?.sortOrder ?? 0} />
          <span className="hint">Lower numbers show first.</span>
        </div>
      </div>
      <label className="check">
        <input type="checkbox" name="published" defaultChecked={title ? title.published : true} /> Show on the site
      </label>
      <div className="form-actions">
        <button className="btn btn-primary" type="submit">
          {title ? "Save changes" : "Add title"}
        </button>
      </div>
    </form>
  );
}

export function VideoForm({ titleId, isShow, video }: { titleId: number; isShow: boolean; video?: Video }) {
  const p = video ? "edit-video" : "new-video";
  const vimeoValue = video ? `https://vimeo.com/${video.vimeoId}${video.vimeoHash ? `/${video.vimeoHash}` : ""}` : "";
  return (
    <form action={saveVideo} className="form">
      <input type="hidden" name="title_id" value={titleId} />
      {video && <input type="hidden" name="id" value={video.id} />}
      <div className="form-row">
        {isShow && (
          <>
            <div className="field">
              <label htmlFor={`${p}-season`}>Season</label>
              <input id={`${p}-season`} type="number" name="season" min={0} step={1} defaultValue={video?.season ?? ""} />
            </div>
            <div className="field">
              <label htmlFor={`${p}-episode`}>Episode</label>
              <input id={`${p}-episode`} type="number" name="episode" min={0} step={1} defaultValue={video?.episode ?? ""} />
            </div>
          </>
        )}
        <div className="field" style={{ gridColumn: isShow ? "span 2" : undefined }}>
          <label htmlFor={`${p}-label`}>{isShow ? "Episode title" : "Reaction name"}</label>
          <input
            id={`${p}-label`}
            type="text"
            name="label"
            required
            maxLength={200}
            defaultValue={video?.label ?? (isShow ? "" : "Full reaction")}
            placeholder={isShow ? "e.g. The Long Bright Dark" : "e.g. Full reaction"}
          />
        </div>
      </div>
      <div className="form-row">
        <div className="field" style={{ gridColumn: "span 2" }}>
          <label htmlFor={`${p}-vimeo`}>Vimeo link</label>
          <input id={`${p}-vimeo`} type="text" name="vimeo" required defaultValue={vimeoValue} placeholder="https://vimeo.com/123456789" />
          <span className="hint">Copy the link from the video's page on Vimeo. Private links with a code at the end work too.</span>
        </div>
        <div className="field">
          <label htmlFor={`${p}-duration`}>Length in minutes (optional)</label>
          <input id={`${p}-duration`} type="number" name="duration_min" min={0} step={1} defaultValue={video?.durationMin ?? ""} />
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${p}-description`}>Notes (optional)</label>
        <textarea id={`${p}-description`} name="description" maxLength={4000} defaultValue={video?.description} />
      </div>
      <label className="check">
        <input type="checkbox" name="published" defaultChecked={video ? video.published : true} /> Show on the site
      </label>
      <div className="form-actions">
        <button className="btn btn-primary" type="submit">
          {video ? "Save changes" : "Add reaction"}
        </button>
      </div>
    </form>
  );
}
