import type { Metadata } from "next";
import { Instrument_Sans, Poppins } from "next/font/google";
import AppHeader from "@/components/AppHeader";
import "./globals.css";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
/** Headings and big numbers. */
const display = Instrument_Sans({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: "Music League Analytics",
  description: "Upload your Music League export and see how your league went.",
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
      </body>
    </html>
  );
}
