"use client";

import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import AwardIcon, { AWARDS } from "@/components/AwardIcon";
import SeasonHeader, { SeasonNotFound } from "@/components/SeasonHeader";
import type { SongInfo } from "@/app/api/songs/route";
import { computeSongs, genreName, UNKNOWN_GENRE, type PlayerSongs, type SongStats } from "@/lib/songs";
import { computeStats } from "@/lib/stats";
import { applyMerges, EMPTY_TAGS, setSeasonSongInfo, useCanEdit, useSeason, type Season } from "@/lib/store";

/** Categorical slots 1–6 of the validated palette, in fixed order; everything else is "Other". */
const GENRE_COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17"];
const OTHER = "#c9c9cf";

/** Deezer rank (0–1,000,000) as a 0–100 score. */
const score = (rank: number) => Math.round(rank / 10000);
const one = (n: number) => n.toFixed(1);

export default function SongsPage() {
  const { id } = useParams<{ id: string }>();
  const season = useSeason(id);
  const canEdit = useCanEdit(season);
  const tags = season?.tags ?? EMPTY_TAGS;
  const stats = useMemo(
    () => (season?.songInfo ? computeSongs(applyMerges(season.data, tags), season.songInfo) : null),
    [season, tags],
  );

  if (season === undefined) return null;
  if (!season) return <SeasonNotFound />;

  return (
    <main>
      <SeasonHeader season={season} />
      <h1>Songs</h1>
      <TopSongs season={season} />

      {!stats ? (
        canEdit ? (
          <FetchSongs season={season} />
        ) : (
          <section className="empty-card">
            <p className="name">Songs haven&apos;t been looked up for this season yet</p>
          </section>
        )
      ) : stats.songs.length === 0 ? (
        <section className="empty-card">
          <p className="name">Deezer didn&apos;t recognize any of these songs</p>
          {canEdit && <RefreshButton season={season} />}
        </section>
      ) : (
        <SongsReport stats={stats} season={season} canEdit={canEdit} />
      )}
    </main>
  );
}

