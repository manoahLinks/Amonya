import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Figtree } from "next/font/google";
import Link from "next/link";
import { EVENT_NAME, VOTE_PRICE_NAIRA, formatNaira, siteUrl } from "@/lib/config";
import "./globals.css";

const bodoni = Bodoni_Moda({ variable: "--font-bodoni", subsets: ["latin"], axes: ["opsz"], display: "swap" });
const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `Vote | ${EVENT_NAME}`, template: `%s | ${EVENT_NAME}` },
  description: `Vote for your favourite contestants in ${EVENT_NAME}. Each vote is ${formatNaira(VOTE_PRICE_NAIRA)} and you can vote as many times as you like.`,
  openGraph: { siteName: EVENT_NAME, type: "website", locale: "en_NG" },
};

export const viewport: Viewport = {
  themeColor: "#f5f7f2",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-NG" className={`${bodoni.variable} ${figtree.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-brand focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/80">
          <div className="ribbon" />
          <div className="mx-auto flex h-14 max-w-6xl items-center px-5 sm:h-16">
            <Link href="/" className="inline-flex min-h-11 items-center font-display text-lg font-semibold text-ink sm:text-xl" aria-label={`${EVENT_NAME} home`}>
              <span>
                Mr &amp; Miss Amo <span className="font-normal text-brand">2026</span>
              </span>
            </Link>
          </div>
          <div className="h-px bg-line" />
        </header>

        <main id="main" className="flex-1">
          {children}
        </main>

        <footer className="border-t border-line bg-mist">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-8 text-xs text-muted sm:flex-row sm:justify-between">
            <p>Each vote is {formatNaira(VOTE_PRICE_NAIRA)}. Payments are processed securely by Paystack.</p>
            <p>{EVENT_NAME}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
