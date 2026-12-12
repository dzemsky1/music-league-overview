/**
 * Looks up song popularity on Last.fm (listeners and plays).
 * Runs on the server so LASTFM_API_KEY never reaches the browser.
 * Spotify stopped returning popularity to hobby apps in Feb 2026, hence Last.fm.
 */

export type SongPopularity = {
  listeners: number;
  playcount: number;
  url: string;
};

type SongQuery = { uri: string; artist: string; title: string };

const API = "https://ws.audioscrobbler.com/2.0/";
const MAX_SONGS = 300;
const CONCURRENCY = 4;

/** Drops version suffixes Last.fm tends not to know: " - Remastered 2011", "(feat. X)", "- From 'Movie'". */
function cleanTitle(title: string) {
  return title
    .replace(/\s+-\s+.*$/, "")
    .replace(/\s*[([](feat\.?|ft\.?|with|from|remaster|live|radio edit|single version|mono|stereo)[^)\]]*[)\]]/gi, "")
    .trim();
}

async function lookup(key: string, artist: string, title: string): Promise<SongPopularity | null> {
  const params = new URLSearchParams({
    method: "track.getInfo",
    api_key: key,
    artist,
    track: title,
    autocorrect: "1",
    format: "json",
  });
  const res = await fetch(`${API}?${params}`, { headers: { "User-Agent": "league-wrapped/0.1" } });
  if (!res.ok) return null;
  const json = await res.json();
  const t = json?.track;
  if (!t) return null;
  return { listeners: Number(t.listeners) || 0, playcount: Number(t.playcount) || 0, url: t.url ?? "" };
}

async function popularityOf(key: string, song: SongQuery) {
  const artist = song.artist.split(/,\s*/)[0];
  const first = await lookup(key, artist, song.title);
  if (first && first.listeners > 0) return first;
  const cleaned = cleanTitle(song.title);
  if (cleaned && cleaned !== song.title) return (await lookup(key, artist, cleaned)) ?? first;
  return first;
}

export async function POST(request: Request) {
  const key = process.env.LASTFM_API_KEY;
  if (!key) {
    return Response.json(
      { error: "Missing LASTFM_API_KEY. Add it to .env.local and restart the dev server." },
      { status: 500 },
    );
  }

  const body = await request.json().catch(() => null);
  const songs: SongQuery[] = Array.isArray(body?.songs) ? body.songs.slice(0, MAX_SONGS) : [];
  const valid = songs.filter(
    (s) => typeof s?.uri === "string" && typeof s?.artist === "string" && typeof s?.title === "string",
  );

  const results: Record<string, SongPopularity | null> = {};
  let next = 0;
  async function worker() {
    while (next < valid.length) {
      const song = valid[next++];
      try {
        results[song.uri] = await popularityOf(key!, song);
      } catch {
        results[song.uri] = null;
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  return Response.json({ results });
}
