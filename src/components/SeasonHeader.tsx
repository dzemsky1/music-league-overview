"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Season } from "@/lib/store";

export default function SeasonHeader({ season }: { season: Season }) {
  const pathname = usePathname();
  const base = `/seasons/${season.id}`;
  const tabs = [
    { href: base, label: "Results" },
    { href: `${base}/profiles`, label: "Profiles" },
    { href: `${base}/pairs`, label: "Voting pairs" },
    { href: `${base}/gender`, label: "Gender" },
    { href: `${base}/hipster`, label: "Hipster" },
    // Tagging is admin work; published seasons are read-only.
    ...(season.published ? [] : [{ href: `${base}/players`, label: "Players" }]),
  ];

  return (
    <>
      <p className="eyebrow">
        {season.leagueName} · {season.seasonName}
      </p>
      <nav className="tabs" aria-label="Season sections">
        {tabs.map((t) => (
          <Link key={t.href} href={t.href} aria-current={pathname === t.href ? "page" : undefined}>
            {t.label}
          </Link>
        ))}
      </nav>
    </>
  );
}

export function SeasonNotFound() {
  return (
    <main>
      <h1>Season not found.</h1>
      <p className="lede">
        Seasons are saved in the browser they were added in. <Link href="/">See your leagues</Link>
      </p>
    </main>
  );
}
