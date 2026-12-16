"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSongLookup } from "@/lib/song-lookup";
import { groupByLeague, useCanEdit, useMySeasons, type Season } from "@/lib/store";

export default function SeasonHeader({ season }: { season: Season }) {
  const pathname = usePathname();
  const canEdit = useCanEdit(season);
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
      {canEdit && !season.songInfo && <MusicBanner season={season} />}
      <div className="season-top">
        <SeasonSwitcher season={season} pathname={pathname} />
        <Link href={`/seasons/${season.id}/wrapped`} className="wrapped-cta">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
            <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
          </svg>
          View Wrapped
        </Link>
      </div>
      <ScrollTabs tabs={tabs} pathname={pathname} />
    </>
  );
}

/** Owner only, until the songs are looked up: without Deezer matches the Wrapped plays silent. */
function MusicBanner({ season }: { season: Season }) {
  const { loading, error, run } = useSongLookup(season);
  return (
    <div className="music-banner" role="status">
      <span className="music-banner-icon" aria-hidden>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      </span>
      <div className="music-banner-text">
        <p className="music-banner-title">Your Wrapped has no music yet</p>
        <p className="music-banner-sub">
          Sync your songs with Deezer so the Wrapped plays each track. It takes about a minute and unlocks the Songs tab too.
        </p>
        {error && <p className="music-banner-error">{error}</p>}
      </div>
      <button type="button" className="music-banner-button" onClick={run} disabled={loading}>
        {loading ? "Syncing…" : "Sync music"}
      </button>
    </div>
  );
}

const CHEVRON = (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M6 9l6 6 6-6" />
  </svg>
);

/** League and season name; when you have other seasons, it opens a menu to jump to them on the same tab. */
function SeasonSwitcher({ season, pathname }: { season: Season; pathname: string }) {
  const mine = useMySeasons();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const others = (mine ?? []).filter((s) => s.id !== season.id);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const title = (
    <>
      <span className="season-league">{season.leagueName}</span>
      <span className="season-name">{season.seasonName}</span>
    </>
  );
  if (!others.length) return <div className="season-title">{title}</div>;

  // Stay on the same tab in the other season: /seasons/<id>/songs -> /seasons/<other>/songs.
  const rest = pathname.replace(/^\/seasons\/[^/]+/, "");
  const leagues = groupByLeague(mine!.some((s) => s.id === season.id) ? mine! : [...mine!, season]);

  return (
    <div className="season-title switcher" ref={box}>
      <button
        type="button"
        className="season-switch"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="season-league">
          {season.leagueName}
          <span className="season-chevron">{CHEVRON}</span>
        </span>
        <span className="season-name">{season.seasonName}</span>
      </button>
      {open && (
        <div className="season-menu" role="menu">
          {leagues.map((l) => (
            <div key={l.name} className="season-menu-group">
              <p className="season-menu-league">{l.name}</p>
              {[...l.seasons].reverse().map((s) => (
                <Link
                  key={s.id}
                  href={`/seasons/${s.id}${rest}`}
                  role="menuitem"
                  aria-current={s.id === season.id ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  {s.seasonName}
                  {s.id === season.id && <span className="season-menu-check" aria-hidden>✓</span>}
                </Link>
              ))}
            </div>
          ))}
          <Link href="/" role="menuitem" className="season-menu-all" onClick={() => setOpen(false)}>
            All leagues
          </Link>
        </div>
      )}
    </div>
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
