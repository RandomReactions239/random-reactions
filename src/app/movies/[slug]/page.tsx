import type { Metadata } from "next";
import { TitleView } from "@/components/TitleView";
import { getTitleBySlug } from "@/lib/content";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const t = await getTitleBySlug("movie", slug).catch(() => null);
  return { title: t ? t.name : "Movie not found" };
}

export default async function MoviePage({ params }: Props) {
  const { slug } = await params;
  return <TitleView kind="movie" slug={slug} />;
}
