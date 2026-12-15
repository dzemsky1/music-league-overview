"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { computeCouples } from "@/lib/couples";
import { DEMO_SEASON } from "@/lib/demo";
import { loadExport } from "@/lib/parse";
import { setDropped } from "@/lib/pending";
import { computeOverview } from "@/lib/overview";
import { computeVotingPairs } from "@/lib/pairs";
import { computeProfiles, computeTastePairs } from "@/lib/profile";
import { computeStats } from "@/lib/stats";
import { applyMerges } from "@/lib/store";
import { buildWrapped } from "@/lib/wrapped";
import AwardIcon, { AWARDS } from "./AwardIcon";
import RaceChart from "./RaceChart";
import { awardTiles } from "./Results";
import { WrappedPreview } from "./WrappedStory";

/** Demo slides that loop in the hero: the juiciest reveals. */
const TEASERS = ["Your champion", "The biggest cheaters", "Taste twins", "Song of the season", "Coldest shoulder"];
const SHOWN_AWARDS = [
  "Kingmaker",
  "Coldest shoulder",
  "Most controversial song",
  "Downvote magnet",
  "Early bird",
  "Procrastinator",
];
const TABS = ["Overview", "Songs", "Voting", "Taste", "Player stats"];
const PARTS: { theme: string; title: string }[] = [
  { theme: "sunset", title: "The race" },
  { theme: "lemon", title: "Who's got a crush?" },
  { theme: "candy", title: "The couples" },
  { theme: "studio", title: "Your sound" },
  { theme: "grape", title: "More superlatives" },
];
const ORDINALS = ["one", "two", "three", "four", "five"];

const PLAY = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
  </svg>
);

/** Same purple ramp as the Taste tab's grid. */
function shade(t: number) {
  return t < 0.5
    ? `color-mix(in oklab, #c9a2dc ${Math.round(t * 200)}%, #f5f2f7)`
    : `color-mix(in oklab, #6f008c ${Math.round((t - 0.5) * 200)}%, #c9a2dc)`;
}

/** Everything on the page is computed from the demo league, so it's the real product. */
function useDemo() {
  return useMemo(() => {
    const season = DEMO_SEASON;
    const tags = season.tags;
    const data = applyMerges(season.data, tags);
    const overview = computeOverview(data);
    const slides = buildWrapped(season, tags);
    const teasers = TEASERS.map((e) => slides.find((s) => "eyebrow" in s && s.eyebrow === e)).filter(
      (s) => s !== undefined,
    );
    const songs = computeStats(data).ranked.slice(0, 5);
    const couples = computeCouples(data, tags);
    const fans = [...computeVotingPairs(data, tags).oneWay].sort((a, b) => b.given - a.given).slice(0, 8);
    const taste = computeTastePairs(data);
    const awards = awardTiles(season, data, tags, overview);
    const champProfile = computeProfiles(data).find((p) => p.id === overview.race[0]?.id) ?? null;
    const topSongs = computeStats(data).ranked.slice(0, 8);
    return {
      season,
      overview,
      teasers,
      songs,
      topSongs,
      champProfile,
      couples,
      fans,
      taste,
      awards: SHOWN_AWARDS.map((l) => awards.find((a) => a.label === l)).filter((a) => a !== undefined),
    };
  }, []);
}

