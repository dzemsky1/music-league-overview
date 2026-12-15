/** Players in a ring with every vote between them as a faint thread; the biggest crushes are drawn bold, with hearts running along them. */
export default function WrappedCrush({
  names,
  edges,
}: {
  names: string[];
  /** from/to index into names; weight is points given. The top crushes are marked. */
  edges: { from: number; to: number; weight: number; top: boolean }[];
}) {
  const W = 300;
  const H = 230;
  const cx = W / 2;
  const cy = H / 2;
  const R = 78;
  const n = names.length;
  const pos = names.map((_, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a), a };
  });
  const max = Math.max(1, ...edges.map((e) => e.weight));
  const featured = new Set(edges.filter((e) => e.top).flatMap((e) => [e.from, e.to]));

  // A curve bowed toward the middle, nudged to one side so A→B and B→A don't sit on top of each other.
  const curve = (e: { from: number; to: number }, inset: number) => {
    const a = pos[e.from];
    const b = pos[e.to];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const qx = mx + (cx - mx) * 0.45 + (-dy / len) * 10;
    const qy = my + (cy - my) * 0.45 + (dx / len) * 10;
    // Stop short of the target dot so the arrowhead shows.
    const ex = b.x + ((qx - b.x) / Math.hypot(qx - b.x, qy - b.y)) * inset;
    const ey = b.y + ((qy - b.y) / Math.hypot(qx - b.x, qy - b.y)) * inset;
    return `M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${qx.toFixed(1)},${qy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
  };
  const short = (s: string) => (s.length > 9 ? `${s.slice(0, 8)}…` : s);
  const tops = edges.filter((e) => e.top).sort((a, b) => a.weight - b.weight);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-crush" aria-hidden>
      <defs>
        <marker id="w-crush-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0,1 L9,5 L0,9 z" className="w-crush-head" />
        </marker>
      </defs>

      {edges
        .filter((e) => !e.top)
        .map((e, i) => (
          <path
            key={`t${i}`}
            d={curve(e, 0)}
            className="w-crush-thread"
            style={{ opacity: 0.05 + 0.25 * (e.weight / max), animationDelay: `${0.3 + (i % 12) * 0.04}s` }}
          />
        ))}

      {tops.map((e, i) => {
        const d = curve(e, 9);
        return (
          <g key={`c${i}`} className="w-crush-top">
            <path d={d} pathLength={1} markerEnd="url(#w-crush-arrow)" style={{ strokeWidth: 2 + 2.2 * (e.weight / max), animationDelay: `${1.3 + i * 0.35}s` }} />
            <text className="w-crush-heart" dy="0.35em" textAnchor="middle" style={{ offsetPath: `path("${d}")`, animationDelay: `${2.4 + i * 0.5}s` }}>
              ♥
            </text>
          </g>
        );
      })}

      {pos.map((p, i) => {
        const hot = featured.has(i);
        const lx = cx + (R + 16) * Math.cos(p.a);
        const ly = cy + (R + 16) * Math.sin(p.a);
        const anchor = Math.abs(Math.cos(p.a)) < 0.3 ? "middle" : Math.cos(p.a) > 0 ? "start" : "end";
        return (
          <g key={i} className="w-crush-node" style={{ animationDelay: `${0.1 + i * 0.05}s` }}>
            <circle cx={p.x} cy={p.y} r={hot ? 7 : 4.5} className={hot ? "hot" : ""} />
            {hot && (
              <text x={lx} y={ly} dy="0.35em" textAnchor={anchor} className="w-crush-name">
                {short(names[i])}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
