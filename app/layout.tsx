import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import "./globals.css";

export const metadata: Metadata = {
  title: "TapCurve: see how long each levodopa dose lasts",
  description:
    "A 30-second tapping test plus a dose log, fitted to a pharmacokinetic-pharmacodynamic model, to show when each Parkinson's medication dose switches on and when it wears off.",
};

export const viewport: Viewport = { themeColor: "#3a3f9e", width: "device-width", initialScale: 1 };

const NAV = [
  ["/test", "Tap test"],
  ["/diary", "Diary"],
  ["/curve", "My curve"],
  ["/demo", "Demo"],
  ["/method", "Method"],
] as const;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 bg-white px-3 py-2 rounded z-50">
          Skip to content
        </a>
        <header className="border-b border-line bg-white/90 backdrop-blur sticky top-0 z-30">
          <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold text-lg tracking-tight shrink-0">
              <Logo />
              <span className="hidden sm:inline">TapCurve</span>
            </Link>
            <ul className="flex items-center gap-0.5 overflow-x-auto text-sm sm:gap-1 sm:text-[15px]">
              {NAV.map(([href, label]) => (
                <li key={href} className="shrink-0">
                  <Link className="rounded-md px-2 py-1.5 hover:bg-brand-soft sm:px-3" href={href}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="main" className="flex-1">{children}</main>
        <footer className="border-t border-line bg-white">
          <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted space-y-1">
            <p>
              TapCurve is an educational prototype, not a medical device, and it does not give medical advice. Never change your
              medication or its timing without talking to your neurologist.
            </p>
            <p>Your diary is stored only in this browser. It is sent to the server only to fit the curve, and nothing is kept.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
