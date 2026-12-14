/** The season's race, drawn in: every player's running total, with the podium picked out. */
export default function WrappedRace({ lines }: { lines: { totals: number[]; place: number }[] }) {
  const W = 300;
  const H = 200;
  const pad = 14;
  const n = Math.max(...lines.map((l) => l.totals.length), 1);
  const all = lines.flatMap((l) => l.totals);
  const lo = Math.min(0, ...all);
  const hi = Math.max(1, ...all);
  const x = (i: number) => pad + (n > 1 ? (i / (n - 1)) * (W - pad * 2 - 34) : 0);
  const y = (v: number) => H - pad - ((v - lo) / (hi - lo)) * (H - pad * 2);
  const path = (t: number[]) => t.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  // Back markers first, the winner drawn last so it sits on top.
  const order = [...lines].sort((a, b) => b.place - a.place);
  // Podium markers sit just past the finish, nudged apart so a close finish stays readable.
  const markers = new Map<(typeof lines)[number], number>();
  lines
    .filter((l) => l.place <= 3)
    .sort((a, b) => a.place - b.place)
    .map((l) => ({ l, y: y(l.totals[l.totals.length - 1]) }))
    .sort((a, b) => a.y - b.y)
    .reduce((prev, m) => {
      const my = prev === null ? m.y : Math.max(m.y, prev + 22);
      markers.set(m.l, my);
      return my;
    }, null as number | null);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-race" aria-hidden>
      <line x1={pad} x2={W - pad} y1={y(0)} y2={y(0)} className="w-race-base" />
      {order.map((l, k) => {
        const podium = l.place <= 3;
        const last = l.totals.length - 1;
        return (
          <g key={k} className={podium ? `w-race-line p${l.place}` : "w-race-line"}>
            <path d={path(l.totals)} pathLength={1} />
            {podium && (
              <>
                <circle className="w-race-dot" cx={x(last)} cy={y(l.totals[last])} r={3.5} />
                <path className="w-race-tick" d={`M${x(last) + 4},${y(l.totals[last])} L${x(last) + 16},${markers.get(l)}`} />
                <g className="w-race-end" transform={`translate(${x(last) + 26},${markers.get(l)})`}>
                  <circle r={10} />
                  <text dy="0.35em" textAnchor="middle">{l.place}</text>
                </g>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
