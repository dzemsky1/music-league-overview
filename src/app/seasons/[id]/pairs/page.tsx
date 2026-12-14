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
import { applyMerges, EMPTY_TAGS, useCanEdit, useSeason } from "@/lib/store";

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
  const season = useSeason(id);
  const canEdit = useCanEdit(season);
  const tags = season?.tags ?? EMPTY_TAGS;
  const data = useMemo(() => (season ? applyMerges(season.data, tags) : null), [season, tags]);
  const pairs = useMemo(() => (data ? computeVotingPairs(data, tags) : null), [data, tags]);
  const couples = useMemo(() => (data ? computeCouples(data, tags) : []), [data, tags]);

  if (season === undefined) return null;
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
    label: m.names.join(" ↔ "),
    couple: m.couple,
    given: m.given,
    expected: m.expected,
    excess: m.excess,
    directions: m.directions,
  }));

  return (
    <main>
      <SeasonHeader season={season} />
      <h1>Voting</h1>

      <PairBoard title="Biggest fans" rows={oneWay} />
      <PairBoard title="Mutual admiration" rows={mutual} combined />
      <CouplesCheating couples={couples} seasonId={season.id} canEdit={canEdit} />

      <section>
        <h2>Who favors whom</h2>
        <Heatmap players={players} directions={pairs.oneWay} />
      </section>
    </main>
  );
}

function PairBoard({
  title,
  rows,
  combined,
}: {
  title: string;
  rows: Row[];
  /** Both ways added together. */
  combined?: boolean;
}) {
  const [showAll, setShowAll] = useState(false);
  /** points: total points given. extra: points above what everyone else gave the same songs. */
  const [metric, setMetric] = useState<"points" | "extra">("points");
  const valueLabel = metric === "points" ? (combined ? "Combined" : "Points") : "Vs expected";
  const value = (r: Row) => (metric === "points" ? r.given : r.excess);
  const sorted = [...rows].sort((a, b) => value(b) - value(a) || b.excess - a.excess);
  const visible = showAll ? sorted : sorted.slice(0, TOP);
  const max = Math.max(1, ...sorted.map((r) => Math.abs(value(r))));

  return (
    <section>
      <div className="section-head board-title">
        <h2>{title}</h2>
        <div className="pill-toggle" role="group" aria-label={`${title}: what to rank by`}>
          <button type="button" aria-pressed={metric === "points"} onClick={() => setMetric("points")}>
            Total
          </button>
          <button type="button" aria-pressed={metric === "extra"} onClick={() => setMetric("extra")}>
            Vs expected
          </button>
        </div>
      </div>
      <div className="card board compact">
        <div className="board-head">
          <span>Pair</span>
          <span className="col-bar" />
          <span className="col-num">{valueLabel}</span>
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
