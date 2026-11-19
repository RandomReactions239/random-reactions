import type { Metadata } from "next";
import { LibraryView } from "@/components/LibraryView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Movies" };

export default function MoviesPage() {
  return <LibraryView kind="movie" />;
}
