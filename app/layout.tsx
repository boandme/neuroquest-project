import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { mono, sans } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "TapCurve: see how long each levodopa dose lasts",
  description:
    "A 30-second tapping test plus a dose log, fitted to a pharmacokinetic-pharmacodynamic model, to show when each Parkinson's medication dose switches on and when it wears off.",
};

export const viewport: Viewport = { themeColor: "#121a2b", width: "device-width", initialScale: 1 };

const NAV = [
  ["/test", "Tap test"],
  ["/diary", "Diary"],
  ["/curve", "My curve"],
  ["/demo", "Demo"],
  ["/method", "Method"],
] as const;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 bg-white px-3 py-2 z-50">
          Skip to content
        </a>
        <header className="border-b-4 border-ink bg-white">
          <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-bold text-xl shrink-0">
              <Logo />
              <span>TapCurve</span>
            </Link>
            <ul className="-mx-1.5 flex flex-wrap items-center text-[0.9rem] sm:-mx-2 sm:text-[0.95rem]">
              {NAV.map(([href, label]) => (
                <li key={href} className="shrink-0">
                  <Link className="block px-1.5 py-2 font-medium underline-offset-4 hover:underline hover:decoration-2 sm:px-3" href={href}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="main" className="flex-1">{children}</main>
        <footer className="border-t-4 border-ink bg-paper">
          <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted space-y-1">
            <p>
              TapCurve is an educational prototype, not a medical device, and it does not give medical advice. Never change your
              medication or its timing without talking to your neurologist.
            </p>
            <p>Your diary is stored only in this browser. Nothing is kept anywhere else.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
