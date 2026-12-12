"use client";

import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import SeasonHeader, { SeasonNotFound } from "@/components/SeasonHeader";
import { compact, computeHipster, type PlayerPop, type PopSong } from "@/lib/hipster";
import { applyMerges, EMPTY_TAGS, setSeasonPopularity, useTagsFor, useSeasons, type Season } from "@/lib/store";

export default function HipsterPage() {
  const { id } = useParams<{ id: string }>();
  const seasons = useSeasons();
  const season = seasons?.find((s) => s.id === id);
  const tags = useTagsFor(season) ?? EMPTY_TAGS;
  const stats = useMemo(
    () => (season?.popularity ? computeHipster(applyMerges(season.data, tags), season.popularity) : null),
    [season, tags],
  );

  if (!seasons) return null;
  if (!season) return <SeasonNotFound />;

  return (
    <main>
      <SeasonHeader season={season} />
      <h1>Hipster index</h1>
      <p className="lede">Who digs for deep cuts and who plays the hits.</p>

      {!stats ? (
        season.published ? (
          <section className="empty-card">
            <p className="name">Song popularity hasn&apos;t been looked up for this season</p>
          </section>
        ) : (
          <FetchPopularity season={season} />
        )
      ) : stats.songs.length === 0 ? (
        <section className="empty-card">
          <p className="name">Last.fm didn&apos;t recognize any of these songs</p>
          {!season.published && <RefreshButton season={season} />}
        </section>
      ) : (
        <>
          <section>
            <h2>Awards</h2>
            <div className="tiles two">
              {stats.hipster && (
                <Award title="Biggest hipster" player={stats.hipster} song={stats.hipster.songs[0]} songLabel="Deepest cut" />
              )}
              {stats.basic && (
                <Award
                  title="Most basic"
                  player={stats.basic}
                  song={stats.basic.songs[stats.basic.songs.length - 1]}
                  songLabel="Biggest hit"
                />
              )}
            </div>
          </section>

          <section>
            <h2>Does popularity pay?</h2>
            <p className="takeaway first">{verdict(stats.correlation)}</p>
            <div className="chart-card">
              <div className="chart-head">
                <div>
                  <p className="chart-title">Points scored vs. popularity, every song</p>
                  <p className="sub">Popularity is Last.fm listeners, on a log scale.</p>
                </div>
              </div>
              <Scatter songs={stats.songs} />
            </div>
          </section>

          <section>
            <h2>Everyone, from hipster to basic</h2>
            <div className="chart-card">
              <div className="chart-head">
                <div>
                  <p className="chart-title">Typical listeners per song</p>
                  <p className="sub">Hover a name to see their songs.</p>
                </div>
              </div>
              <RankChart players={stats.players} />
            </div>
          </section>

          <p className="sub wrap footnote">
            Popularity from Last.fm.
            {stats.missing.length > 0 &&
              ` Not found, so left out: ${stats.missing.map((m) => `${m.title} (${m.artists})`).join(", ")}.`}{" "}
            {!season.published && <RefreshButton season={season} />}
          </p>
        </>
      )}
    </main>
  );
}

function verdict(r: number | null) {
  if (r === null) return "Not enough songs to tell.";
  if (r >= 0.3) return "Popular songs did better here. The bigger the song, the more points it tended to get.";
  if (r <= -0.3) return "This league rewards deep cuts. Obscure songs tended to score more points.";
  if (r >= 0.1) return "Popular songs had a slight edge, but not by much.";
  if (r <= -0.1) return "Deep cuts had a slight edge, but not by much.";
  return "Popularity barely mattered. Big hits and deep cuts scored about the same.";
}

async function fetchPopularity(season: Season) {
  const songs = season.data.submissions.map((s) => ({ uri: s.uri, artist: s.artists, title: s.title }));
  const res = await fetch("/api/popularity", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ songs }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? "Couldn't reach Last.fm.");
  setSeasonPopularity(season.id, json.results);
}

function useFetcher(season: Season) {
  const [state, setState] = useState<{ loading: boolean; error: string | null }>({ loading: false, error: null });
  async function run() {
    setState({ loading: true, error: null });
    try {
      await fetchPopularity(season);
      setState({ loading: false, error: null });
    } catch (e) {
      setState({ loading: false, error: e instanceof Error ? e.message : "Something went wrong." });
    }
  }
  return { ...state, run };
}