export default function Landing() {
  const d = useDemo();

  return (
    <main className="landing">
      <section className="l-hero">
        <div className="l-hero-copy">
          <h1>Your Music League season, finally explained.</h1>
          <p className="lede">
            Upload the season CSV and get standings, voting patterns and taste matches for every player in seconds.
          </p>
          <ExportDrop light />
        </div>
        <div className="hero-phone">
          <WrappedPreview slides={d.teasers} />
        </div>
      </section>

      <section className="l-stage l-bleed" aria-label="A look at the app, using a demo league">
        <div className="l-stage-inner">
          <AppPreview d={d} />
        </div>
      </section>

      <section className="l-section">
        <div className="l-head">
          <h2 className="l-title">Every stat your group chat argues about.</h2>
          <p className="lede">Charts, rankings and awards, built from every vote in your export.</p>
        </div>

        <div className="bento">
          <Card wide title="The songs that won the season">
            <Bars
              rows={d.songs.map((s) => ({
                key: `${s.roundId}|${s.uri}`,
                name: s.title,
                by: s.submitter,
                value: s.points,
              }))}
              unit=""
            />
          </Card>

          <Card title="Who shares your taste, and who never will">
            <TasteMini pairs={d.taste} />
          </Card>

          <Card title="Everyone's biggest fan">
            <Bars
              rows={d.fans.map((f) => ({
                key: `${f.voterId}|${f.partnerId}`,
                name: `${f.voterName} → ${f.partnerName}`,
                value: f.given,
              }))}
              unit=""
            />
          </Card>

          <Card wide title="Twenty awards, earned or not">
            <div className="l-awards">
              {d.awards.map((a) => (
                <div key={a.label} className="l-award">
                  <span className={`award-badge tone-${AWARDS[a.label]?.tone ?? "grape"}`} aria-hidden>
                    <AwardIcon name={AWARDS[a.label]?.icon ?? "trophy"} />
                  </span>
                  <span className="grow">
                    <span className="tile-label">{a.label}</span>
                    <span className="name">{a.winner}</span>
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      <CouplesFeature couples={d.couples} />

      <section className="l-wrapped l-bleed">
        <div className="l-wrapped-copy">
          <h2 className="l-title">Then relive the whole season.</h2>
          <p className="lede">
            Thirty slides, five parts, set to the songs your league loved most. Watch it together, then send it to the
            group chat.
          </p>
          <Link href="/demo" className="button light">
            {PLAY}
            Watch the demo
          </Link>
        </div>
        <ol className="l-parts">
          {PARTS.map((p, i) => (
            <li key={p.title}>
              <span className={`swatch theme-${p.theme}`} aria-hidden />
              <span className="grow">
                <span className="part-no">Part {ORDINALS[i]}</span>
                <span className="part-title">{p.title}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="l-section">
        <div className="l-head">
          <h2 className="l-title">Three minutes, start to finish.</h2>
        </div>
        <ol className="l-steps">
          <li>
            <span className="step-no">01</span>
            <strong>Export your league</strong>
            <span className="sub">Download your league&apos;s data from Music League.</span>
          </li>
          <li>
            <span className="step-no">02</span>
            <strong>Drop it in</strong>
            <span className="sub">Upload the zip. Tag any couples to unlock the juicy stuff.</span>
          </li>
          <li>
            <span className="step-no">03</span>
            <strong>Share it</strong>
            <span className="sub">Send the league the link. Anyone can view it, no account needed.</span>
          </li>
        </ol>
      </section>

      <section id="upload" className="l-closer l-bleed">
        <h2 className="l-title">Ready to find out?</h2>
        <p className="lede">It takes one upload.</p>
        <ExportDrop />
      </section>
    </main>
  );
}

/** How guilty a couple looks, as a tone for their verdict badge. */
const guilt = (index: number) => (index >= 0.15 ? "guilty" : index >= 0.05 ? "sweet" : "clean");

/** The feature no other Music League stats site has: favoritism between partners, net of how good the song was. */
function CouplesFeature({ couples }: { couples: ReturnType<typeof computeCouples> }) {
  const top = couples[0];

  return (
    <section className="l-section l-cci">
      <div className="l-cci-copy">
        <h2 className="l-title">The Cheating Couples Index.</h2>
        <p className="lede">
          Tag who&apos;s together, and find out who&apos;s voting for the music and who&apos;s voting for their
          partner. Loving a song the whole league loved doesn&apos;t count. Only favoritism does.
        </p>
      </div>

      {top && (
        <div className="l-cci-card">
          <span className="tile-label">Most suspicious couple</span>
          <p className="l-cci-names">
            {top.names.join(" & ")} <span className="heart">♥</span>
          </p>
          <p className="l-cci-line">
            {top.totalExcess >= 1 ? (
              <>
                They gave each other <strong>{Math.round(top.totalExcess)} more points</strong> than the rest of the
                league did.
              </>
            ) : (
              "They were no kinder to each other than the rest of the league."
            )}
          </p>
          <span className={`l-cci-verdict ${guilt(top.index)}`}>{top.verdict}</span>

          <div className="l-cci-rank">
            {couples.map((c) => (
              <div key={c.names.join()} className="l-cci-row">
                <span className="name">{c.names.join(" & ")}</span>
                <span className={`l-cci-verdict ${guilt(c.index)}`}>{c.verdict}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function Card({ title, wide, children }: { title: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={`bento-card${wide ? " wide" : ""}`}>
      <h3 className="bento-title">{title}</h3>
      <div className="bento-viz">{children}</div>
    </div>
  );
}

function Bars({ rows, unit }: { rows: { key: string; name: string; by?: string; value: number }[]; unit: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className={`hchart${rows.some((r) => r.by) ? " top-songs" : ""}`}>
      {rows.map((r) => (
        <div key={r.key} className="hrow" title={`${r.name}: ${r.value}`}>
          <span className="hname">
            {r.by ? (
              <>
                <span className="song-title">{r.name}</span>
                <span className="song-by">{r.by}</span>
              </>
            ) : (
              r.name
            )}
          </span>
          <span className="htrack">
            <span
              className="hbar"
              style={{
                width: `${(Math.max(0, r.value) / max) * 100}%`,
                background: "#9e00c4",
              }}
            />
          </span>
          <span className="hval">
            {r.value}
            {unit}
          </span>
        </div>
      ))}
    </div>
  );
}

/** A small, static version of the Taste tab's grid, with initials for names. */
function TasteMini({ pairs }: { pairs: ReturnType<typeof computeTastePairs> }) {
  const players = [...new Map(pairs.flatMap((p) => p.ids.map((id, i) => [id, p.names[i]] as const)))]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const cell = new Map(
    pairs.flatMap(
      (p) =>
        [
          [`${p.ids[0]}|${p.ids[1]}`, p],
          [`${p.ids[1]}|${p.ids[0]}`, p],
        ] as const,
    ),
  );
  const sorted = pairs.map((p) => p.match).sort((a, b) => a - b);
  const rank = (v: number) => (sorted.indexOf(v) + sorted.lastIndexOf(v)) / 2 / Math.max(1, sorted.length - 1);
  const twins = pairs[0];
  // Shortest start of each name that no one else shares: "May" and "Mar", not "M" twice.
  const short = (name: string) => {
    for (let n = 1; n < name.length; n++) {
      const pre = name.slice(0, n);
      if (players.every((p) => p.name === name || !p.name.startsWith(pre))) return pre;
    }
    return name;
  };

  return (
    <>
      <div className="taste-mini" style={{ gridTemplateColumns: `26px repeat(${players.length}, 1fr)` }}>
        <span />
        {players.map((p) => (
          <span key={p.id} className="tm-head">
            {short(p.name)}
          </span>
        ))}
        {players.map((row) => (
          <div key={row.id} className="tm-row">
            <span className="tm-head">{short(row.name)}</span>
            {players.map((col) => {
              const p = cell.get(`${row.id}|${col.id}`);
              return (
                <span
                  key={col.id}
                  className="tm-cell"
                  title={p ? `${p.names.join(" & ")}: ${p.match}% match` : undefined}
                  style={{
                    background: p ? shade(rank(p.match)) : "transparent",
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
      {twins && (
        <p className="sub l-caption">
          Taste twins: <strong>{twins.names.join(" & ")}</strong>, {twins.match}% match.
        </p>
      )}
    </>
  );
}

/** The big upload target: reads the export here, then the upload page asks for a name. */
function ExportDrop({ light }: { light?: boolean }) {
  const router = useRouter();
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handle(list: FileList | null) {
    if (!list?.length) return;
    setError(null);
    setLoading(true);
    try {
      setDropped(await loadExport([...list]));
      router.push("/upload");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong reading that file.");
      setLoading(false);
    }
  }

  return (
    <>
      <label
        className={`l-drop${light ? " light" : ""}${dragging ? " active" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handle(e.dataTransfer.files);
        }}
      >
        <svg
          viewBox="0 0 24 24"
          width="40"
          height="40"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M12 15V4M7 9l5-5 5 5" />
          <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
        </svg>
        <span className="l-drop-title">{loading ? "Reading your league…" : "Drop your Music League export here"}</span>
        <span className="l-drop-sub">The .zip, or the CSVs inside it</span>
        <span className={light ? "button" : "button light"}>Choose file</span>
        <input
          type="file"
          accept=".zip,.csv"
          multiple
          hidden
          onChange={(e) => {
            handle(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {error && <p className={`l-drop-error${light ? " light" : ""}`}>{error}</p>}
    </>
  );
}

const ord = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;

/** A mock of the app with the demo league, with tabs you can click. */
function AppPreview({ d }: { d: ReturnType<typeof useDemo> }) {
  const [tab, setTab] = useState(TABS[0]);
  const champ = d.overview.race[0];
  const p = d.champProfile;
  const title: Record<string, string> = {
    Overview: champ ? `${champ.name} took the crown.` : "Overview",
    Songs: "Songs",
    Voting: "Voting",
    Taste: "Taste",
    "Player stats": p?.name ?? "Player stats",
  };

  return (
    <div className="l-window">
      <div className="l-window-bar" aria-hidden>
        <span className="dots">
          <i />
          <i />
          <i />
        </span>
        <span className="url">musicleaguerecap.com</span>
      </div>
      <div className="l-window-body">
        <p className="eyebrow">
          {d.season.leagueName} · {d.season.seasonName}
        </p>
        <div className="l-window-tabs" role="tablist" aria-label="Preview the app">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={t === tab}
              className={t === tab ? "on" : ""}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <p className="l-window-title">{title[tab]}</p>
        <div className="l-window-panel" role="tabpanel">
          {tab === "Overview" && (
            <>
              <p className="chart-title">Running total, round by round</p>
              <RaceChart rounds={d.overview.rounds} race={d.overview.race} />
            </>
          )}
          {tab === "Songs" && (
            <>
              <p className="chart-title">Highest-scoring songs of the season</p>
              <Bars
                rows={d.topSongs.map((s) => ({
                  key: `${s.roundId}|${s.uri}`,
                  name: s.title,
                  by: s.submitter,
                  value: s.points,
                }))}
                unit=""
              />
            </>
          )}
          {tab === "Voting" && (
            <>
              <p className="chart-title">Biggest fans: most points from one player to another</p>
              <Bars
                rows={d.fans.map((f) => ({
                  key: `${f.voterId}|${f.partnerId}`,
                  name: `${f.voterName} → ${f.partnerName}`,
                  value: f.given,
                }))}
                unit=""
              />
            </>
          )}
          {tab === "Taste" && (
            <>
              <p className="chart-title">Most alike: how often two players voted the same way</p>
              <Bars
                rows={d.taste
                  .slice(0, 8)
                  .map((t) => ({ key: t.ids.join(), name: t.names.join(" & "), value: t.match }))}
                unit="%"
              />
            </>
          )}
          {tab === "Player stats" && p && (
            <div className="l-stats">
              <Stat label="Finished" value={ord(p.place)} sub={`of ${p.players} players`} />
              <Stat label="Points" value={String(p.totalPoints)} sub={`${p.perRound.toFixed(1)} a round`} />
              {p.best && (
                <Stat label="Best song" value={p.best.title} sub={`${p.best.points} points in ${p.best.roundName}`} />
              )}
              {p.gotFrom[0] && (
                <Stat label="Biggest fan" value={p.gotFrom[0].name} sub={`Gave them ${p.gotFrom[0].points} points`} />
              )}
              {p.taste[0] && <Stat label="Taste twin" value={p.taste[0].name} sub={`${p.taste[0].match}% match`} />}
              {p.gaveTo[0] && (
                <Stat
                  label="Their favorite"
                  value={p.gaveTo[0].name}
                  sub={`Got ${p.gaveTo[0].points} points from them`}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="l-stat">
      <span className="tile-label">{label}</span>
      <span className="award-winner">{value}</span>
      <span className="sub">{sub}</span>
    </div>
  );
}
