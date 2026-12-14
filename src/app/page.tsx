"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { plural } from "@/components/Results";
import { computeStats } from "@/lib/stats";
import {
  applyMerges,
  dismissLegacy,
  groupByLeague,
  importLegacy,
  legacySeasons,
  startedAt,
  useMySeasons,
  useUser,
  type Season,
} from "@/lib/store";

const monthYear = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", year: "numeric" });

export default function Home() {
  const user = useUser();
  const seasons = useMySeasons();
  if (user === undefined) return null;

  if (!user) {
    return (
      <main>
        <h1>How did your league really go?</h1>
        <p className="lede">
          Drop in your Music League export and get the highlights: who won, who cheated, who&apos;s basic.
        </p>
        <div className="empty">
          <Link href="/login?next=/upload" className="button">Get started</Link>
          <p className="privacy">You need an account to add a league. Anyone you share it with can view it without one.</p>
        </div>
      </main>
    );
  }

  if (!seasons) return null;
  const leagues = groupByLeague(seasons);

  return (
    <main>
      <h1>Your leagues</h1>
      <p className="lede">
        {seasons.length
          ? `${plural(leagues.length, "league")} · ${plural(seasons.length, "season")}`
          : "Add a Music League export to get started."}
      </p>

      <ImportOffer />

      {!seasons.length && (
        <div className="empty">
          <Link href="/upload" className="button">Add your first season</Link>
        </div>
      )}

      {leagues.map((league) => (
        <section key={league.name}>
          <div className="section-head">
            <h2>{league.name}</h2>
            <Link href={`/upload?league=${encodeURIComponent(league.name)}`} className="text-link">
              + Add season
            </Link>
          </div>
          <div className="card">
            {[...league.seasons].reverse().map((s) => (
              <SeasonRow key={s.id} season={s} />
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}

/** Seasons saved in this browser before accounts existed can be moved into the account once. */
function ImportOffer() {
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(false);
  // localStorage is only readable after mount.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setCount(legacySeasons().length), []);
  if (!count) return null;

  return (
    <section className="notice import-offer">
      <p>
        <strong>{plural(count, "season")}</strong> saved in this browser from before accounts. Add{" "}
        {count === 1 ? "it" : "them"}, with your player tags, to your account?
      </p>
      <div className="actions">
        <button
          type="button"
          className="button small"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await importLegacy();
              setCount(0);
            } catch (e) {
              alert(`Import failed: ${e instanceof Error ? e.message : e}`);
              setBusy(false);
            }
          }}
        >
          {busy ? "Importing…" : "Import"}
        </button>
        <button
          type="button"
          className="inline-link"
          onClick={() => {
            dismissLegacy();
            setCount(0);
          }}
        >
          No thanks
        </button>
      </div>
    </section>
  );
}

function SeasonRow({ season }: { season: Season }) {
  const champ = computeStats(applyMerges(season.data, season.tags)).leaderboard[0];
  return (
    <Link href={`/seasons/${season.id}`} className="row link">
      <div className="grow">
        <p className="name">{season.seasonName}</p>
        <p className="sub">
          {champ ? `${champ.name} won` : "No results"} · {plural(season.data.rounds.length, "round")} ·{" "}
          {monthYear(startedAt(season))}
        </p>
      </div>
      <span className="chevron" aria-hidden>›</span>
    </Link>
  );
}
