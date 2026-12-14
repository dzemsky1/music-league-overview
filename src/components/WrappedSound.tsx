/** A spinning record, with the league's genres popping out around it. */
export function WrappedRecord({ genres }: { genres: string[] }) {
  // Spots around the record, alternating sides, so labels never sit on it.
  const spots: React.CSSProperties[] = [
    { left: "-14%", top: "6%" },
    { right: "-30%", top: "18%" },
    { left: "-20%", top: "48%" },
    { right: "-18%", top: "54%" },
    { left: "-6%", top: "90%" },
    { right: "-8%", top: "94%" },
  ];
  return (
    <div className="w-record-wrap" aria-hidden>
      <svg viewBox="0 0 200 200" className="w-record">
        <circle cx="100" cy="100" r="96" fill="#0b0b12" />
        {[86, 76, 66, 56, 46].map((r) => (
          <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#24243a" strokeWidth="1.2" />
        ))}
        <path d="M40 60a72 72 0 0 1 40-26" stroke="rgba(255,255,255,0.22)" strokeWidth="5" fill="none" strokeLinecap="round" />
        <circle cx="100" cy="100" r="30" fill="url(#w-label)" />
        <circle cx="100" cy="100" r="4" fill="#0b0b12" />
        <defs>
          <linearGradient id="w-label" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff4fd8" />
            <stop offset="1" stopColor="#3ee0ff" />
          </linearGradient>
        </defs>
      </svg>
      <svg viewBox="0 0 60 120" className="w-tonearm">
        <circle cx="44" cy="12" r="9" fill="#d9d9e6" />
        <path d="M44 12L40 84L22 104" stroke="#d9d9e6" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="12" y="98" width="16" height="12" rx="3" fill="#d9d9e6" transform="rotate(40 20 104)" />
      </svg>
      {genres.map((g, i) => (
        <span key={g} className={`w-genre-pill g${i % 3}`} style={{ ...spots[i % spots.length], "--i": i + 3 } as React.CSSProperties}>
          {g}
        </span>
      ))}
    </div>
  );
}

/** A row of bouncing bars along the bottom of the slide. */
export function Equalizer() {
  return (
    <div className="w-eq" aria-hidden>
      {Array.from({ length: 28 }, (_, i) => (
        <span key={i} style={{ "--d": `${-((i * 0.37) % 1.1).toFixed(2)}s`, "--t": `${(0.7 + ((i * 0.53) % 0.6)).toFixed(2)}s` } as React.CSSProperties} />
      ))}
    </div>
  );
}

/** Shares of a whole as one stacked bar, with a legend. */
export function MixBar({ mix }: { mix: { label: string; share: number }[] }) {
  return (
    <div className="w-mix">
      <div className="w-mix-bar">
        {mix.map((m, i) => (
          <span key={m.label} className={`w-mix-seg s${i}`} style={{ flexGrow: m.share, "--i": i } as React.CSSProperties} />
        ))}
      </div>
      <ul className="w-mix-legend">
        {mix.map((m, i) => (
          <li key={m.label}>
            <span className={`w-mix-dot s${i}`} />
            {m.label} <b>{Math.round(m.share * 100)}%</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
