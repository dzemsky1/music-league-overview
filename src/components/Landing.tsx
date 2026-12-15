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
import { computeTastePairs } from "@/lib/profile";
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
    return {
      season,
      overview,
      teasers,
      songs,
      couples,
      fans,
      taste,
      awards: SHOWN_AWARDS.map((l) => awards.find((a) => a.label === l)).filter((a) => a !== undefined),
    };
  }, []);
}

export default function Landing() {
  const d = useDemo();
  const champ = d.overview.race[0];

  return (
    <main className="landing">
      <section className="l-hero">
        <div className="l-hero-copy">
          <p className="l-pill">For Music League players</p>
          <h1>Your league has secrets.</h1>
          <p className="lede">
            Drop in your Music League export and find out who really won, who votes for their partner, and who shares
            your taste. Then watch the whole season as a Wrapped.
          </p>
          <ExportDrop light />
          <div className="l-actions">
            <span className="l-or">Just curious?</span>
            <Link href="/demo" className="l-secondary">
              {PLAY}
              Watch the demo Wrapped
            </Link>
          </div>
        </div>
        <Link href="/demo" className="hero-phone" aria-label="Watch the demo Wrapped">
          <WrappedPreview slides={d.teasers} />
        </Link>
      </section>

      <section className="l-stage l-bleed" aria-label="A look at the app, using a demo league">
        <div className="l-stage-inner">
          <div className="l-window" aria-hidden>
            <div className="l-window-bar">
              <span className="dots">
                <i />
                <i />
                <i />
              </span>
              <span className="url">music-league-breakdown.com</span>
            </div>
            <div className="l-window-body">
              <p className="eyebrow">
                {d.season.leagueName} · {d.season.seasonName}
              </p>
              <p className="l-window-title">{champ ? `${champ.name} took the crown.` : "Your league"}</p>
              <div className="l-window-tabs">
                {TABS.map((t, i) => (
                  <span key={t} className={i === 0 ? "on" : ""}>
                    {t}
                  </span>
                ))}
              </div>
              <p className="chart-title">Running total, round by round</p>
              <RaceChart rounds={d.overview.rounds} race={d.overview.race} />
            </div>
          </div>
        </div>
      </section>

      <section className="l-section">
        <div className="l-head">
          <p className="eyebrow">The breakdown</p>
          <h2 className="l-title">Every stat your group chat argues about.</h2>
          <p className="lede">Charts, rankings and awards, built from every vote in your export.</p>
        </div>

        <div className="bento">
          <Card wide label="Songs" title="The songs that won the season">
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

          <Card label="Couples" title="Who votes for their partner a little too much">
            {d.couples[0] && (
              <div className="l-big">
                <strong>+{Math.round(d.couples[0].totalExcess)}</strong>
                <span className="sub">
                  extra points {d.couples[0].names.join(" & ")} gave each other, beyond what everyone else did.
                </span>
              </div>
            )}
            <div className="l-couples">
              {d.couples.map((c, i) => (
                <div key={c.names.join()} className="l-couple">
                  <span className="rank">{i + 1}</span>
                  <span className="name">
                    {c.names.join(" & ")} <span className="heart">♥</span>
                  </span>
                  <span className="pts">
                    {c.totalExcess >= 0 ? "+" : "−"}
                    {Math.abs(Math.round(c.totalExcess))}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card label="Taste" title="Who shares your taste, and who never will">
            <TasteMini pairs={d.taste} />
          </Card>

          <Card label="Voting" title="Everyone's biggest fan">
            <Bars
              rows={d.fans.map((f) => ({
                key: `${f.voterId}|${f.partnerId}`,
                name: `${f.voterName} → ${f.partnerName}`,
                value: f.given,
              }))}
              unit=""
            />
          </Card>

          <Card label="Awards" title="Twenty awards, earned or not">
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

      <section className="l-wrapped l-bleed">
        <div className="l-wrapped-copy">
          <p className="eyebrow">Wrapped</p>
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
          <p className="eyebrow">How it works</p>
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
        <p className="lede">Your league&apos;s secrets are one upload away.</p>
        <ExportDrop />
      </section>
    </main>
  );
}

function Card({
  label,
  title,
  wide,
  children,
}: {
  label: string;
  title: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`bento-card${wide ? " wide" : ""}`}>
      <p className="bento-label">{label}</p>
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