function FetchPopularity({ season }: { season: Season }) {
  const { loading, error, run } = useFetcher(season);
  return (
    <section className="empty-card">
      <p className="name">Look up how popular each song is</p>
      <p className="sub wrap">
        We&apos;ll check all {season.data.submissions.length} songs on Last.fm. Only song titles and artists are sent.
      </p>
      <button className="button" type="button" onClick={run} disabled={loading}>
        {loading ? "Looking up songs…" : "Get popularity"}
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

function Award({ title, player, song, songLabel }: { title: string; player: PlayerPop; song: PopSong; songLabel: string }) {
  return (
    <div className="tile award">
      <p className="tile-label">{title}</p>
      <p className="award-name">{player.name}</p>
      <p className="sub wrap">
        Their typical song has <strong>{compact(player.typical)} listeners</strong>.
      </p>
      <p className="sub wrap">
        {songLabel}: {song.title} by {song.artists} ({compact(song.listeners)})
      </p>
    </div>
  );
}

/* ---------- Charts ---------- */

const W = 640;
const H = 300;
const M = { top: 28, right: 16, bottom: 36, left: 40 };

function logDomain(values: number[]) {
  const lo = Math.floor(Math.log10(Math.max(1, Math.min(...values))));
  const hi = Math.ceil(Math.log10(Math.max(10, ...values)));
  return [lo, hi === lo ? lo + 1 : hi] as const;
}

function Scatter({ songs }: { songs: PopSong[] }) {
  const [hover, setHover] = useState<PopSong | null>(null);
  const [lo, hi] = logDomain(songs.map((s) => s.listeners));
  const pMin = Math.min(0, ...songs.map((s) => s.points));
  const pMax = Math.max(1, ...songs.map((s) => s.points));
  const x = (v: number) => M.left + ((Math.log10(v) - lo) / (hi - lo)) * (W - M.left - M.right);
  const y = (v: number) => H - M.bottom - ((v - pMin) / (pMax - pMin)) * (H - M.top - M.bottom);
  const xTicks = Array.from({ length: hi - lo + 1 }, (_, i) => 10 ** (lo + i));
  const step = pMax - pMin > 12 ? 5 : 2;
  const yTicks = Array.from({ length: Math.floor((pMax - pMin) / step) + 1 }, (_, i) => Math.ceil(pMin / step) * step + i * step).filter((t) => t <= pMax);

  return (
    <div>
      <p className="heatmap-readout scatter-readout" aria-live="polite">
        {hover ? (
          <>
            <strong>{hover.title}</strong> by {hover.artists} · {compact(hover.listeners)} listeners ·{" "}
            <strong>{hover.points} pts</strong> · {hover.submitter}
          </>
        ) : (
          <span className="sub">Hover a dot to see the song.</span>
        )}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="scatter" onMouseLeave={() => setHover(null)}>
        {yTicks.map((t) => (
          <g key={`y${t}`}>
            <line x1={M.left} x2={W - M.right} y1={y(t)} y2={y(t)} className="grid" />
            <text x={M.left - 8} y={y(t)} className="tick" textAnchor="end" dominantBaseline="middle">{t}</text>
          </g>
        ))}
        {xTicks.map((t) => (
          <text key={`x${t}`} x={x(t)} y={H - M.bottom + 20} className="tick" textAnchor="middle">{compact(t)}</text>
        ))}
        <text x={W - M.right} y={H - 2} className="axis-title" textAnchor="end">Listeners →</text>
        <text x={M.left - 8} y={10} className="axis-title" textAnchor="end">Points</text>
        {songs.map((s) => (
          <circle
            key={s.uri + s.submitterId}
            cx={x(s.listeners)}
            cy={y(s.points)}
            r={hover === s ? 8 : 6}
            className={`dot-mark${hover === s ? " on" : ""}`}
            onMouseEnter={() => setHover(s)}
          >
            <title>{`${s.title}: ${compact(s.listeners)} listeners, ${s.points} pts`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}

function RankChart({ players }: { players: PlayerPop[] }) {
  const [lo, hi] = logDomain(players.map((p) => p.typical));
  const at = (v: number) => `${((Math.log10(v) - lo) / (hi - lo)) * 100}%`;
  return (
    <div className="hchart">
      {players.map((p) => (
        <div
          key={p.id}
          className="hrow"
          title={p.songs.map((s) => `${s.title} (${compact(s.listeners)})`).join("\n")}
        >
          <span className="hname">{p.name}</span>
          <span className="htrack">
            <span className="hbar pop" style={{ width: at(p.typical) }} />
          </span>
          <span className="hval">{compact(p.typical)}</span>
        </div>
      ))}
      <div className="hrow axis">
        <span />
        <span className="axis-labels">
          <span>{compact(10 ** lo)}</span>
          <span>{compact(10 ** hi)} listeners</span>
        </span>
        <span />
      </div>
    </div>
  );
}
