import type { Metadata } from "next";
import { Archivo, Bungee } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

// Every page checks who is logged in, so nothing is pre-built at deploy time.
export const dynamic = "force-dynamic";

const display = Bungee({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Archivo({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Random Reactions", template: "%s · Random Reactions" },
  description: "First-watch reactions to movies and TV, for Random Reactions patrons.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <SiteHeader />
        <main>
          <div className="wrap">{children}</div>
        </main>
        <footer className="site-footer">
          <div className="wrap row">
            <span>© {new Date().getFullYear()} Random Reactions</span>
            <span className="suits" aria-hidden="true">
              <span className="g">♣</span>
              <span className="r">♥</span>
              <span className="g">♠</span>
              <span className="r">♦</span>
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
