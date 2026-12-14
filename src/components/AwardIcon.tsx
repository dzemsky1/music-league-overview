/** Hand-drawn award icons: 24px grid, 1.8px rounded strokes, colored by currentColor. */

export type AwardIconName =
  | "controversial"
  | "crickets"
  | "lukewarm"
  | "downvote"
  | "early"
  | "late"
  | "couple"
  | "fan"
  | "cold"
  | "conforming"
  | "opposites"
  | "hipster"
  | "basic"
  | "vinyl"
  | "genre"
  | "medal"
  | "target"
  | "shuffle"
  | "sparkles"
  | "locked"
  | "crown"
  | "trophy";

const PATHS: Record<AwardIconName, React.ReactNode> = {
  // Lightning bolt
  controversial: <path d="M13.5 3L5 13.5h6.5L10.5 21 19 10.5h-6.5L13.5 3z" />,
  // Crescent moon and stars: the sound of crickets
  crickets: (
    <>
      <path d="M15.5 4.5a7.5 7.5 0 1 0 4 12.6A6 6 0 0 1 15.5 4.5z" />
      <path d="M18.5 3.5v2.4M17.3 4.7h2.4M21 8.5v1.6M20.2 9.3h1.6" />
    </>
  ),
  // Thermometer, half full
  lukewarm: (
    <>
      <path d="M10 13.6V5a2 2 0 0 1 4 0v8.6a4 4 0 1 1-4 0z" />
      <path d="M12 11v5.5M17 6h2M17 9h2M17 12h2" />
      <circle cx="12" cy="17" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  // Thumbs down
  downvote: (
    <>
      <rect x="3" y="4" width="4" height="10" rx="1" />
      <path d="M7 14l3.4 6a1.7 1.7 0 0 0 3.1-.9V15h4.4a2 2 0 0 0 2-2.3l-1.1-7A2 2 0 0 0 16.8 4H7" />
    </>
  ),
  // Sunrise
  early: (
    <path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 5v3M5.6 9.6l1.8 1.8M18.4 9.6l-1.8 1.8M2.5 14h1.8M19.7 14h1.8M9 21h6" />
  ),
  // Hourglass
  late: (
    <path d="M6.5 3h11M6.5 21h11M7.5 3v2.5a4.5 4.5 0 0 0 2 3.7L12 11l2.5-1.8a4.5 4.5 0 0 0 2-3.7V3M7.5 21v-2.5a4.5 4.5 0 0 1 2-3.7L12 13l2.5 1.8a4.5 4.5 0 0 1 2 3.7V21M10 18.5h4" />
  ),
  // Heart struck by an arrow
  couple: (
    <>
      <path d="M12 19.5s-6.5-4.1-6.5-9.2A3.7 3.7 0 0 1 12 8a3.7 3.7 0 0 1 6.5 2.3c0 5.1-6.5 9.2-6.5 9.2z" />
      <path d="M3 21l4-4M17 7l4-4M21 3h-3.2M21 3v3.2" />
    </>
  ),
  // Megaphone
  fan: (
    <>
      <path d="M4 10.5v3a1.5 1.5 0 0 0 1.5 1.5H7l7.5 4V5L7 9H5.5A1.5 1.5 0 0 0 4 10.5z" />
      <path d="M7.5 15l1.3 4.5M18 9.5a3.5 3.5 0 0 1 0 5M20.5 7a7 7 0 0 1 0 10" />
    </>
  ),
  // Snowflake
  cold: (
    <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.6 4.6L12 7l2.4-2.4M9.6 19.4L12 17l2.4 2.4M4.5 11l3.3.9-.9-3.3M19.5 13l-3.3-.9.9 3.3M4.5 13l3.3-.9-.9 3.3M19.5 11l-3.3.9.9-3.3" />
  ),
  // Two matching figures
  conforming: (
    <>
      <circle cx="8" cy="8" r="2.6" />
      <circle cx="16" cy="8" r="2.6" />
      <path d="M3.5 19.5a4.5 4.5 0 0 1 9 0M11.5 19.5a4.5 4.5 0 0 1 9 0" />
    </>
  ),
  // Horseshoe magnet
  opposites: (
    <path d="M5 4h4.5v7.5a2.5 2.5 0 0 0 5 0V4H19v7.5a7 7 0 0 1-14 0V4zM5 8h4.5M14.5 8H19" />
  ),
  // Sunglasses
  hipster: (
    <>
      <path d="M2.5 9.5h8v2.7a3.3 3.3 0 0 1-3.3 3.3h-1.4a3.3 3.3 0 0 1-3.3-3.3V9.5zM13.5 9.5h8v2.7a3.3 3.3 0 0 1-3.3 3.3h-1.4a3.3 3.3 0 0 1-3.3-3.3V9.5z" />
      <path d="M10.5 10.5c.5-.4 1-.6 1.5-.6s1 .2 1.5.6" />
    </>
  ),
  // Coffee cup with steam
  basic: (
    <>
      <path d="M5 9.5h11v5.5a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5 15V9.5zM16 11h1.3a2.5 2.5 0 0 1 0 5H16" />
      <path d="M8.5 3.5c-.9 1 .9 2 0 3.2M12.5 3.5c-.9 1 .9 2 0 3.2" />
    </>
  ),
  // Vinyl record
  vinyl: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M12 5.5a6.5 6.5 0 0 1 6.5 6.5" />
    </>
  ),
  // Music note on a tag
  genre: (
    <>
      <path d="M9 18V6.5l10-2V16" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="16" r="2.5" />
    </>
  ),
  // Medal with a 1
  medal: (
    <>
      <circle cx="12" cy="15" r="5.5" />
      <path d="M8.6 10.6L6 3h4l2 5M15.4 10.6L18 3h-4l-2 5M11 13.8l1.3-.9v4.6" />
    </>
  ),
  // Bullseye
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.8" />
      <circle cx="12" cy="12" r="1.2" />
    </>
  ),
  // Crossing arrows
  shuffle: (
    <path d="M3 7h3.5c2 0 3.2 1 4.2 2.6l2.6 4.8c1 1.6 2.2 2.6 4.2 2.6H21M3 17h3.5c1.6 0 2.7-.6 3.6-1.7M13.9 8.7c.9-1.1 2-1.7 3.6-1.7H21M18.5 4.5L21 7l-2.5 2.5M18.5 14.5L21 17l-2.5 2.5" />
  ),
  // Two sparkles
  sparkles: (
    <>
      <path d="M10.5 3.5l1.7 4.8 4.8 1.7-4.8 1.7-1.7 4.8-1.7-4.8L4 10l4.8-1.7z" />
      <path d="M18 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
    </>
  ),
  // Padlock
  locked: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  // Crown
  crown: (
    <>
      <path d="M4 8l4 4 4-7 4 7 4-4-1.5 10h-13z" />
      <path d="M5.5 21h13" />
    </>
  ),
  // Trophy
  trophy: (
    <path d="M8 4h8v5.5a4 4 0 0 1-8 0V4zM8 6H5.5a2.5 2.5 0 0 0 2.5 3.5M16 6h2.5a2.5 2.5 0 0 1-2.5 3.5M12 13.5V17M8.5 20h7M9.5 17h5" />
  ),
};

