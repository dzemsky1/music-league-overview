"use client";

import { useEffect, useRef, useState } from "react";
import type { Round } from "@/lib/parse";
import type { RaceLine } from "@/lib/overview";

/** Drawn at the width it's shown at, so text stays readable on phones. */
const WIDE = 640;
/** Podium colors, in place order. Validated as a colorblind-safe set; names are always labeled. */
const PODIUM = ["#9e00c4", "#f47230", "#00b894"];

export default function RaceChart({ rounds, race }: { rounds: Round[]; race: RaceLine[] }) {
  const [hover, setHover] = useState<RaceLine | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(WIDE);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width) || WIDE));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const narrow = W < 480;
  const H = narrow ? 280 : 320;
  const M = { top: 16, right: narrow ? 84 : 180, bottom: 36, left: 32 };
  const all = race.flatMap((r) => r.totals);
  const lo = Math.min(0, ...all);
  const hi = Math.max(1, ...all);
  const n = rounds.length;
  const x = (i: number) => M.left + (n > 1 ? (i / (n - 1)) * (W - M.left - M.right) : (W - M.left - M.right) / 2);
  const y = (v: number) => H - M.bottom - ((v - lo) / (hi - lo)) * (H - M.top - M.bottom);
  const path = (r: RaceLine) => r.totals.map((t, i) => `${i ? "L" : "M"}${x(i)},${y(t)}`).join(" ");

  const step = hi - lo > 40 ? 10 : 5;
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t);

  const podium = race.filter((r) => r.place <= 3).slice(0, 3);
  const color = (r: RaceLine) => {
    const i = podium.indexOf(r);
    return i >= 0 ? PODIUM[i] : null;
  };

  // End labels for the podium, nudged apart so they never overlap.
  const labels = podium
    .map((r) => ({ r, y: y(r.final) }))
    .sort((a, b) => a.y - b.y)
    .reduce<{ r: RaceLine; y: number }[]>((acc, l) => {
      const prev = acc[acc.length - 1];
      acc.push({ ...l, y: prev && l.y - prev.y < 16 ? prev.y + 16 : l.y });
      return acc;
    }, []);

  // Draw gray lines first, then podium, then the hovered line on top.
  const order = [...race].sort((a, b) => Number(!!color(a)) - Number(!!color(b)) || Number(a === hover) - Number(b === hover));

  return (
    <div ref={box}>
      <p className="heatmap-readout scatter-readout" aria-live="polite">
        {hover ? (
          <>
            <strong>{hover.name}</strong> · {hover.final} pts · finished {ordinal(hover.place)} ·{" "}
            <span className="sub">by round: {hover.totals.join(" → ")}</span>
          </>
        ) : (
          <span className="sub">Hover a line to follow a player.</span>
        )}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="scatter race" onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={M.left} x2={W - M.right} y1={y(t)} y2={y(t)} className={t === 0 ? "grid zero" : "grid"} />
            <text x={M.left - 8} y={y(t)} className="tick" textAnchor="end" dominantBaseline="middle">{t}</text>
          </g>
        ))}
        {rounds.map((r, i) => (
          <text key={r.id} x={x(i)} y={H - M.bottom + 20} className="tick" textAnchor="middle">
            <title>{`Round ${i + 1}: ${r.name}`}</title>
            {i + 1}
          </text>
        ))}

        {order.map((r) => {
          const c = color(r);
          const active = hover === r;
          const stroke = active ? "#111" : c ?? "#d6d6d6";
          return (
            <g key={r.id} onMouseEnter={() => setHover(r)}>
              <path d={path(r)} className="race-hit" />
              <path
                d={path(r)}
                fill="none"
                stroke={stroke}
                strokeWidth={active || c ? 2.5 : 1.5}
                strokeLinejoin="round"
                strokeLinecap="round"
                opacity={hover && !active ? 0.35 : 1}
              />
              {(active || c) &&
                r.totals.map((t, i) => (
                  <circle key={i} cx={x(i)} cy={y(t)} r={4} fill={stroke} stroke="#fff" strokeWidth={2} opacity={hover && !active ? 0.35 : 1} />
                ))}
            </g>
          );
        })}

        {labels.map(({ r, y: ly }) => (
          <text key={r.id} x={x(n - 1) + 12} y={ly} className="end-label" dominantBaseline="middle">
            {narrow ? `${short(r.name)} ${r.final}` : `${ordinal(r.place)} ${r.name} · ${r.final}`}
          </text>
        ))}
        {hover && !podium.includes(hover) && (
          <text x={x(n - 1) + 12} y={y(hover.final)} className="end-label" dominantBaseline="middle">
            {narrow ? short(hover.name) : `${ordinal(hover.place)} ${hover.name}`}
          </text>
        )}
      </svg>
    </div>
  );
}

const short = (name: string) => (name.length > 8 ? `${name.slice(0, 7)}…` : name);

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
