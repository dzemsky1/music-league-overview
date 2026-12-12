/** Animated illustration: a couple in bed, one strumming a ukulele, one singing along in headphones. */
export default function CoupleInBed() {
  const ink = "#2b0016";
  return (
    <svg className="couple-art" viewBox="0 0 320 250" role="img" aria-label="A couple in bed playing music together">
      {/* Night sky */}
      <g className="ci-twinkle">
        <path d="M292 30a14 14 0 1 1-12-20 11 11 0 0 0 12 20z" fill="#fff6c2" />
      </g>
      <path className="ci-star s1" d="M250 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff6c2" />
      <path className="ci-star s2" d="M30 30l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill="#fff6c2" />

      {/* Headboard and pillows */}
      <rect x="30" y="52" width="260" height="112" rx="30" fill="#8c1d52" />
      <rect x="44" y="66" width="232" height="10" rx="5" fill="#a52a64" />
      <ellipse cx="108" cy="150" rx="54" ry="20" fill="#fff6fa" />
      <ellipse cx="212" cy="150" rx="54" ry="20" fill="#fff6fa" />

      {/* Person A: ukulele player */}
      <rect x="80" y="134" width="60" height="52" rx="26" fill="#ffb84d" />
      <g transform="rotate(7 110 136)">
        <g className="ci-head a">
          <rect x="84" y="108" width="10" height="34" rx="5" fill="#3a1d0f" />
          <rect x="126" y="108" width="10" height="34" rx="5" fill="#3a1d0f" />
          <circle cx="110" cy="112" r="24" fill="#f4c7a1" />
          <path d="M85 114a25 25 0 0 1 50 0q-6-17-25-17t-25 17z" fill="#3a1d0f" />
          <path d="M101 113q4 4 8 0M113 113q4 4 8 0" stroke={ink} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M104 122q6 5 12 0" stroke={ink} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <circle cx="98" cy="120" r="3.5" fill="#ff8fb3" opacity="0.8" />
          <circle cx="122" cy="120" r="3.5" fill="#ff8fb3" opacity="0.8" />
        </g>
      </g>

      {/* Person B: singing along in headphones */}
      <rect x="180" y="134" width="60" height="52" rx="26" fill="#5ec8ff" />
      <g transform="rotate(-7 210 136)">
        <g className="ci-head b">
          <circle cx="193" cy="100" r="11" fill="#1a0d06" />
          <circle cx="204" cy="91" r="12" fill="#1a0d06" />
          <circle cx="217" cy="91" r="12" fill="#1a0d06" />
          <circle cx="228" cy="100" r="11" fill="#1a0d06" />
          <circle cx="210" cy="113" r="24" fill="#8d5a3c" />
          <path d="M201 112q4 4 8 0M213 112q4 4 8 0" stroke={ink} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <ellipse className="ci-mouth" cx="211" cy="124" rx="3.2" ry="4" fill={ink} />
          <circle cx="198" cy="120" r="3.5" fill="#ff8fb3" opacity="0.6" />
          <circle cx="223" cy="120" r="3.5" fill="#ff8fb3" opacity="0.6" />
          <path d="M184 112a26 26 0 0 1 52 0" stroke={ink} strokeWidth="5" fill="none" strokeLinecap="round" />
          <rect x="179" y="105" width="10" height="18" rx="4" fill={ink} />
          <rect x="231" y="105" width="10" height="18" rx="4" fill={ink} />
        </g>
      </g>

      {/* Blanket */}
      <path d="M14 178q146-30 292 0v52q0 14-14 14H28q-14 0-14-14z" fill="#ffffff" />
      <path d="M22 196q138-24 276 0M22 216q138-20 276 0" stroke="#ffc2dd" strokeWidth="6" fill="none" strokeLinecap="round" />

      {/* Ukulele, held across A's lap */}
      <path d="M86 146q-6 4-7 6" stroke="#ffb84d" strokeWidth="11" strokeLinecap="round" fill="none" />
      <g transform="translate(124 168) rotate(20)">
        <rect x="-74" y="-5" width="12" height="10" rx="2.5" fill="#6b3512" />
        <rect x="-64" y="-3" width="44" height="6" rx="2" fill="#8a4a1c" />
        <circle cx="-15" cy="0" r="11" fill="#e08a3c" />
        <circle cx="0" cy="0" r="15" fill="#e08a3c" />
        <circle cx="-8" cy="0" r="4" fill="#5a2d0c" />
        <path d="M-64-1.2h66M-64 1.2h66" stroke="#fff3e0" strokeWidth="0.6" />
      </g>
      <circle cx="79" cy="152" r="6" fill="#f4c7a1" />
      <g className="ci-strum">
        <path d="M138 150q-4 8-10 14" stroke="#ffb84d" strokeWidth="11" strokeLinecap="round" fill="none" />
        <circle cx="127" cy="165" r="6.5" fill="#f4c7a1" />
      </g>

      {/* Notes and hearts drifting up */}
      {[
        { x: 146, y: 150, d: 0 },
        { x: 162, y: 140, d: 1.1 },
        { x: 132, y: 138, d: 2.2 },
      ].map((n, i) => (
        <g key={i} transform={`translate(${n.x} ${n.y})`}>
          <g className="ci-float" style={{ animationDelay: `${n.d}s` }}>
            <circle cx="0" cy="0" r="4.5" fill={ink} />
            <path d="M4 0V-17q6 2 9 7" stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </g>
        </g>
      ))}
      {[
        { x: 160, y: 100, d: 0.6 },
        { x: 172, y: 112, d: 2 },
      ].map((h, i) => (
        <g key={i} transform={`translate(${h.x} ${h.y})`}>
          <g className="ci-float heart" style={{ animationDelay: `${h.d}s` }}>
            <path d="M0 6s-7-4.4-7-9.4A3.9 3.9 0 0 1 0-5.6a3.9 3.9 0 0 1 7 2.2C7 1.6 0 6 0 6z" fill="#ff2e7e" />
          </g>
        </g>
      ))}
    </svg>
  );
}