export default function AwardIcon({ name, size = 26 }: { name: AwardIconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {PATHS[name]}
    </svg>
  );
}

export type AwardTone = "grape" | "pink" | "red" | "orange" | "gold" | "green" | "teal" | "blue";

/** Every award's icon and color, so an award looks the same wherever it appears. */
export const AWARDS: Record<string, { icon: AwardIconName; tone: AwardTone }> = {
  "Most controversial song": { icon: "controversial", tone: "gold" },
  Crickets: { icon: "crickets", tone: "green" },
  Lukewarm: { icon: "lukewarm", tone: "orange" },
  "Downvote magnet": { icon: "downvote", tone: "red" },
  "Early bird": { icon: "early", tone: "pink" },
  Procrastinator: { icon: "late", tone: "blue" },
  Kingmaker: { icon: "crown", tone: "gold" },
  "Biggest cheaters": { icon: "couple", tone: "red" },
  "Biggest fan": { icon: "fan", tone: "pink" },
  "Coldest shoulder": { icon: "cold", tone: "blue" },
  "Top genre": { icon: "genre", tone: "grape" },
  "Highest-scoring genre": { icon: "medal", tone: "gold" },
  "Genre loyalist": { icon: "target", tone: "grape" },
  "Genre hopper": { icon: "shuffle", tone: "teal" },
  "Old soul": { icon: "vinyl", tone: "orange" },
  "Fresh ears": { icon: "sparkles", tone: "green" },
  "Biggest hipster": { icon: "hipster", tone: "teal" },
  "Basic Bitch": { icon: "basic", tone: "gold" },
  "Song of the season": { icon: "trophy", tone: "gold" },
  "Mutual admiration society": { icon: "couple", tone: "pink" },
  "Most honest couple": { icon: "sparkles", tone: "blue" },
  "Taste twins": { icon: "conforming", tone: "grape" },
  "Polar opposites": { icon: "opposites", tone: "teal" },
};
