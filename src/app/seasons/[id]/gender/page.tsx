"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo } from "react";
import SeasonHeader, { SeasonNotFound } from "@/components/SeasonHeader";
import { computeGender, type VoterLean } from "@/lib/gender";
import { applyMerges, EMPTY_TAGS, useTagsFor, useSeasons, type Gender } from "@/lib/store";

const LABEL: Record<Gender, { one: string; many: string; songs: string }> = {
  m: { one: "man", many: "men", songs: "men's" },
  f: { one: "woman", many: "women", songs: "women's" },
};
const other = (g: Gender): Gender => (g === "m" ? "f" : "m");
const pct = (x: number) => `${Math.round(x * 100)}%`;
const num = (x: number) => (Math.round(x * 10) / 10 || 0).toString().replace("-", "−");
const names = (ls: VoterLean[]) => ls.map((l) => l.name).join(" & ");

export default function GenderPage() {
  const { id } = useParams<{ id: string }>();
  const seasons = useSeasons();
  const season = seasons?.find((s) => s.id === id);
  const tags = useTagsFor(season) ?? EMPTY_TAGS;
  const stats = useMemo(
    () => (season ? computeGender(applyMerges(season.data, tags), tags) : null),
    [season, tags],
  );

  if (!seasons) return null;
  if (!season || !stats) return <SeasonNotFound />;

  const { average, mostConforming, oppositesAttract, loyalty, scoring, leans, untagged } = stats;
  const ready = average.m.players > 0 && average.f.players > 0;

  return (
    <main>
      <SeasonHeader season={season} />
      <h1>Gender breakdown</h1>
      <p className="lede">How the men and women of the league scored, and who they voted for.</p>

      {!ready ? (
        <section className="empty-card">
          <p className="name">Tag at least one man and one woman</p>
          <p className="sub">Mark everyone&apos;s gender on the Players tab and this page fills in.</p>
          <Link href={`/seasons/${season.id}/players`} className="button">Tag players</Link>
        </section>
      ) : (
        <>
          <section>
            <h2>Head to head</h2>
            <div className="tiles two">
              {(["f", "m"] as const).map((g) => (
                <div key={g} className="tile">
                  <p className="tile-label"><span className={`dot ${g}`} />The average {LABEL[g].one}</p>
                  <p className="tile-value">{num(average[g].perRound)}</p>
                  <p className="sub">points per round · {average[g].players} {average[g].players === 1 ? LABEL[g].one : LABEL[g].many}</p>
                </div>
              ))}
            </div>
            <p className="takeaway">{headToHead(average.m.perRound, average.f.perRound)}</p>
          </section>

          <section>
            <h2>Awards</h2>
            <div className="tiles two">
              {mostConforming.length > 0 && (
                <Award
                  title="Most gender conforming"
                  winners={mostConforming}
                  share={(l) => l.sameShare}
                  blind={(l) => l.blindShare}
                  toward={(l) => l.gender}
                />
              )}
              {oppositesAttract.length > 0 && (
                <Award
                  title="Opposites attract"
                  winners={oppositesAttract}
                  share={(l) => 1 - l.sameShare}
                  blind={(l) => 1 - l.blindShare}
                  toward={(l) => other(l.gender)}
                />
              )}
            </div>
          </section>

          <section>
            <h2>Sticking with their own</h2>
            <div className="tiles two">
              {loyalty.filter((l) => l.voters > 0).map((l) => {
                const diff = Math.round(l.sameShare * 100) - Math.round(l.blindShare * 100);
                return (
                  <div key={l.gender} className="tile">
                    <p className="tile-label">
                      <span className={`dot ${l.gender}`} />
                      {cap(LABEL[l.gender].many)} → {LABEL[l.gender].songs} songs
                    </p>
                    <p className="tile-value">{pct(l.sameShare)}</p>
                    <p className="sub wrap">
                      of {LABEL[l.gender].many}&apos;s points. Voting blind it&apos;d be about {pct(l.blindShare)}, so that&apos;s{" "}
                      {diff === 0 ? "right on chance" : `${Math.abs(diff)} points ${diff > 0 ? "above" : "below"} chance`}.
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <section>
            <h2>The full picture</h2>
            <div className="chart-card">
              <div className="chart-head">
                <div>
                  <p className="chart-title">Points per round, every player</p>
                  <p className="sub">Dashed lines mark each gender&apos;s average.</p>
                </div>
                <Legend />
              </div>
              <PointsChart scoring={scoring} average={average} />
            </div>

            <div className="chart-card">
              <div className="chart-head">
                <div>
                  <p className="chart-title">Share of points given to their own gender</p>
                  <p className="sub">The gray tick is what they&apos;d give by voting blind. Furthest right of it at the top, furthest left at the bottom.</p>
                </div>
                <Legend tick />
              </div>
              <LeanChart leans={leans} />
            </div>
          </section>

          {untagged.length > 0 && (
            <p className="sub wrap footnote">
              Not counted (no gender tagged): {untagged.join(", ")}.{" "}
              <Link href={`/seasons/${season.id}/players`}>Tag them</Link>
            </p>
          )}
        </>
      )}
    </main>
  );
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function headToHead(m: number, f: number) {
  const gap = Math.abs(m - f);
  if (gap < 0.05) return "Dead even. Neither side has bragging rights.";
  const [winner, loser] = f > m ? ["Women", "men"] : ["Men", "women"];
  return `${winner} out-scored ${loser} by ${num(gap)} ${gap === 1 ? "point" : "points"} a round.`;
}

function Award({
  title,
  winners,
  share,
  blind,
  toward,
}: {
  title: string;
  winners: VoterLean[];
  share: (l: VoterLean) => number;
  blind: (l: VoterLean) => number;
  toward: (l: VoterLean) => Gender;
}) {
  const first = winners[0];
  const lift = Math.round(share(first) * 100) - Math.round(blind(first) * 100);
  return (
    <div className="tile award">
      <p className="tile-label">{title}</p>
      <p className="award-name">{names(winners)}</p>
      <p className="sub wrap">
        Gave <strong>{pct(share(first))}</strong> of their points to {LABEL[toward(first)].songs} songs,{" "}
        <strong>{Math.abs(lift)} points {lift >= 0 ? "more" : "less"}</strong> than voting blind ({pct(blind(first))}).
      </p>
    </div>
  );
}

function Legend({ tick }: { tick?: boolean }) {
  return (
    <div className="legend">
      <span><span className="dot f" />Women</span>
      <span><span className="dot m" />Men</span>
      {tick && <span><span className="tick-key" />Blind vote</span>}
    </div>
  );
}

function PointsChart({
  scoring,
  average,
}: {
  scoring: { id: string; name: string; gender: Gender; perRound: number; songs: number }[];
  average: Record<Gender, { perRound: number }>;
}) {
  const max = Math.max(1, ...scoring.map((p) => p.perRound));
  const at = (x: number) => `${(Math.max(0, x) / max) * 100}%`;
  return (
    <div className="hchart">
      {scoring.map((p) => (
        <div key={p.id} className="hrow" title={`${p.name}: ${num(p.perRound)} points per round over ${p.songs} songs`}>
          <span className="hname">{p.name}</span>
          <span className="htrack">
            <span className={`hbar ${p.gender}`} style={{ width: at(p.perRound) }} />
            <span className="avg-line f" style={{ left: at(average.f.perRound) }} />
            <span className="avg-line m" style={{ left: at(average.m.perRound) }} />
          </span>
          <span className="hval">{num(p.perRound)}</span>
        </div>
      ))}
    </div>
  );
}

function LeanChart({ leans }: { leans: VoterLean[] }) {
  return (
    <div className="hchart">
      {leans.map((l) => (
        <div
          key={l.id}
          className="hrow"
          title={`${l.name} gave ${pct(l.sameShare)} of their points to ${LABEL[l.gender].songs} songs (blind vote: ${pct(l.blindShare)})`}
        >
          <span className="hname">{l.name}</span>
          <span className="htrack lean">
            <span className="lean-line" />
            <span className="blind-tick" style={{ left: pct(l.blindShare) }} />
            <span className={`lean-dot ${l.gender}`} style={{ left: pct(l.sameShare) }} />
          </span>
          <span className="hval">{pct(l.sameShare)}</span>
        </div>
      ))}
      <div className="hrow axis">
        <span />
        <span className="axis-labels"><span>0%</span><span>50%</span><span>100%</span></span>
        <span />
      </div>
    </div>
  );
}
