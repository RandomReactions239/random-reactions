import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";

export default function NotFound() {
  return (
    <EmptyState heading="That card isn't in the deck">
      The page may have moved or been removed. <Link href="/tv">Back to the library</Link>.
    </EmptyState>
  );
}
