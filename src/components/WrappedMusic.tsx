"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Slide, SlideSong } from "@/lib/wrapped";

const VOLUME = 0.7;

function muteAll(list: HTMLAudioElement[], muted: boolean) {
  for (const a of list) a.muted = muted;
}
const FADE_MS = 800;

/**
 * Plays each slide's league song, crossfading between them with two audio elements.
 * Browsers only allow sound after a tap, so nothing plays until `playFor` is first
 * called from a tap or key press.
 */
export function useWrappedMusic(slides: Slide[]) {
  const [previews, setPreviews] = useState<Record<string, string | null>>({});
  const [nowPlaying, setNowPlaying] = useState<SlideSong | null>(null);
  const [muted, setMuted] = useState(false);
  const players = useRef<HTMLAudioElement[]>([]);
  const active = useRef(0);
  const playingUrl = useRef<string | null>(null);
  const started = useRef(false);
  const wanted = useRef(0);
  const fades = useRef(new Map<HTMLAudioElement, number>());

  // Fetch fresh preview links: the first few slides first, so music is ready right away.
  useEffect(() => {
    const ids = [...new Set(slides.flatMap((s) => (s.song ? [s.song.deezerId] : [])))];
    if (!ids.length) return;
    let cancelled = false;
    const load = (batch: string[]) =>
      batch.length
        ? fetch(`/api/preview?ids=${batch.join(",")}`)
            .then((r) => r.json())
            .then((j: { results?: Record<string, string | null> }) => {
              if (!cancelled) setPreviews((p) => ({ ...p, ...j.results }));
            })
            .catch(() => {})
        : Promise.resolve();
    load(ids.slice(0, 4)).then(() => load(ids.slice(4)));
    return () => {
      cancelled = true;
    };
  }, [slides]);

  useEffect(() => {
    players.current = [new Audio(), new Audio()];
    for (const a of players.current) {
      a.loop = true;
      a.preload = "auto";
    }
    const list = players.current;
    return () => list.forEach((a) => a.pause());
  }, []);

  const fade = useCallback((a: HTMLAudioElement, to: number, done?: () => void) => {
    const timers = fades.current;
    cancelAnimationFrame(timers.get(a) ?? 0);
    const from = a.volume;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / FADE_MS);
      a.volume = Math.min(1, Math.max(0, from + (to - from) * k));
      if (k < 1) timers.set(a, requestAnimationFrame(step));
      else done?.();
    };
    timers.set(a, requestAnimationFrame(step));
  }, []);

  /** Switch to slide i's song. Call it from the tap or key press that changes the slide. */
  const playFor = useCallback(
    (i: number) => {
      started.current = true;
      wanted.current = i;
      const song = slides[i]?.song;
      const url = song ? previews[song.deezerId] : null;
      // No clip for this slide (yet): let the current song keep playing.
      if (!song || !url || url === playingUrl.current) return;
      const [cur, next] = [players.current[active.current], players.current[1 - active.current]];
      if (!cur || !next) return;
      active.current = 1 - active.current;
      playingUrl.current = url;
      next.src = url;
      next.volume = 0;
      next.play().then(() => fade(next, VOLUME)).catch(() => {});
      fade(cur, 0, () => cur.pause());
      setNowPlaying(song);
    },
    [slides, previews, fade],
  );

  // Clips that arrive after the first tap start as soon as they're ready.
  useEffect(() => {
    if (started.current) playFor(wanted.current);
  }, [previews, playFor]);

  const toggleMute = useCallback(() => {
    const next = !muted;
    muteAll(players.current, next);
    setMuted(next);
  }, [muted]);

  const hasMusic = slides.some((s) => s.song);
  return { playFor, nowPlaying, muted, toggleMute, hasMusic };
}

export function MuteButton({ muted, onToggle }: { muted: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="wrapped-mute" onClick={onToggle} aria-label={muted ? "Unmute music" : "Mute music"} aria-pressed={muted}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
        {muted ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M15.5 9a4 4 0 0 1 0 6M18.2 6.5a7.5 7.5 0 0 1 0 11" />}
      </svg>
    </button>
  );
}

export function NowPlaying({ song }: { song: SlideSong }) {
  return (
    <p className="wrapped-now" key={song.deezerId}>
      <span className="wrapped-now-bars" aria-hidden>
        <span />
        <span />
        <span />
      </span>
      <span className="wrapped-now-text">
        <b>{song.title}</b> · {song.artists.split(/,\s*/)[0]} <span className="wrapped-now-from">from {song.submitter}</span>
      </span>
    </p>
  );
}
