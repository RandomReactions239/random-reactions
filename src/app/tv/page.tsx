import type { Metadata } from "next";
import { LibraryView } from "@/components/LibraryView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "TV Shows" };

export default function TvPage() {
  return <LibraryView kind="show" />;
}
