"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/tv", label: "TV Shows", suit: "♦", match: ["/tv"] },
  { href: "/movies", label: "Movies", suit: "♠", match: ["/movies"] },
];

export function NavTabs() {
  const path = usePathname() || "/";
  return (
    <nav className="tabs" aria-label="Library">
      {TABS.map((t) => {
        const active = t.match.some((m) => path === m || path.startsWith(m + "/"));
        return (
          <Link key={t.href} href={t.href} className="tab" aria-current={active ? "page" : undefined}>
            <span className="suit" aria-hidden="true">
              {t.suit}
            </span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
