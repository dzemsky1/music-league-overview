"use client";

import { useState } from "react";
import type { SongInfo } from "@/app/api/songs/route";
import { setSeasonSongInfo, type Season } from "./store";

/** Up to this many rounds of asking again for songs Deezer was too busy for. */
const PASSES = 6;

async function fetchSongs(season: Season) {
  let todo = [
    ...new Map(
      season.data.submissions.map((s) => [s.uri, { uri: s.uri, artist: s.artists, title: s.title, album: s.album }]),
    ).values(),
  ];
  const results: Record<string, SongInfo | null> = {};
  for (let pass = 0; pass < PASSES && todo.length; pass++) {
    if (pass) await new Promise((r) => setTimeout(r, 3000));
    const res = await fetch("/api/songs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ songs: todo }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error ?? "Couldn't reach Deezer.");
    Object.assign(results, json.results);
    todo = todo.filter((s) => !(s.uri in results));
  }
  if (!Object.keys(results).length) throw new Error("Deezer is busy right now. Try again in a minute.");
  await setSeasonSongInfo(season, results);
  if (todo.length)
    throw new Error(`Deezer was too busy for ${todo.length} song${todo.length === 1 ? "" : "s"}. Refresh to try them again.`);
}

/** Runs the Deezer lookup for a season and saves the results; the owner only. */
export function useSongLookup(season: Season) {
  const [state, setState] = useState<{ loading: boolean; error: string | null }>({ loading: false, error: null });
  async function run() {
    setState({ loading: true, error: null });
    try {
      await fetchSongs(season);
      setState({ loading: false, error: null });
    } catch (e) {
      setState({ loading: false, error: e instanceof Error ? e.message : "Something went wrong." });
    }
  }
  return { ...state, run };
}
