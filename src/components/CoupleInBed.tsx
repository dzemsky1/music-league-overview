/**
 * Animated illustration of the same couple in bed, in three moods:
 * sweet (ukulele and headphones), angel (halos) and devil (horns, a boombox and a slipped ballot).
 */
export type CoupleMood = "sweet" | "angel" | "devil";

const INK = "#2b0016";
const RED = "#e0173f";
const stroke = { stroke: INK, strokeWidth: 2.2, fill: "none", strokeLinecap: "round" } as const;

export default function CoupleInBed({ mood = "sweet" }: { mood?: CoupleMood }) {
  const devil = mood === "devil";
  const label = {
    sweet: "A couple in bed playing music together",
    angel: "An angelic couple in bed with halos, playing music",
    devil: "A devilish couple in bed with horns, slipping each other a ballot over a boombox",
  }[mood];

  return (
    <svg className={`couple-art mood-${mood}`} viewBox="0 0 320 250" role="img" aria-label={label}>
      {/* Night sky */}
      <path d="M292 30a14 14 0 1 1-12-20 11 11 0 0 0 12 20z" fill={devil ? "#ffb3a1" : "#fff6c2"} />
      <path className="ci-star s1" d="M250 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill={devil ? "#ffb3a1" : "#fff6c2"} />
      <path className="ci-star s2" d="M30 30l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill={devil ? "#ffb3a1" : "#fff6c2"} />

      {/* A devil's tail, sneaking out from under the covers */}
      {devil && (
        <g className="ci-tail">
          <path d="M286 214q30 2 26-24q-2-12 6-18" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M318 172l-2 12-9-7z" fill={INK} />
        </g>
      )}

      {/* Headboard and pillows */}
      <rect x="30" y="52" width="260" height="112" rx="30" fill={devil ? "#3a0a1a" : "#8c1d52"} />
      <rect x="44" y="66" width="232" height="10" rx="5" fill={devil ? "#5c1028" : "#a52a64"} />
      <ellipse cx="108" cy="150" rx="54" ry="20" fill={devil ? "#ffe3ea" : "#fff6fa"} />
      <ellipse cx="212" cy="150" rx="54" ry="20" fill={devil ? "#ffe3ea" : "#fff6fa"} />

      {/* Person A */}
      <rect x="80" y="134" width="60" height="52" rx="26" fill="#ffb84d" />
      <g transform={`rotate(${devil ? -4 : 7} 110 136)`}>
        <g className="ci-head a">
          <rect x="84" y="108" width="10" height="34" rx="5" fill="#3a1d0f" />
          <rect x="126" y="108" width="10" height="34" rx="5" fill="#3a1d0f" />
          <circle cx="110" cy="112" r="24" fill="#f4c7a1" />
          <path d="M85 114a25 25 0 0 1 50 0q-6-17-25-17t-25 17z" fill="#3a1d0f" />
          {devil ? (
            <>
              <path d="M95 95q-7-8-4-17q6 6 11 14z M125 95q7-8 4-17q-6 6-11 14z" fill={RED} />
              <path d="M100 105l8 3M120 105l-8 3" {...stroke} strokeWidth={2.6} />
              <path d="M101 113h8M113 113h8" {...stroke} />
              <circle cx="107.5" cy="115.5" r="2" fill={INK} />
              <circle cx="119.5" cy="115.5" r="2" fill={INK} />
              <path d="M103 122q8 5 14-3" {...stroke} />
            </>
          ) : (
            <>
              <path d="M101 113q4 4 8 0M113 113q4 4 8 0" {...stroke} />
              <path d="M104 122q6 5 12 0" {...stroke} />
            </>
          )}
          <circle cx="98" cy="120" r="3.5" fill="#ff8fb3" opacity="0.8" />
          <circle cx="122" cy="120" r="3.5" fill="#ff8fb3" opacity="0.8" />
        </g>
        {mood === "angel" && <ellipse className="ci-halo" cx="110" cy="80" rx="15" ry="4.5" stroke="#ffe066" strokeWidth="3.5" fill="none" />}
      </g>

      {/* Person B */}
      <rect x="180" y="134" width="60" height="52" rx="26" fill="#5ec8ff" />
      <g transform={`rotate(${devil ? 4 : -7} 210 136)`}>
        <g className="ci-head b">
          <circle cx="193" cy="100" r="11" fill="#1a0d06" />
          <circle cx="204" cy="91" r="12" fill="#1a0d06" />
          <circle cx="217" cy="91" r="12" fill="#1a0d06" />
          <circle cx="228" cy="100" r="11" fill="#1a0d06" />
          <circle cx="210" cy="113" r="24" fill="#8d5a3c" />
          {devil ? (
            <>
              <path d="M194 86q-7-8-4-17q6 6 11 14z M226 86q7-8 4-17q-6 6-11 14z" fill={RED} />
              <path d="M200 105l8 3M221 105l-8 3" {...stroke} strokeWidth={2.6} />
              <path d="M201 113h8M213 113h8" {...stroke} />
              <circle cx="202.5" cy="115.5" r="2" fill={INK} />
              <circle cx="214.5" cy="115.5" r="2" fill={INK} />
              <path d="M203 119q6 7 14 2" {...stroke} />
            </>
          ) : (
            <>
              <path d="M201 112q4 4 8 0M213 112q4 4 8 0" {...stroke} />
              <ellipse className="ci-mouth" cx="211" cy="124" rx="3.2" ry="4" fill={INK} />
              <path d="M184 112a26 26 0 0 1 52 0" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
              <rect x="179" y="105" width="10" height="18" rx="4" fill={INK} />
              <rect x="231" y="105" width="10" height="18" rx="4" fill={INK} />
            </>
          )}
          <circle cx="198" cy="120" r="3.5" fill="#ff8fb3" opacity="0.6" />
          <circle cx="223" cy="120" r="3.5" fill="#ff8fb3" opacity="0.6" />
        </g>
        {mood === "angel" && <ellipse className="ci-halo b" cx="210" cy="70" rx="15" ry="4.5" stroke="#ffe066" strokeWidth="3.5" fill="none" />}
      </g>

      {/* Blanket */}
      <path d="M14 178q146-30 292 0v52q0 14-14 14H28q-14 0-14-14z" fill="#ffffff" />
      <path
        d="M22 196q138-24 276 0M22 216q138-20 276 0"
        stroke={devil ? "#ffb3c4" : "#ffc2dd"}
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
      />

      {devil ? <DevilProps /> : <Ukulele />}

      {/* Drifting up: notes and hearts, or notes and extra points */}
      {[
        { x: devil ? 150 : 146, y: devil ? 170 : 150, d: 0 },
        { x: devil ? 172 : 162, y: devil ? 166 : 140, d: 1.1 },
        { x: devil ? 160 : 132, y: devil ? 160 : 138, d: 2.2 },
      ].map((n, i) => (
        <g key={i} transform={`translate(${n.x} ${n.y})`}>
          <g className="ci-float" style={{ animationDelay: `${n.d}s` }}>
            <circle cx="0" cy="0" r="4.5" fill={devil ? RED : INK} />
            <path d="M4 0V-17q6 2 9 7" stroke={devil ? RED : INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </g>
        </g>
      ))}
      {[
        { x: 160, y: 100, d: 0.6 },
        { x: 172, y: 112, d: 2 },
      ].map((h, i) => (
        <g key={i} transform={`translate(${h.x} ${h.y})`}>
          <g className="ci-float heart" style={{ animationDelay: `${h.d}s` }}>
            {devil ? (
              <path d="M0-6v12M-6 0h12" stroke="#ffd23f" strokeWidth="3.4" strokeLinecap="round" />
            ) : (
              <path d="M0 6s-7-4.4-7-9.4A3.9 3.9 0 0 1 0-5.6a3.9 3.9 0 0 1 7 2.2C7 1.6 0 6 0 6z" fill="#ff2e7e" />
            )}
          </g>
        </g>
      ))}
    </svg>
  );
}

/** A's ukulele, with a strumming hand. */
function Ukulele() {
  return (
    <>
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
    </>
  );
}

/** A boombox blasting between them, and a "+10" ballot changing hands. */
function DevilProps() {
  return (
    <>
      <g className="ci-boom">
        <path d="M142 190v-7h36v7" stroke={INK} strokeWidth="4" fill="none" strokeLinejoin="round" />
        <rect x="126" y="189" width="68" height="36" rx="9" fill={INK} />
        <rect x="152" y="194" width="16" height="6" rx="2" fill={RED} />
        <g className="ci-speaker">
          <circle cx="142" cy="210" r="10" fill={RED} />
          <circle cx="142" cy="210" r="4" fill={INK} />
        </g>
        <g className="ci-speaker b">
          <circle cx="178" cy="210" r="10" fill={RED} />
          <circle cx="178" cy="210" r="4" fill={INK} />
        </g>
      </g>
      {/* Hands meet over the covers: the ballot slides from one to the other */}
      <path d="M138 150q6 8 14 12" stroke="#ffb84d" strokeWidth="11" strokeLinecap="round" fill="none" />
      <path d="M182 150q-6 8-14 12" stroke="#5ec8ff" strokeWidth="11" strokeLinecap="round" fill="none" />
      <g className="ci-ballot">
        <rect x="148" y="146" width="26" height="17" rx="3" fill="#fff" stroke={INK} strokeWidth="1.5" transform="rotate(-8 161 154)" />
        <text x="161" y="158.5" textAnchor="middle" fontSize="10" fontWeight="800" fill={RED} transform="rotate(-8 161 154)">
          +10
        </text>
      </g>
      <circle cx="153" cy="163" r="6.5" fill="#f4c7a1" />
      <circle cx="168" cy="163" r="6.5" fill="#8d5a3c" />
    </>
  );
}
