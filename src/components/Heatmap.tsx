"use client";

import { Fragment, useState } from "react";
import type { Direction } from "@/lib/couples";
import { fmt, signed } from "./DirectionDetail";

const FAINT = "#f4ecf8";
const HUE = "#9e00c4";

/** One hue: the least generous pairs are faintest, the most generous darkest. */
function shade(value: number, lo: number, hi: number) {
  const t = hi > lo ? (value - lo) / (hi - lo) : 0.5;
  return `color-mix(in oklab, ${HUE} ${Math.round(6 + t * 94)}%, ${FAINT})`;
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
  const lo = Math.min(...directions.map((d) => d.excess), 0);
  const hi = Math.max(...directions.map((d) => d.excess), 0);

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
          style={{ gridTemplateColumns: `auto repeat(${players.length}, minmax(28px, 1fr))` }}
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
                    style={{ background: shade(d.excess, lo, hi) }}
                    aria-label={`${d.voterName} gave ${d.partnerName} ${fmt(d.given)} points, expected ${fmt(d.expected)}${d.couple ? " (a couple)" : ""}`}
                    onMouseEnter={() => setHover(d)}
                    onFocus={() => setHover(d)}
                  >
                    {d.couple && (
                      <span className={`hm-heart${hi > lo && (d.excess - lo) / (hi - lo) > 0.5 ? " light" : ""}`} aria-hidden>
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
      <span className="hm-ramp" style={{ background: `linear-gradient(90deg, ${FAINT}, ${HUE})` }} />
      <span>More</span>
    </div>
  );
}
