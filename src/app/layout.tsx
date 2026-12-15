import type { Metadata } from "next";
import { Instrument_Sans, Poppins } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import AppHeader from "@/components/AppHeader";
import "./globals.css";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
/** Headings and big numbers. */
const display = Instrument_Sans({ subsets: ["latin"], variable: "--font-display" });

const description =
  "Upload your Music League export and get standings, awards, voting patterns, the Cheating Couples Index and a Wrapped for your league.";

export const metadata: Metadata = {
  metadataBase: new URL("https://musicleaguerecap.com"),
  title: { default: "Music League Recap", template: "%s · Music League Recap" },
  description,
  openGraph: { siteName: "Music League Recap", type: "website", title: "Music League Recap", description },
  twitter: { card: "summary_large_image", title: "Music League Recap", description },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${poppins.className} ${display.variable}`}>
        <AppHeader />
        {children}
        <footer className="app-footer">
          Not affiliated with Music League. Song data from{" "}
          <a href="https://www.deezer.com" target="_blank" rel="noreferrer">
            Deezer
          </a>
          .
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