function SongsReport({ stats, season, canEdit }: { stats: SongStats; season: Season; canEdit: boolean }) {
  const top = stats.genres.find((g) => g.genre !== UNKNOWN_GENRE);
  const palette = new Map(
    stats.genres
      .filter((g) => g.genre !== UNKNOWN_GENRE)
      .slice(0, GENRE_COLORS.length)
      .map((g, i) => [g.genre, GENRE_COLORS[i]]),
  );
  const colorOf = (g: string) => palette.get(g) ?? OTHER;

  return (
    <>
      <section>
        <h2>Hipster or basic?</h2>
        <div className="chart-card">
          <div className="chart-head">
            <div>
              <p className="chart-title">Average song popularity, per player</p>
              <p className="sub">Deezer&apos;s popularity score, 0 to 100. Lower means deeper cuts.</p>
            </div>
          </div>
          <div className="hchart">
            {[...stats.players]
              .sort((a, b) => a.popularity - b.popularity)
              .map((p) => (
                <div key={p.id} className="hrow" title={p.songs.map((s) => `${s.title} (${score(s.rank)})`).join("\n")}>
                  <span className="hname">{p.name}</span>
                  <span className="htrack">
                    <span className="hbar" style={{ width: `${score(p.popularity)}%`, background: "#9e00c4" }} />
                  </span>
                  <span className="hval">{score(p.popularity)}</span>
                </div>
              ))}
          </div>
        </div>
      </section>

      <section>
        <h2>Genres</h2>
        <div className="chart-card">
          <div className="chart-head">
            <div>
              <p className="chart-title">Songs submitted, by genre</p>
              <p className="sub">With the average points each genre&apos;s songs scored. Click a genre to see its songs.</p>
            </div>
          </div>
          <GenreChart stats={stats} colorOf={colorOf} />
        </div>
      </section>

      <section>
        <h2>Who plays what</h2>
        <div className="chart-card">
          <div className="chart-head">
            <div>
              <p className="chart-title">Each player&apos;s songs, by genre</p>
              <p className="sub">Hover a bar to see their songs.</p>
            </div>
          </div>
          <div className="genre-legend">
            {[...palette.entries()].map(([g, c]) => (
              <span key={g}>
                <i style={{ background: c }} /> {genreName(g)}
              </span>
            ))}
            {stats.genres.length > palette.size && (
              <span>
                <i style={{ background: OTHER }} /> Other
              </span>
            )}
          </div>
          <div className="hchart">
            {stats.players.map((p) => (
              <PlayerMix key={p.id} player={p} colorOf={colorOf} order={stats.genres.map((g) => g.genre)} />
            ))}
          </div>
        </div>
      </section>

      {stats.decades.length > 0 && (
        <section>
          <h2>Eras</h2>
          <div className="chart-card">
            <div className="chart-head">
              <div>
                <p className="chart-title">Songs by decade</p>
                <p className="sub">Release year of the album each song is on.</p>
              </div>
            </div>
            <div className="hchart">
              {stats.decades.map((d) => (
                <div key={d.decade} className="hrow">
                  <span className="hname">{d.decade}s</span>
                  <span className="htrack">
                    <span className="hbar" style={{ width: `${(d.songs / Math.max(...stats.decades.map((x) => x.songs))) * 100}%`, background: "#9e00c4" }} />
                  </span>
                  <span className="hval">{d.songs}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section>
        <h2>Awards</h2>
        <div className="award-grid">
          {top && (
            <Tile
              label="Top genre"
              winner={genreName(top.genre)}
              detail={`${top.songs} of ${stats.songs.length} songs (${Math.round(top.share * 100)}%).`}
            />
          )}
          {stats.bestGenre && (
            <Tile
              label="Highest-scoring genre"
              winner={genreName(stats.bestGenre.genre)}
              detail={`${one(stats.bestGenre.avgPoints)} points per song. The average song got ${one(stats.avgPoints)}.`}
            />
          )}
          {stats.loyalist && (
            <Tile
              label="Genre loyalist"
              winner={stats.loyalist.name}
              detail={`${Math.round(stats.loyalist.topShare * 100)}% of their songs were ${genreName(stats.loyalist.topGenre)}.`}
            />
          )}
          {stats.hopper && (
            <Tile
              label="Genre hopper"
              winner={stats.hopper.name}
              detail={`${stats.hopper.genres.size} genres in ${stats.hopper.songs.length} songs.`}
            />
          )}
          {stats.oldSoul && (
            <Tile label="Old soul" winner={stats.oldSoul.name} detail={`Their typical song came out in ${stats.oldSoul.era}.`} />
          )}
          {stats.freshest && (
            <Tile label="Fresh ears" winner={stats.freshest.name} detail={`Their typical song came out in ${stats.freshest.era}.`} />
          )}
          {stats.hipster && (
            <Tile
              label="Biggest hipster"
              winner={stats.hipster.name}
              detail={`Lowest average popularity: ${score(stats.hipster.popularity)} out of 100.`}
            />
          )}
          {stats.basic && (
            <Tile
              label="Basic Bitch"
              winner={stats.basic.name}
              detail={`Highest average popularity: ${score(stats.basic.popularity)} out of 100.`}
            />
          )}
        </div>
      </section>

      <p className="sub wrap footnote">
        Genres, release years and popularity from Deezer.
        {stats.missing.length > 0 &&
          ` Not found, so left out: ${stats.missing.map((m) => `${m.title} (${m.artists})`).join(", ")}.`}{" "}
        {canEdit && <RefreshButton season={season} />}
      </p>
    </>
  );
}

function GenreChart({ stats, colorOf }: { stats: SongStats; colorOf: (g: string) => string }) {
  const [open, setOpen] = useState<string | null>(null);
  const most = stats.genres[0]?.songs ?? 1;
  return (
    <div className="hchart genre-chart">
      <div className="hrow head">
        <span />
        <span />
        <span className="hval">Songs</span>
        <span className="hval">Pts/song</span>
      </div>
      {stats.genres.map((g) => {
        const isOpen = open === g.genre;
        const songs = stats.songs.filter((s) => s.genre === g.genre).sort((a, b) => b.points - a.points);
        return (
          <div key={g.genre} className={`genre-item${isOpen ? " open" : ""}`}>
            <button type="button" className="hrow genre-row" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : g.genre)}>
              <span className="hname">
                <svg className="chev" width="10" height="10" viewBox="0 0 10 10" aria-hidden>
                  <path d="M3 1.5L6.5 5 3 8.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {genreName(g.genre)}
              </span>
              <span className="htrack">
                <span className="hbar" style={{ width: `${(g.songs / most) * 100}%`, background: colorOf(g.genre) }} />
              </span>
              <span className="hval">{g.songs}</span>
              <span className="hval">{one(g.avgPoints)}</span>
            </button>
            {isOpen && (
              <ol className="genre-songs">
                {songs.map((s) => (
                  <li key={s.uri + s.submitterId}>
                    <span className="gs-title">
                      <strong>{s.title}</strong>
                      <span className="sub">
                        {s.artists} · from {s.submitter}
                        {s.year ? ` · ${s.year}` : ""}
                      </span>
                    </span>
                    <span className="gs-pts">{s.points} {Math.abs(s.points) === 1 ? "pt" : "pts"}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        );
      })}
    </div>
  );
}

function PlayerMix({ player, colorOf, order }: { player: PlayerSongs; colorOf: (g: string) => string; order: string[] }) {
  // Same genre order for everyone, so the colors line up down the chart.
  const parts = [...player.genres.entries()].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
  return (
    <div className="hrow" title={player.songs.map((s) => `${s.title} · ${genreName(s.genre)}`).join("\n")}>
      <span className="hname">{player.name}</span>
      <span className="htrack">
        <span className="mix">
          {parts.map(([g, n]) => (
            <span key={g} style={{ flex: n, background: colorOf(g) }} title={`${genreName(g)}: ${n}`} />
          ))}
        </span>
      </span>
      <span className="hval">{player.songs.length}</span>
    </div>
  );
}

function Tile({ label, winner, detail }: { label: string; winner: string; detail: string }) {
  const award = AWARDS[label];
  return (
    <div className="award-tile">
      <span className={`award-badge tone-${award?.tone ?? "grape"}`} aria-hidden>
        <AwardIcon name={award?.icon ?? "trophy"} />
      </span>
      <span className="tile-label">{label}</span>
      <span className="award-winner">{winner}</span>
      <span className="sub wrap">{detail}</span>
    </div>
  );
}

/** Up to this many rounds of asking again for songs Deezer was too busy for. */
const PASSES = 6;

async function fetchSongs(season: Season) {
  let todo = [
    ...new Map(
      season.data.submissions.map((s) => [s.uri, { uri: s.uri, artist: s.artists, title: s.title, album: s.album }]),
    ).values(),
  ];
  const results: Record<string, SongInfo | null> = {};
  for (let pass = 0; pass < PASSES && todo.length; pass++) {
    if (pass) await new Promise((r) => setTimeout(r, 3000));
    const res = await fetch("/api/songs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ songs: todo }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error ?? "Couldn't reach Deezer.");
    Object.assign(results, json.results);
    todo = todo.filter((s) => !(s.uri in results));
  }
  if (!Object.keys(results).length) throw new Error("Deezer is busy right now. Try again in a minute.");
  await setSeasonSongInfo(season, results);
  if (todo.length)
    throw new Error(`Deezer was too busy for ${todo.length} song${todo.length === 1 ? "" : "s"}. Refresh to try them again.`);
}

function useFetcher(season: Season) {
  const [state, setState] = useState<{ loading: boolean; error: string | null }>({ loading: false, error: null });
  async function run() {
    setState({ loading: true, error: null });
    try {
      await fetchSongs(season);
      setState({ loading: false, error: null });
    } catch (e) {
      setState({ loading: false, error: e instanceof Error ? e.message : "Something went wrong." });
    }
  }
  return { ...state, run };
}

function FetchSongs({ season }: { season: Season }) {
  const { loading, error, run } = useFetcher(season);
  return (
    <section className="empty-card">
      <p className="name">Look up genres, release years and popularity</p>
      <p className="sub wrap">
        We&apos;ll check all {season.data.submissions.length} songs on Deezer. It takes about a minute. Only song titles and
        artists are sent.
      </p>
      <button className="button" type="button" onClick={run} disabled={loading}>
        {loading ? "Looking up songs…" : "Look up songs"}
      </button>
      {error && <p className="error">{error}</p>}
    </section>
  );
}

function RefreshButton({ season }: { season: Season }) {
  const { loading, error, run } = useFetcher(season);
  return (
    <>
      <button type="button" className="inline-link" onClick={run} disabled={loading}>
        {loading ? "Refreshing…" : "Refresh"}
      </button>
      {error && <span className="error"> {error}</span>}
    </>
  );
}

const TOP_N = 10;

function TopSongs({ season }: { season: Season }) {
  const top = useMemo(() => {
    const data = applyMerges(season.data, season.tags ?? EMPTY_TAGS);
    const rounds = new Map(data.rounds.map((r) => [r.id, r.name]));
    return computeStats(data)
      .ranked.slice(0, TOP_N)
      .map((s) => ({ ...s, round: rounds.get(s.roundId) ?? "" }));
  }, [season]);
  const max = Math.max(1, ...top.map((s) => s.points));
  if (!top.length) return null;

  return (
    <section>
      <h2>Top songs</h2>
      <div className="chart-card">
        <div className="chart-head">
          <div>
            <p className="chart-title">Highest-scoring songs of the season</p>
          </div>
        </div>
        <div className="hchart top-songs">
          {top.map((s) => (
            <div key={`${s.roundId}|${s.uri}`} className="hrow" title={`${s.title} by ${s.artists}\nSubmitted by ${s.submitter} in ${s.round}`}>
              <span className="hname">
                <span className="song-title">{s.title}</span>
                <span className="song-by">{s.submitter}</span>
              </span>
              <span className="htrack">
                <span className="hbar" style={{ width: `${(Math.max(0, s.points) / max) * 100}%`, background: "#9e00c4" }} />
              </span>
              <span className="hval">{s.points}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
