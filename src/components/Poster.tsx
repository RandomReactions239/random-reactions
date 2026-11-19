import type { Title } from "@/lib/content";

const SUITS = [
  { suit: "♠", accent: "#6be35a", face: "#1f3a17" },
  { suit: "♦", accent: "#ff4d5e", face: "#4a0f18" },
  { suit: "♣", accent: "#8a4fe0", face: "#2e1650" },
  { suit: "♥", accent: "#ff4d5e", face: "#3b2a12" },
];

export function suitFor(id: number) {
  return SUITS[Math.abs(id) % SUITS.length];
}

function initials(name: string) {
  const words = name.replace(/^the\s+/i, "").split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words
    .slice(0, 3)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

/** A title's poster: your uploaded image if you set one, otherwise a playing-card design. */
export function Poster({ title }: { title: Pick<Title, "id" | "name" | "posterUrl"> }) {
  const s = suitFor(title.id);
  const style = { ["--accent" as string]: s.accent, ["--face" as string]: s.face } as React.CSSProperties;
  return (
    <div className="poster" style={style}>
      {title.posterUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={title.posterUrl} alt="" loading="lazy" />
      ) : (
        <div className="poster-made" aria-hidden="true">
          <div className="pips">
            <span>{s.suit}</span>
            <span>{s.suit}</span>
          </div>
          <div className="face">
            <span className="glyph display">{initials(title.name)}</span>
          </div>
          <div className="pips">
            <span>{s.suit}</span>
            <span>{s.suit}</span>
          </div>
        </div>
      )}
    </div>
  );
}
