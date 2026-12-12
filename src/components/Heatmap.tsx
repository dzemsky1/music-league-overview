"use client";

import { Fragment, useState } from "react";
import type { Direction } from "@/lib/couples";
import { fmt, signed } from "./DirectionDetail";

const NEUTRAL = "#efefef";
const POS = "#9e00c4";
const NEG = "#00b894";

/** Shade for extra points: two hues around a gray midpoint. */
function shade(value: number, max: number) {
  const t = max ? Math.min(1, Math.abs(value) / max) : 0;
  if (Math.abs(value) < 0.05) return NEUTRAL;
  return `color-mix(in oklab, ${value > 0 ? POS : NEG} ${Math.round(t * 100)}%, ${NEUTRAL})`;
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
  const max = Math.max(...directions.map((d) => Math.abs(d.excess)), 1);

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
                    style={{ background: shade(d.excess, max) }}
                    aria-label={`${d.voterName} gave ${d.partnerName} ${fmt(d.given)} points, expected ${fmt(d.expected)}${d.couple ? " (a couple)" : ""}`}
                    onMouseEnter={() => setHover(d)}
                    onFocus={() => setHover(d)}
                  >
                    {d.couple && (
                      <span className={`hm-heart${Math.abs(d.excess) / max > 0.5 ? " light" : ""}`} aria-hidden>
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
      <span>Less than expected</span>
      <span
        className="hm-ramp"
        style={{ background: `linear-gradient(90deg, ${NEG}, ${NEUTRAL} 50%, ${POS})` }}
      />
      <span>More</span>
    </div>
  );
}
