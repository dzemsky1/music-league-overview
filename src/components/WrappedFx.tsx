import type { ReactNode } from "react";

/**
 * Little animated scenes for Wrapped slides, so each award feels like its own moment:
 * a hero (the award icon, moving in its own way) and a layer of particles behind the text.
 */
export type Fx =
  | "confetti" // champion
  | "crown" // kingmaker
  | "frost" // not so fond
  | "hearts" // biggest fan
  | "pingpong" // mutual admiration
  | "wind" // coldest shoulder
  | "sparkle" // most honest couple
  | "embers" // biggest cheaters
  | "rings" // genre loyalist
  | "lightning" // controversial
  | "downpour" // downvote magnet
  | "chirp" // crickets
  | "plusone" // lukewarm
  | "sunrise" // early bird
  | "zzz" // procrastinator
  | "vinyl" // hipster
  | "radio" // basic
  | "notes"; // cover

export type Layout = "left" | "center" | "low";

type Motion = "fall" | "rise" | "drift" | "flash" | "twinkle";
type Spec = {
  layout: Layout;
  /** How the hero icon moves once it has landed. */
  hero: string;
  /** Rotating light rays behind the hero. */
  rays?: boolean;
  particles?: { motion: Motion; count: number; seconds: number; content: (i: number) => ReactNode; colors?: string[] };
};

const STAR = <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="currentColor" />;
const HEART = <path d="M12 21s-7.5-4.6-9.5-9.3C1.1 8.4 3.2 5 6.6 5c2.1 0 3.6 1.2 5.4 3.2C13.8 6.2 15.3 5 17.4 5c3.4 0 5.5 3.4 4.1 6.7C19.5 16.4 12 21 12 21z" fill="currentColor" />;
const FLAKE = (
  <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
    <path d="M9.5 3.8L12 6l2.5-2.2M9.5 20.2L12 18l2.5 2.2" />
  </g>
);
const ARROW_DOWN = <path d="M12 3v15m-6-6l6 6 6-6" stroke="currentColor" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />;
const BOLT = <path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor" />;
const svg = (body: ReactNode) => (
  <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden>
    {body}
  </svg>
);
const text = (t: string) => <span className="fx-text">{t}</span>;

const CONFETTI = ["#ffd84d", "#ff4fd8", "#3ee0ff", "#7cff6b", "#ff6b3d", "#ffffff"];

export const FX: Record<Fx, Spec> = {
  confetti: {
    layout: "center",
    hero: "m-bounce",
    rays: true,
    particles: { motion: "fall", count: 42, seconds: 3.4, content: (i) => <span className={`fx-piece c${i % 3}`} />, colors: CONFETTI },
  },
  crown: { layout: "center", hero: "m-drop", rays: true, particles: { motion: "twinkle", count: 16, seconds: 1.8, content: () => svg(STAR) } },
  frost: { layout: "left", hero: "m-shiver", particles: { motion: "fall", count: 22, seconds: 7, content: () => svg(FLAKE) } },
  hearts: { layout: "center", hero: "m-beat", particles: { motion: "rise", count: 18, seconds: 5, content: () => svg(HEART) } },
  pingpong: { layout: "left", hero: "m-beat", particles: { motion: "drift", count: 14, seconds: 6, content: () => svg(HEART) } },
  wind: { layout: "left", hero: "m-gust", particles: { motion: "drift", count: 12, seconds: 2.6, content: () => <span className="fx-gust" /> } },
  sparkle: { layout: "left", hero: "", particles: { motion: "twinkle", count: 14, seconds: 2.2, content: () => svg(STAR) } },
  embers: {
    layout: "center",
    hero: "",
    particles: { motion: "rise", count: 26, seconds: 4.5, content: () => <span className="fx-ember" />, colors: ["#ff3b2f", "#ff8a3d", "#ffd166"] },
  },
  rings: { layout: "center", hero: "m-pulse" },
  lightning: { layout: "left", hero: "m-flicker", particles: { motion: "flash", count: 6, seconds: 2.8, content: () => svg(BOLT), colors: ["#fff35c"] } },
  downpour: { layout: "low", hero: "m-sink", particles: { motion: "fall", count: 24, seconds: 1.6, content: () => svg(ARROW_DOWN) } },
  chirp: { layout: "center", hero: "m-hop", particles: { motion: "flash", count: 7, seconds: 3.6, content: () => text("chirp") } },
  plusone: { layout: "left", hero: "m-wobble", particles: { motion: "rise", count: 14, seconds: 5.5, content: () => text("+1") } },
  sunrise: { layout: "low", hero: "m-sunrise", rays: true },
  zzz: { layout: "left", hero: "m-swing", particles: { motion: "rise", count: 10, seconds: 4.5, content: (i) => text(i % 3 ? "z" : "Z") } },
  vinyl: { layout: "center", hero: "m-spin", particles: { motion: "rise", count: 12, seconds: 5, content: (i) => text(i % 2 ? "♪" : "♫") } },
  notes: {
    layout: "center",
    hero: "",
    particles: { motion: "rise", count: 26, seconds: 7, content: (i) => text(["♪", "♫", "♬", "♩"][i % 4]) },
  },
  radio: { layout: "left", hero: "m-pulse", particles: { motion: "rise", count: 12, seconds: 5, content: (i) => text(i % 2 ? "♪" : "♫") } },
};

/** Deterministic 0–1 noise, so a slide looks the same every time it's shown. */
const noise = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function Particles({ fx }: { fx: Fx }) {
  const p = FX[fx].particles;
  if (!p) return null;
  return (
    <div className={`fx-layer fx-${fx}`} aria-hidden>
      {Array.from({ length: p.count }, (_, i) => {
        const r = (k: number) => noise(i * 7 + k);
        const style = {
          "--x": `${(r(1) * 100).toFixed(1)}%`,
          "--y": `${(8 + r(2) * 80).toFixed(1)}%`,
          "--t": `${(p.seconds * (0.7 + r(3) * 0.6)).toFixed(2)}s`,
          "--d": `${(-r(4) * p.seconds).toFixed(2)}s`,
          "--s": (0.6 + r(5) * 0.8).toFixed(2),
          "--spin": `${Math.round((r(6) - 0.5) * 720)}deg`,
          "--sway": `${Math.round((r(8) - 0.5) * 60)}px`,
          color: p.colors ? p.colors[i % p.colors.length] : undefined,
        } as React.CSSProperties;
        const rev = p.motion === "drift" && i % 2 ? " rev" : "";
        return (
          <span key={i} className={`fx-p ${p.motion}${rev}`} style={style}>
            <span className="fx-p-inner">{p.content(i)}</span>
          </span>
        );
      })}
    </div>
  );
}
