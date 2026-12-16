"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { SHARE_ICON, useShare, type ShareData } from "@/lib/share";
import type { Slide } from "@/lib/wrapped";
import AwardIcon from "./AwardIcon";
import CoupleInBed from "./CoupleInBed";
import TasteDuo from "./TasteDuo";
import { FX, Particles } from "./WrappedFx";
import WrappedCrush from "./WrappedCrush";
import WrappedRace from "./WrappedRace";
import { MuteButton, NowPlaying, useWrappedMusic } from "./WrappedMusic";
import { Equalizer, MixBar, WrappedRecord } from "./WrappedSound";

/** A full-screen, click-through story: tap the right side (or →) for next, the left side (or ←) for back. */
export default function WrappedStory({
  slides,
  exitHref,
  exitLabel = "See the full breakdown",
  closeHref,
  share,
}: {
  slides: Slide[];
  /** Where the last slide's main button goes: the full stats. */
  exitHref: string;
  exitLabel?: string;
  /** Where the close button goes; defaults to exitHref. */
  closeHref?: string;
  /** What the last slide's Share button sends; the link is this page. */
  share?: Omit<ShareData, "url">;
}) {
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  const music = useWrappedMusic(slides);
  const { playFor } = music;
  // Music starts inside the tap itself: browsers only allow sound that a tap kicks off.
  const goTo = useCallback(
    (i: number) => {
      const next = Math.min(slides.length - 1, Math.max(0, i));
      setIndex(next);
      playFor(next);
    },
    [slides.length, playFor],
  );
  const go = useCallback((step: number) => goTo(index + step), [goTo, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  return (
    <div className="wrapped-backdrop">
      <div className={`wrapped theme-${slide.theme}`}>
        <div className="wrapped-progress" aria-hidden>
          {slides.map((_, i) => (
            <span
              key={i}
              className={i < index ? "done" : i === index ? "now" : ""}
            />
          ))}
        </div>
        {music.hasMusic && <MuteButton muted={music.muted} onToggle={music.toggleMute} />}
        {music.nowPlaying && !music.muted && <NowPlaying song={music.nowPlaying} />}
        <Link
          href={closeHref ?? exitHref}
          className="wrapped-close"
          aria-label="Close Wrapped"
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>

        {/* Tap zones: left third goes back, the rest goes forward. */}
        <button
          type="button"
          className="wrapped-tap back"
          aria-label="Previous"
          onClick={() => go(-1)}
          disabled={index === 0}
        />
        <button
          type="button"
          className="wrapped-tap next"
          aria-label="Next"
          onClick={() => go(1)}
          disabled={index === slides.length - 1}
        />

        {/* Outside the keyed body, so it keeps playing from one slide to the next. */}
        {slide.eq && <Equalizer />}

        {/* key forces the entrance animations to replay on every slide. */}
        <div className="wrapped-body" key={index} aria-live="polite">
          <SlideView
            slide={slide}
            exitHref={exitHref}
            exitLabel={exitLabel}
            share={share}
          />
        </div>

        {index === 0 && <p className="wrapped-hint">Tap to start</p>}
        {/* A quiet hint that tapping moves on, shown once the slide has finished animating in. */}
        {index > 0 && index < slides.length - 1 && (
          <span
            key={`next-${index}`}
            className="wrapped-next"
            style={{ "--wait": slide.kind === "reveal" && "race" in slide && slide.race ? "3.8s" : "2.2s" } as React.CSSProperties}
            aria-hidden
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        )}
      </div>
    </div>
  );
}

/** Staggered entrance: each piece animates in after the one before. */
const plural = (n: number, word: string) =>
  `${n} ${n === 1 ? word : `${word}s`}`;
const at = (i: number) => ({ "--i": i }) as React.CSSProperties;

function SlideView({
  slide,
  exitHref,
  exitLabel = "See the full breakdown",
  share,
}: {
  slide: Slide;
  exitHref: string;
  exitLabel?: string;
  share?: Omit<ShareData, "url">;
}) {
  switch (slide.kind) {
    case "cover":
      return (
        <>
          <Particles fx="notes" />
          <div className="w-center cover">
            <div className="w-logo w-pop" style={at(0)}>
              <svg viewBox="0 0 20 20" width="44" height="44">
                <rect x="3" y="8" width="3" height="9" rx="1.5" />
                <rect x="8.5" y="3" width="3" height="14" rx="1.5" />
                <rect x="14" y="10" width="3" height="7" rx="1.5" />
              </svg>
            </div>
            <p className="w-eyebrow w-in" style={at(1)}>
              {slide.eyebrow}
            </p>
            <h1 className="w-title w-in" style={at(2)}>
              {slide.title}
            </h1>
          </div>
        </>
      );
    case "section":
      return (
        <div className="w-center">
          <p className="w-eyebrow w-in" style={at(0)}>
            {slide.eyebrow}
          </p>
          {slide.race ? (
            <div className="w-race-wrap w-in" style={at(1)}>
              <WrappedRace lines={slide.race} />
            </div>
          ) : slide.record ? (
            <WrappedRecord genres={slide.record} />
          ) : slide.crush ? (
            <div className="w-crush-wrap w-in" style={at(1)}>
              <WrappedCrush names={slide.crush.names} edges={slide.crush.edges} />
            </div>
          ) : slide.art ? (
            <div className="w-art w-pop" style={at(1)}>
              <CoupleInBed mood={slide.art} />
            </div>
          ) : (
            <div className="w-icon big w-pop" style={at(1)}>
              <AwardIcon name={slide.icon} size={64} />
            </div>
          )}
          <h1 className="w-title w-in" style={at(2)}>
            {slide.title}
          </h1>
          <p className="w-line w-in" style={at(3)}>
            {slide.line}
          </p>
        </div>
      );
    case "reveal": {
      const fx = slide.fx ? FX[slide.fx] : undefined;
      const layout = slide.layout ?? fx?.layout ?? "left";
      const big = layout !== "left";
      return (
        <>
          {slide.fx && <Particles fx={slide.fx} />}
          <div
            className={`w-stack layout-${layout}${slide.fx ? ` fx-${slide.fx}` : ""}`}
          >
            {slide.duo ? (
              <div className="w-art w-pop" style={at(0)}>
                <TasteDuo kind={slide.duo.kind} names={slide.duo.names} />
              </div>
            ) : slide.art ? (
              <div
                className={`w-art ${big ? "" : "small"} w-pop`}
                style={at(0)}
              >
                <CoupleInBed mood={slide.art} />
              </div>
            ) : (
              slide.icon && (
                <div
                  className={`fx-hero-wrap${big ? " big" : ""} w-pop`}
                  style={at(0)}
                >
                  {fx?.rays && <span className="fx-rays" />}
                  <div
                    className={`w-icon fx-hero ${fx?.hero ?? ""}${big ? " big" : ""}`}
                  >
                    <AwardIcon name={slide.icon} size={big ? 64 : 40} />
                  </div>
                </div>
              )
            )}
            <p className="w-eyebrow w-in" style={at(1)}>
              {slide.eyebrow}
            </p>
            {/* The name lands a beat later, for the drumroll. */}
            <h1 className="w-headline w-reveal" style={at(3)}>
              {slide.headline}
            </h1>
            <p className="w-line w-in" style={at(5)}>
              {slide.detail}
            </p>
          </div>
        </>
      );
    }
    case "number":
      return (
        <div className="w-stack">
          <p className="w-eyebrow w-in" style={at(0)}>
            {slide.eyebrow}
          </p>
          <p className="w-number w-reveal" style={at(1)}>
            {slide.value}
          </p>
          <p className="w-unit w-in" style={at(2)}>
            {slide.unit}
          </p>
          {slide.mix && (
            <div className="w-in" style={at(3)}>
              <MixBar mix={slide.mix} />
            </div>
          )}
          {slide.detail && (
            <p className="w-line w-in" style={at(4)}>
              {slide.detail}
            </p>
          )}
        </div>
      );
    case "versus": {
      const max = Math.max(...slide.sides.map((s) => s.value), 0.0001);
      return (
        <div className="w-stack">
          <p className="w-eyebrow w-in" style={at(0)}>
            {slide.eyebrow}
          </p>
          <div className="w-versus">
            {slide.sides.map((s, i) => (
              <div key={s.label} className="w-side w-in" style={at(1 + i)}>
                <p className="w-side-value">{s.display}</p>
                <div className="w-bar">
                  <span
                    className="w-grow"
                    style={{ ...at(2 + i), width: `${(s.value / max) * 100}%` }}
                  />
                </div>
                <p className="w-side-label">{s.label}</p>
              </div>
            ))}
          </div>
          <h1 className="w-subtitle w-in" style={at(4)}>
            {slide.title}
          </h1>
          <p className="w-line w-in" style={at(5)}>
            {slide.detail}
          </p>
        </div>
      );
    }
    case "list":
      return (
        <>
          {slide.fx && <Particles fx={slide.fx} />}
          <div className="w-stack top">
            <p className="w-eyebrow w-in" style={at(0)}>
              {slide.eyebrow}
            </p>
            <h1 className="w-subtitle w-in" style={at(1)}>
              {slide.title}
            </h1>
            {/* Long lists tighten up so the last rows never fall off the screen. */}
            <ol
              className={`w-list${slide.rows.length > 16 ? " two-col" : slide.rows.length > 9 ? " dense" : ""}`}
              style={
                slide.rows.length > 16
                  ? {
                      gridTemplateRows: `repeat(${Math.ceil(slide.rows.length / 2)}, auto)`,
                    }
                  : undefined
              }
            >
              {slide.rows.map((r, i) => (
                <li
                  key={r.name}
                  className="w-in"
                  style={at(2 + i * (slide.rows.length > 12 ? 0.25 : 0.5))}
                >
                  <span className="w-list-name">
                    {r.name}
                    {r.note && <small>{r.note}</small>}
                  </span>
                  <span className="w-list-value">{r.value}</span>
                </li>
              ))}
            </ol>
          </div>
        </>
      );
    case "pairs":
      return (
        <div className="w-stack top">
          <p className="w-eyebrow w-in" style={at(0)}>
            {slide.eyebrow}
          </p>
          <h1 className="w-subtitle w-in" style={at(1)}>
            {slide.title}
          </h1>
          <p className="w-table-label w-in" style={at(2)}>
            {slide.labels?.[0] ?? "Thick as thieves"}
          </p>
          <ol className="w-list w-pairs">
            {slide.top.map((r, i) => (
              <li key={r.name} className="w-in" style={at(2.5 + i * 0.5)}>
                <span className="w-rank">{i + 1}</span>
                <span className="w-list-name">{r.name}</span>
                <span className="w-list-value">{r.value}</span>
              </li>
            ))}
          </ol>
          <p className="w-table-label w-in" style={at(5)}>
            {slide.labels?.[1] ?? "Barely on speaking terms"}
          </p>
          <ol className="w-list w-pairs cold">
            {slide.bottom.map((r, i) => (
              <li key={r.name} className="w-in" style={at(5.5 + i * 0.5)}>
                <span className="w-rank">{i + 1}</span>
                <span className="w-list-name">{r.name}</span>
                <span className="w-list-value">{r.value}</span>
              </li>
            ))}
          </ol>
        </div>
      );
    case "outro":
      return (
        <>
          <Particles fx="confetti" />
          <div className="w-spotlights" aria-hidden>
            <span />
            <span />
          </div>
          <div className="w-center outro">
            <p className="w-eyebrow w-in" style={at(0)}>
              That&apos;s a wrap on {slide.season}
            </p>
            <h1 className="w-title w-in" style={at(1)}>
              See you next season.
            </h1>
            <p className="w-stats w-in" style={at(2)}>
              {slide.stats.join(" · ")}
            </p>
            <div className="w-podium">
              {[1, 0, 2].map((place) =>
                slide.podium[place] ? (
                  <div
                    key={place}
                    className={`w-step p${place + 1} w-rise`}
                    style={at(3 + place)}
                  >
                    {place === 0 && (
                      <svg
                        className="w-step-crown"
                        viewBox="0 0 24 24"
                        aria-hidden
                      >
                        <path
                          d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"
                          fill="#ffd84d"
                          stroke="#b8860b"
                          strokeWidth="1.2"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                    <span className="w-step-name">
                      {slide.podium[place].name}
                    </span>
                    <span className="w-step-points">
                      {plural(slide.podium[place].points, "pt")}
                    </span>
                    <span className="w-step-block">{place + 1}</span>
                  </div>
                ) : null,
              )}
            </div>
            <div className="w-cta w-in" style={at(7)}>
              <Link href={exitHref} className="w-button big with-icon">
                <span>{exitLabel}</span>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
              {share && <ShareButton data={share} />}
            </div>
          </div>
        </>
      );
  }
}

function ShareButton({ data }: { data: Omit<ShareData, "url"> }) {
  const { share, label } = useShare();
  return (
    <button type="button" className="w-button big ghost with-icon" onClick={() => share({ ...data, url: window.location.href })}>
      {SHARE_ICON}
      <span aria-live="polite">{label}</span>
    </button>
  );
}

/** A few slides playing on their own in a small frame, for the landing page. Silent, no controls. */
export function WrappedPreview({ slides, seconds = 4 }: { slides: Slide[]; seconds?: number }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % slides.length), seconds * 1000);
    return () => clearInterval(t);
  }, [slides.length, seconds]);
  const slide = slides[index];
  if (!slide) return null;
  return (
    <div className={`wrapped preview theme-${slide.theme}`} aria-hidden>
      <div className="wrapped-progress">
        {slides.map((_, i) => (
          <span key={i} className={i < index ? "done" : i === index ? "now" : ""} />
        ))}
      </div>
      {slide.eq && <Equalizer />}
      <div className="wrapped-body" key={index}>
        <SlideView slide={slide} exitHref="/demo" />
      </div>
    </div>
  );
}
