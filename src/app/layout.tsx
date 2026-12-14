import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import AppHeader from "@/components/AppHeader";
import "./globals.css";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: "Music League Analytics",
  description: "Upload your Music League export and see how your league went.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={poppins.className}>
        <AppHeader />
        {children}
      </body>
    </html>
  );
}
