"use client";

import { Fragment, useState } from "react";
import type { Direction } from "@/lib/couples";
import { fmt, signed } from "./DirectionDetail";

/** One purple ramp: a pale, muted lavender at the low end, through mid purple, to deep purple. */
const LOW = "#f5f2f7";
const MID = "#c9a2dc";
const HIGH = "#6f008c";

/** t is the cell's rank among all cells (0 = least extra, 1 = most), so shades spread evenly. */
function shade(t: number) {
  return t < 0.5
    ? `color-mix(in oklab, ${MID} ${Math.round(t * 200)}%, ${LOW})`
    : `color-mix(in oklab, ${HIGH} ${Math.round((t - 0.5) * 200)}%, ${MID})`;
}

export default function Heatmap({
  players,
  directions,
}: {
  players: { id: string; name: string }[];
  directions: (Direction & { couple?: boolean })[];
}) {
  const [hover, setHover] = useState<(Direction & { couple?: boolean }) | null>(null);
  const cell = new Map(directions.map((d) => [`${d.voterId}|${d.partnerId}`, d]));
  // Rank each cell, so a couple of outliers don't squash everyone else into one shade.
  const sorted = [...directions].map((d) => d.excess).sort((a, b) => a - b);
  const rank = (v: number) => {
    if (sorted.length < 2) return 0.5;
    const first = sorted.indexOf(v);
    const last = sorted.lastIndexOf(v);
    return (first + last) / 2 / (sorted.length - 1);
  };

  return (
    <div className="heatmap-card">
      <div className="heatmap-head">
        <p className="heatmap-readout" aria-live="polite">
          {hover ? (
            <>
              <strong>
                {hover.voterName} → {hover.partnerName}
                {hover.couple && <span className="heart"> ♥</span>}
              </strong>{" "}
              gave {fmt(hover.given)} · expected {fmt(hover.expected)} ·{" "}
              <strong>{signed(hover.excess)}</strong>
            </>
          ) : (
            <span className="sub">Hover a square to see the numbers.</span>
          )}
        </p>
        <HeatLegend />
      </div>

      <div className="heatmap-scroll">
        <div
          className="heatmap"
          style={{ gridTemplateColumns: `auto repeat(${players.length}, minmax(28px, 1fr))`, ["--cols" as string]: players.length }}
          onMouseLeave={() => setHover(null)}
        >
          <span className="hm-corner">
            <span>Gave ↓</span>
            <span>To →</span>
          </span>
          {players.map((p) => (
            <span key={p.id} className={`hm-col${hover?.partnerId === p.id ? " on" : ""}`} title={p.name}>
              <span>{p.name}</span>
            </span>
          ))}

          {players.map((row) => (
            <Fragment key={row.id}>
              <span className={`hm-row${hover?.voterId === row.id ? " on" : ""}`}>{row.name}</span>
              {players.map((col) => {
                if (row.id === col.id) return <span key={col.id} className="hm-cell self" aria-hidden />;
                const d = cell.get(`${row.id}|${col.id}`);
                if (!d) return <span key={col.id} className="hm-cell empty" aria-hidden />;
                return (
                  <button
                    key={col.id}
                    type="button"
                    className={`hm-cell${hover === d ? " active" : ""}`}
                    style={{ background: shade(rank(d.excess)) }}
                    aria-label={`${d.voterName} gave ${d.partnerName} ${fmt(d.given)} points, expected ${fmt(d.expected)}${d.couple ? " (a couple)" : ""}`}
                    onMouseEnter={() => setHover(d)}
                    onFocus={() => setHover(d)}
                  >
                    {d.couple && (
                      <span className={`hm-heart${rank(d.excess) > 0.7 ? " light" : ""}`} aria-hidden>
                        ♥
                      </span>
                    )}
                  </button>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

function HeatLegend() {
  return (
    <div className="hm-legend">
      <span>Fewer extra points</span>
      <span className="hm-ramp" style={{ background: `linear-gradient(90deg, ${LOW}, ${MID}, ${HIGH})` }} />
      <span>More</span>
    </div>
  );
}
