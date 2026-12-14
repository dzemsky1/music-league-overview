/**
 * Two players, drawn for the taste slides: "twins" bob along in perfect sync, holding hands;
 * "opposites" stand back to back, arms crossed, never agreeing on a song.
 */
export type DuoKind = "twins" | "opposites";

const INK = "#2b0016";
const line = { stroke: INK, strokeWidth: 2.4, fill: "none", strokeLinecap: "round" } as const;

type Person = { cx: number; shirt: string; skin: string; hair: string; initial: string };

function Head({ p, look = 0, mood }: { p: Person; look?: number; mood: "happy" | "grumpy" }) {
  const { cx } = p;
  return (
    <>
      <circle cx={cx} cy={92} r={26} fill={p.skin} />
      <path d={`M${cx - 27} 90a27 27 0 0 1 54 0q-8-20-27-20t-27 20z`} fill={p.hair} />
      {mood === "happy" ? (
        <>
          <path d={`M${cx - 12} 95q4-5 8 0M${cx + 4} 95q4-5 8 0`} {...line} />
          <path d={`M${cx - 8} 104q8 8 16 0`} {...line} />
          <circle cx={cx - 15} cy={102} r={3.5} fill="#ff8fb3" opacity={0.8} />
          <circle cx={cx + 15} cy={102} r={3.5} fill="#ff8fb3" opacity={0.8} />
        </>
      ) : (
        <>
          <path d={`M${cx - 13 + look} 86l8 3M${cx + 13 + look} 86l-8 3`} {...line} />
          <circle cx={cx - 7 + look} cy={95} r={2.4} fill={INK} />
          <circle cx={cx + 7 + look} cy={95} r={2.4} fill={INK} />
          <path d={`M${cx - 7 + look} 108q7-5 14 0`} {...line} />
        </>
      )}
    </>
  );
}

function Body({ p, initialY = 172 }: { p: Person; initialY?: number }) {
  return (
    <>
      <rect x={p.cx - 32} y={122} width={64} height={76} rx={28} fill={p.shirt} />
      <text x={p.cx} y={initialY} textAnchor="middle" className="td-initial">
        {p.initial}
      </text>
    </>
  );
}

export default function TasteDuo({ kind, names }: { kind: DuoKind; names: [string, string] }) {
  const initial = (n: string) => n.trim().charAt(0).toUpperCase();
  if (kind === "twins") {
    const a: Person = { cx: 110, shirt: "#ffb84d", skin: "#f4c7a1", hair: "#3a1d0f", initial: initial(names[0]) };
    const b: Person = { cx: 210, shirt: "#5ec8ff", skin: "#8d5a3c", hair: "#1a0d06", initial: initial(names[1]) };
    return (
      <svg className="duo-art twins" viewBox="0 0 320 210" role="img" aria-label={`${names[0]} and ${names[1]} bobbing along in perfect sync`}>
        {/* Notes rise from both at once */}
        {[a, b].map((p) => (
          <g key={p.cx}>
            <text x={p.cx - 34} y={52} className="td-note">♪</text>
            <text x={p.cx + 22} y={46} className="td-note n2">♫</text>
          </g>
        ))}
        {/* Outer arms pump together */}
        <path className="td-pump l" d={`M${a.cx - 26} 140L${a.cx - 50} 108`} stroke={a.shirt} strokeWidth={14} strokeLinecap="round" />
        <path className="td-pump r" d={`M${b.cx + 26} 140L${b.cx + 50} 108`} stroke={b.shirt} strokeWidth={14} strokeLinecap="round" />
        {/* Holding hands in the middle */}
        <path d={`M${a.cx + 26} 150Q160 172 ${b.cx - 26} 150`} stroke="#ffd1a8" strokeWidth={12} fill="none" strokeLinecap="round" />
        <circle cx={160} cy={163} r={8} fill="#ff4fd8" />
        <Body p={a} />
        <Body p={b} />
        {[a, b].map((p) => (
          <g key={p.cx} className="td-bob">
            <Head p={p} mood="happy" />
            <path d={`M${p.cx - 29} 92a29 29 0 0 1 58 0`} stroke="#ff4fd8" strokeWidth={6} fill="none" />
            <rect x={p.cx - 35} y={84} width={11} height={22} rx={5.5} fill="#ff4fd8" />
            <rect x={p.cx + 24} y={84} width={11} height={22} rx={5.5} fill="#ff4fd8" />
          </g>
        ))}
      </svg>
    );
  }

  const a: Person = { cx: 100, shirt: "#ff6b3d", skin: "#f4c7a1", hair: "#3a1d0f", initial: initial(names[0]) };
  const b: Person = { cx: 220, shirt: "#3e8bff", skin: "#8d5a3c", hair: "#1a0d06", initial: initial(names[1]) };
  return (
    <svg className="duo-art opposites" viewBox="0 0 320 210" role="img" aria-label={`${names[0]} and ${names[1]} back to back, arms crossed`}>
      <rect x={10} y={20} width={150} height={186} rx={20} fill="#ff6b3d" opacity={0.22} />
      <rect x={160} y={20} width={150} height={186} rx={20} fill="#3e8bff" opacity={0.22} />
      <path className="td-crack" d="M160 14l-9 30 14 18-12 26 13 22-11 30 10 22-5 40" stroke="#fff" strokeWidth={3} fill="none" strokeLinejoin="round" />
      {/* Thought bubbles: one loves it while the other hates it, then they swap */}
      {[
        { x: 52, p: a, cls: "" },
        { x: 268, p: b, cls: " late" },
      ].map(({ x, cls }) => (
        <g key={x}>
          <circle cx={x} cy={44} r={18} fill="#fff" />
          <circle cx={x + (x < 160 ? 16 : -16)} cy={66} r={4} fill="#fff" />
          <text x={x} y={51} textAnchor="middle" className={`td-think love${cls}`}>♥</text>
          <text x={x} y={51} textAnchor="middle" className={`td-think hate${cls}`}>✕</text>
        </g>
      ))}
      {[
        { p: a, look: -7, lean: -7, cls: "" },
        { p: b, look: 7, lean: 7, cls: " late" },
      ].map(({ p, look, lean, cls }) => (
        <g key={p.cx} transform={`rotate(${lean} ${p.cx} 198)`}>
          <Body p={p} initialY={188} />
          {/* Arms crossed: two forearms over the chest */}
          <rect x={p.cx - 28} y={138} width={56} height={14} rx={7} fill={p.shirt} stroke={INK} strokeOpacity={0.3} strokeWidth={2} transform={`rotate(12 ${p.cx} 145)`} />
          <rect x={p.cx - 28} y={138} width={56} height={14} rx={7} fill={p.shirt} stroke={INK} strokeOpacity={0.3} strokeWidth={2} transform={`rotate(-12 ${p.cx} 145)`} />
          <g className={`td-shake${cls}`}>
            <Head p={p} look={look} mood="grumpy" />
          </g>
        </g>
      ))}
    </svg>
  );
}
