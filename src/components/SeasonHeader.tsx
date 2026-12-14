"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCanEdit, type Season } from "@/lib/store";

export default function SeasonHeader({ season }: { season: Season }) {
  const pathname = usePathname();
  const canEdit = useCanEdit(season);
  const base = `/seasons/${season.id}`;
  const tabs = [
    { href: base, label: "Overview" },
    { href: `${base}/pairs`, label: "Voting pairs" },
    { href: `${base}/taste`, label: "Taste" },
    { href: `${base}/songs`, label: "Songs" },
    { href: `${base}/profiles`, label: "Player stats" },
    // Tagging is the owner's job; everyone else sees the season read-only.
    ...(canEdit ? [{ href: `${base}/players`, label: "Configure players" }] : []),
  ];

  return (
    <>
      <div className="season-top">
        <p className="eyebrow">
          {season.leagueName} · {season.seasonName}
        </p>
        <Link href={`/seasons/${season.id}/wrapped`} className="wrapped-cta">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
            <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
          </svg>
          View Wrapped
        </Link>
      </div>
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
