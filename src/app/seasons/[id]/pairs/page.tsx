"use client";

import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import DirectionDetail, { fmt, signed } from "@/components/DirectionDetail";
import CouplesCheating from "@/components/CouplesCheating";
import Heatmap from "@/components/Heatmap";
import SeasonHeader, { SeasonNotFound } from "@/components/SeasonHeader";
import type { Direction } from "@/lib/couples";
import { computeCouples } from "@/lib/couples";
import { computeVotingPairs } from "@/lib/pairs";
import { applyMerges, EMPTY_TAGS, usePlayerTags, useSeasons } from "@/lib/store";

const TOP = 10;

type Row = {
  key: string;
  label: string;
  couple: boolean;
  given: number;
  expected: number;
  excess: number;
  directions: Direction[];
};

export default function PairsPage() {
  const { id } = useParams<{ id: string }>();
  const seasons = useSeasons();
  const tags = usePlayerTags() ?? EMPTY_TAGS;
  const season = seasons?.find((s) => s.id === id);
  const data = useMemo(() => (season ? applyMerges(season.data, tags) : null), [season, tags]);
  const pairs = useMemo(() => (data ? computeVotingPairs(data, tags) : null), [data, tags]);
  const couples = useMemo(() => (data ? computeCouples(data, tags) : []), [data, tags]);

  if (!seasons) return null;
  if (!season || !pairs) return <SeasonNotFound />;

  const playerNames = new Map(pairs.oneWay.flatMap((d) => [[d.voterId, d.voterName], [d.partnerId, d.partnerName]] as const));
  const players = [...playerNames]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));

  const oneWay: Row[] = pairs.oneWay.map((d) => ({
    key: `${d.voterId}|${d.partnerId}`,
    label: `${d.voterName} → ${d.partnerName}`,
    couple: d.couple,
    given: d.given,
    expected: d.expected,
    excess: d.excess,
    directions: [d],
  }));
  const mutual: Row[] = pairs.mutual.map((m) => ({
    key: m.key,
    label: m.names.join(" & "),
    couple: m.couple,
    given: m.given,
    expected: m.expected,
    excess: m.excess,
    directions: m.directions,
  }));

  return (
    <main>
      <SeasonHeader season={season} />
      <h1>Voting pairs</h1>
      <p className="lede">Who votes for whom, and who gives more than the songs earned.</p>

      <PairBoard
        title="Biggest fans"
        description="One way: total points one player gave another."
        rows={oneWay}
        metric="points"
      />
      <PairBoard
        title="Mutual admiration"
        description="Both ways combined: total points two players gave each other."
        rows={mutual}
        metric="points"
      />
      <CouplesCheating couples={couples} seasonId={season.id} />

      <section>
        <h2>Everyone vs. everyone</h2>
        <p className="sub wrap board-desc">Each square is the extra points the player on the left gave the player on top, compared with what was expected.</p>
        <Heatmap players={players} directions={pairs.oneWay} />
      </section>
    </main>
  );
}

function PairBoard({
  title,
  description,
  rows,
  metric,
}: {
  title: string;
  description: string;
  rows: Row[];
  /** points: total points given. extra: points above expected. */
  metric: "points" | "extra";
}) {
  const [showAll, setShowAll] = useState(false);
  const value = (r: Row) => (metric === "points" ? r.given : r.excess);
  const sorted = [...rows].sort((a, b) => value(b) - value(a) || b.excess - a.excess);
  const visible = showAll ? sorted : sorted.slice(0, TOP);
  const max = Math.max(1, ...sorted.map((r) => Math.abs(value(r))));

  return (
    <section>
      <h2>{title}</h2>
      <p className="sub wrap board-desc">{description}</p>
      <div className="card board compact">
        <div className="board-head">
          <span>Pair</span>
          <span className="col-bar" />
          <span className="col-num">{metric === "points" ? "Points" : "Extra"}</span>
        </div>
        {visible.map((r, i) => {
          const v = value(r);
          const width = `${(Math.abs(v) / max) * (metric === "points" ? 100 : 50)}%`;
          return (
            <details key={r.key} className="board-row">
              <summary>
                <span className="rank">{i + 1}</span>
                <span className="couple-cell">
                  <span className="name">
                    {r.label}
                    {r.couple && <span className="heart" title="A couple"> ♥</span>}
                  </span>
                </span>
                <span className="col-bar">
                  <span className={`bar${metric === "points" ? " from-zero" : ""}`} aria-hidden>
                    <span
                      className={`bar-fill ${v >= 0 ? "pos" : "neg"}`}
                      style={metric === "points" ? { left: 0, width } : v >= 0 ? { left: "50%", width } : { right: "50%", width }}
                    />
                  </span>
                </span>
                <span className="col-num score">{metric === "points" ? fmt(v) : signed(v)}</span>
              </summary>
              <div className="breakdown">
                {r.directions.map((d) => (
                  <DirectionDetail key={d.voterId} d={d} />
                ))}
              </div>
            </details>
          );
        })}
      </div>
      {sorted.length > TOP && (
        <button type="button" className="button ghost show-all" onClick={() => setShowAll(!showAll)}>
          {showAll ? "Show top 10" : `Show all ${sorted.length}`}
        </button>
      )}
    </section>
  );
}
