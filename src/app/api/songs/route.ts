/**
 * Looks up each song on Deezer's public catalog: genre (from its album), release year and popularity rank.
 * No key needed. Runs on the server so the browser doesn't hit Deezer's per-visitor limits.
 */

export type SongInfo = {
  /** Deezer's album genre, e.g. "Pop", "Rap/Hip Hop"; null when Deezer has none. */
  genre: string | null;
  year: number | null;
  /** Deezer popularity rank, 0 to 1,000,000. */
  rank: number;
  link: string;
};

type SongQuery = { uri: string; artist: string; title: string; album?: string };

const API = "https://api.deezer.com";
const MAX_SONGS = 400;
const CONCURRENCY = 3;
/** Deezer allows about 50 requests per 5 seconds. */
const GAP_MS = 130;

/** The few fields of Deezer's responses we use. */
type DeezerTrack = { rank?: number; link?: string; album?: { id?: number; title?: string }; artist?: { name?: string } };
type DeezerJson = {
  error?: { code?: number };
  data?: DeezerTrack[];
  genres?: { data?: { name: string }[] };
  release_date?: string;
};

/** Stop starting new lookups after this, so one request stays inside the function time limit. */
const BUDGET_MS = 45_000;
export const maxDuration = 60;

/** Deezer stayed busy (rate limit, outage or network) after every retry: try this song again later. */
class Busy extends Error {}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let lastCall = 0;
async function deezer(path: string, params?: Record<string, string>, attempt = 0): Promise<DeezerJson | null> {
  const wait = lastCall + GAP_MS - Date.now();
  lastCall = Math.max(Date.now(), lastCall + GAP_MS);
  if (wait > 0) await sleep(wait);
  const url = `${API}${path}${params ? `?${new URLSearchParams(params)}` : ""}`;
  const res = await fetch(url, { headers: { "User-Agent": "league-wrapped/0.1" } }).catch(() => null);
  const json: DeezerJson | null = res?.ok ? await res.json().catch(() => null) : null;
  // Code 4 = over the rate limit. Back off (1s, 2s, 4s, 8s, with jitter) and try again.
  const busy = !res || res.status === 429 || res.status >= 500 || json?.error?.code === 4;
  if (busy) {
    if (attempt >= 4) throw new Busy();
    await sleep(1000 * 2 ** attempt + Math.random() * 500);
    return deezer(path, params, attempt + 1);
  }
  return json?.error ? null : json;
}

/** Drops version suffixes catalogs tend not to match: " - Remastered 2011", "(feat. X)", "- From 'Movie'". */
function cleanTitle(title: string) {
  return title
    .replace(/\s+-\s+.*$/, "")
    .replace(/\s*[([](feat\.?|ft\.?|with|from|remaster|live|radio edit|single version|mono|stereo)[^)\]]*[)\]]/gi, "")
    .trim();
}

const albums = new Map<number, Promise<{ genre: string | null; year: number | null }>>();
function albumInfo(id: number) {
  if (!albums.has(id)) {
    albums.set(
      id,
      deezer(`/album/${id}`).then(
        (a) => ({
          genre: a?.genres?.data?.[0]?.name ?? null,
          year: Number(String(a?.release_date ?? "").slice(0, 4)) || null,
        }),
        (e) => {
          albums.delete(id); // don't remember a busy failure
          throw e;
        },
      ),
    );
  }
  return albums.get(id)!;
}

const norm = (t: string) =>
  cleanTitle(t)
    .toLowerCase()
    .replace(/\s*[([].*?[)\]]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Prefers the song on its original album (not a compilation), then anything by the right artist. */
function pick(tracks: DeezerTrack[] | undefined, artist: string, album?: string) {
  if (!tracks?.length) return null;
  const byArtist = tracks.filter((t) => norm(t.artist?.name ?? "") === norm(artist));
  if (album) {
    const onAlbum = (byArtist.length ? byArtist : tracks).find((t) => norm(t.album?.title ?? "") === norm(album));
    if (onAlbum) return onAlbum;
  }
  return byArtist[0] ?? tracks[0];
}

async function find(artist: string, title: string, album?: string) {
  const strict = await deezer("/search", { q: `artist:"${artist}" track:"${title}"`, limit: "10" });
  const hit = pick(strict?.data, artist, album);
  if (hit) return hit;
  const loose = await deezer("/search", { q: `${artist} ${title}`, limit: "10" });
  return pick(loose?.data, artist, album);
}

async function infoOf(song: SongQuery): Promise<SongInfo | null> {
  const artist = song.artist.split(/,\s*/)[0];
  const cleaned = cleanTitle(song.title);
  const track =
    (await find(artist, cleaned || song.title, song.album)) ?? (cleaned !== song.title ? await find(artist, song.title, song.album) : null);
  if (!track) return null;
  const album = track.album?.id ? await albumInfo(track.album.id) : { genre: null, year: null };
  return { genre: album.genre, year: album.year, rank: Number(track.rank) || 0, link: track.link ?? "" };
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const songs: SongQuery[] = Array.isArray(body?.songs) ? body.songs.slice(0, MAX_SONGS) : [];
  const valid = songs.filter((s) => typeof s?.uri === "string" && typeof s?.artist === "string" && typeof s?.title === "string");

  // null = not on Deezer. Songs left out (Deezer busy, or out of time) should be sent again.
  const results: Record<string, SongInfo | null> = {};
  const deadline = Date.now() + BUDGET_MS;
  let next = 0;
  async function worker() {
    while (next < valid.length && Date.now() < deadline) {
      const song = valid[next++];
      try {
        results[song.uri] = await infoOf(song);
      } catch (e) {
        if (!(e instanceof Busy)) results[song.uri] = null;
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return Response.json({ results, pending: valid.filter((s) => !(s.uri in results)).length });
}
