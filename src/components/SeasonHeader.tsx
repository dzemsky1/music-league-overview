"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SHARE_ICON, useShare } from "@/lib/share";
import { useCanEdit, type Season } from "@/lib/store";

export default function SeasonHeader({ season }: { season: Season }) {
  const pathname = usePathname();
  const canEdit = useCanEdit(season);
  const { share, label } = useShare();
  const base = `/seasons/${season.id}`;
  const tabs = [
    { href: base, label: "Overview" },
    { href: `${base}/songs`, label: "Songs" },
    { href: `${base}/pairs`, label: "Voting" },
    { href: `${base}/taste`, label: "Taste" },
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
        <div className="season-actions">
          <button
            type="button"
            className="share-button"
            onClick={() =>
              share({
                title: `${season.leagueName} · ${season.seasonName}`,
                text: `See how ${season.leagueName}'s ${season.seasonName} went.`,
                url: window.location.href,
              })
            }
          >
            {SHARE_ICON}
            <span aria-live="polite">{label}</span>
          </button>
          <Link href={`/seasons/${season.id}/wrapped`} className="wrapped-cta">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
              <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
            </svg>
            View Wrapped
          </Link>
        </div>
      </div>
      <ScrollTabs tabs={tabs} pathname={pathname} />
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

/** Tabs that scroll sideways on small screens, with a fade and arrow on whichever side has more. */
function ScrollTabs({ tabs, pathname }: { tabs: { href: string; label: string }[]; pathname: string }) {
  const ref = useRef<HTMLElement>(null);
  const [more, setMore] = useState({ left: false, right: false });

  useEffect(() => {
    const nav = ref.current;
    if (!nav) return;
    const update = () =>
      setMore({ left: nav.scrollLeft > 2, right: nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 2 });
    // Bring the current tab into view, in case it sits past the edge.
    const current = nav.querySelector<HTMLElement>('[aria-current="page"]');
    if (current) nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
    update();
    nav.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      nav.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname]);

  return (
    <div className={`tabs-wrap${more.left ? " more-left" : ""}${more.right ? " more-right" : ""}`}>
      <nav ref={ref} className="tabs" aria-label="Season sections">
        {tabs.map((t) => (
          <Link key={t.href} href={t.href} aria-current={pathname === t.href ? "page" : undefined}>
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
