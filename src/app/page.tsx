"use client";

import Link from "next/link";
import { plural } from "@/components/Results";
import { computeStats } from "@/lib/stats";
import {
  applyMerges,
  EMPTY_TAGS,
  groupByLeague,
  startedAt,
  usePlayerTags,
  useSeasons,
  type PlayerTags,
  type Season,
} from "@/lib/store";

const monthYear = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", year: "numeric" });

export default function Home() {
  const seasons = useSeasons();
  const tags = usePlayerTags() ?? EMPTY_TAGS;
  if (!seasons) return null;

  if (!seasons.length) {
    return (
      <main>
        <h1>How did your league really go?</h1>
        <p className="lede">
          Drop in your Music League export and get the highlights: who won, the top songs and more.
        </p>
        <div className="empty">
          <Link href="/upload" className="button">Add your first league</Link>
          <p className="privacy">Everything stays in your browser. Nothing is uploaded.</p>
        </div>
      </main>
    );
  }

  const leagues = groupByLeague(seasons);

  return (
    <main>
      <h1>Your leagues</h1>
      <p className="lede">
        {plural(leagues.length, "league")} · {plural(seasons.length, "season")}
      </p>

      {leagues.map((league) => (
        <section key={league.name}>
          <div className="section-head">
            <h2>{league.name}</h2>
            {league.seasons.some((s) => !s.published) && (
              <Link href={`/upload?league=${encodeURIComponent(league.name)}`} className="text-link">
                + Add season
              </Link>
            )}
          </div>
          <div className="card">
            {[...league.seasons].reverse().map((s) => (
              <SeasonRow key={s.id} season={s} tags={s.published ? (s.tags ?? EMPTY_TAGS) : tags} />
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}

function SeasonRow({ season, tags }: { season: Season; tags: PlayerTags }) {
  const champ = computeStats(applyMerges(season.data, tags)).leaderboard[0];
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
