"use client";

import Link from "next/link";
import { useMemo } from "react";
import { DEMO_SEASON } from "@/lib/demo";
import { buildWrapped } from "@/lib/wrapped";
import AwardIcon, { type AwardIconName, type AwardTone } from "./AwardIcon";
import { WrappedPreview } from "./WrappedStory";

/** Demo slides that loop in the hero: the juiciest reveals. */
const TEASERS = ["Your champion", "The biggest cheaters", "Taste twins", "Song of the season", "Coldest shoulder"];

const FEATURES: { icon: AwardIconName; tone: AwardTone; title: string; body: string }[] = [
  { icon: "crown", tone: "gold", title: "The race", body: "Every round, every lead change, and who quietly carried the champion." },
  { icon: "couple", tone: "red", title: "Cheating couples", body: "Tag who's together and see who votes for their partner a little too much." },
  { icon: "conforming", tone: "grape", title: "Taste twins", body: "Find out who votes exactly like you, and who never will." },
  { icon: "hipster", tone: "teal", title: "Hipster or basic", body: "Genres, eras and deep cuts, from every song anyone submitted." },
];

const PLAY = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
  </svg>
);

export default function Landing() {
  const teasers = useMemo(() => {
    const slides = buildWrapped(DEMO_SEASON, DEMO_SEASON.tags);
    return TEASERS.map((e) => slides.find((s) => "eyebrow" in s && s.eyebrow === e)).filter((s) => s !== undefined);
  }, []);

  return (
    <main className="landing">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">For Music League players</p>
          <h1>Your league has secrets.</h1>
          <p className="lede">
            Drop in your Music League export and find out who really won, who votes for their partner, who shares your
            taste, and who&apos;s basic. Then watch the whole season as a Wrapped.
          </p>
          <div className="hero-actions">
            <Link href="/demo" className="wrapped-cta">
              {PLAY}
              Watch a demo Wrapped
            </Link>
            <Link href="/upload" className="button ghost">
              Analyze your league →
            </Link>
          </div>
        </div>
        <Link href="/demo" className="hero-phone" aria-label="Watch a demo Wrapped">
          <WrappedPreview slides={teasers} />
        </Link>
      </section>

      <section className="features">
        {FEATURES.map((f) => (
          <div key={f.title} className="feature">
            <span className={`award-badge tone-${f.tone}`} aria-hidden>
              <AwardIcon name={f.icon} />
            </span>
            <p className="name">{f.title}</p>
            <p className="sub">{f.body}</p>
          </div>
        ))}
      </section>

      <section className="steps">
        <h2>How it works</h2>
        <ol>
          <li>
            <strong>Export your league</strong>
            <span className="sub">Download your league&apos;s data from Music League.</span>
          </li>
          <li>
            <strong>Drop it in</strong>
            <span className="sub">Upload the zip. Tag any couples to unlock the juicy stuff.</span>
          </li>
          <li>
            <strong>Share it</strong>
            <span className="sub">Send the league the link. Anyone can view it, no account needed.</span>
          </li>
        </ol>
      </section>

      <section className="closer">
        <h2 className="closer-title">Ready to find out?</h2>
        <Link href="/upload" className="button">
          Analyze your league
        </Link>
      </section>
    </main>
  );
}
