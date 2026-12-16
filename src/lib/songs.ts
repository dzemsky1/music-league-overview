import type { SongInfo } from "@/app/api/songs/route";
import type { LeagueData } from "./parse";
import { scoringVotes } from "./stats";

export type { SongInfo };
export type SongInfoMap = Record<string, SongInfo | null>;

export type Song = {
  uri: string;
  title: string;
  artists: string;
  submitterId: string;
  submitter: string;
  points: number;
  genre: string;
  year: number | null;
  rank: number;
};

export type GenreStat = { genre: string; songs: number; share: number; avgPoints: number };

export type PlayerSongs = {
  id: string;
  name: string;
  songs: Song[];
  /** Genre -> how many of their songs. */
  genres: Map<string, number>;
  topGenre: string;
  topShare: number;
  /** Median release year. */
  era: number | null;
  /** Average Deezer rank. */
  popularity: number;
};

export type SongStats = {
  songs: Song[];
  genres: GenreStat[];
  /** Genre with the most points per song (at least 2 songs). */
  bestGenre: GenreStat | null;
  worstGenre: GenreStat | null;
  avgPoints: number;
  players: PlayerSongs[];
  loyalist: PlayerSongs | null;
  hopper: PlayerSongs | null;
  oldSoul: PlayerSongs | null;
  freshest: PlayerSongs | null;
  hipster: PlayerSongs | null;
  basic: PlayerSongs | null;
  decades: { decade: number; songs: number }[];
  oldest: Song | null;
  newest: Song | null;
  /** Spearman correlation between popularity and points, null if too few songs. */
  popularityPays: number | null;
  missing: { title: string; artists: string }[];
};

export const UNKNOWN_GENRE = "Unknown";

/** Only entries in the current shape count (older seasons may hold a retired Last.fm format). */
export function validSongInfo(raw: unknown): SongInfoMap | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: SongInfoMap = {};
  let any = false;
  for (const [uri, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v === null) out[uri] = null;
    else if (v && typeof v === "object" && "rank" in v && "genre" in v) {
      out[uri] = v as SongInfo;
      any = true;
    }
  }
  return any ? out : undefined;
}

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

function ranks(xs: number[]) {
  const order = xs.map((x, i) => [x, i] as const).sort((a, b) => a[0] - b[0]);
  const r = new Array<number>(xs.length);
  for (let i = 0; i < order.length; ) {
    let j = i;
    while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++;
    for (let k = i; k <= j; k++) r[order[k][1]] = (i + j) / 2;
    i = j + 1;
  }
  return r;
}

function spearman(a: number[], b: number[]) {
  if (a.length < 5) return null;
  const ra = ranks(a);
  const rb = ranks(b);
  const ma = ra.reduce((s, x) => s + x, 0) / ra.length;
  const mb = rb.reduce((s, x) => s + x, 0) / rb.length;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < ra.length; i++) {
    num += (ra[i] - ma) * (rb[i] - mb);
    da += (ra[i] - ma) ** 2;
    db += (rb[i] - mb) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : 0;
}

/** Data should already have merges applied. */
export function computeSongs(data: LeagueData, info: SongInfoMap): SongStats {
  const names = new Map(data.competitors.map((c) => [c.id, c.name]));
  const points = new Map<string, number>();
  for (const v of scoringVotes(data)) points.set(`${v.roundId}|${v.uri}`, (points.get(`${v.roundId}|${v.uri}`) ?? 0) + v.points);

  const songs: Song[] = [];
  const missing: SongStats["missing"] = [];
  for (const s of data.submissions) {
    const i = info[s.uri];
    if (!i) {
      missing.push({ title: s.title, artists: s.artists });
      continue;
    }
    songs.push({
      uri: s.uri,
      title: s.title,
      artists: s.artists,
      submitterId: s.submitterId,
      submitter: names.get(s.submitterId) ?? "Unknown",
      points: points.get(`${s.roundId}|${s.uri}`) ?? 0,
      genre: i.genre ?? UNKNOWN_GENRE,
      year: i.year,
      rank: i.rank,
    });
  }

  const avgPoints = songs.reduce((a, s) => a + s.points, 0) / Math.max(1, songs.length);

  const byGenre = new Map<string, Song[]>();
  for (const s of songs) byGenre.set(s.genre, [...(byGenre.get(s.genre) ?? []), s]);
  const genres: GenreStat[] = [...byGenre.entries()]
    .map(([genre, list]) => ({
      genre,
      songs: list.length,
      share: list.length / Math.max(1, songs.length),
      avgPoints: list.reduce((a, s) => a + s.points, 0) / list.length,
    }))
    .sort((a, b) => b.songs - a.songs || b.avgPoints - a.avgPoints);
  // Best and worst genre need a few songs each, so one lucky pick doesn't decide it.
  const named = genres.filter((g) => g.genre !== UNKNOWN_GENRE);
  const minSongs = named.filter((g) => g.songs >= 3).length >= 2 ? 3 : 2;
  const scored = named.filter((g) => g.songs >= minSongs).sort((a, b) => b.avgPoints - a.avgPoints);

  const bySubmitter = new Map<string, Song[]>();
  for (const s of songs) bySubmitter.set(s.submitterId, [...(bySubmitter.get(s.submitterId) ?? []), s]);
  const players: PlayerSongs[] = [...bySubmitter.entries()].map(([id, list]) => {
    const counts = new Map<string, number>();
    for (const s of list) counts.set(s.genre, (counts.get(s.genre) ?? 0) + 1);
    const [topGenre, top] = [...counts.entries()].filter(([g]) => g !== UNKNOWN_GENRE).sort((a, b) => b[1] - a[1])[0] ?? [UNKNOWN_GENRE, 0];
    return {
      id,
      name: names.get(id) ?? "Unknown",
      songs: [...list].sort((a, b) => b.points - a.points),
      genres: counts,
      topGenre,
      topShare: top / list.length,
      era: median(list.map((s) => s.year).filter((y): y is number => !!y)),
      popularity: list.reduce((a, s) => a + s.rank, 0) / list.length,
    };
  });

  // Awards need a few songs, so one pick doesn't decide them.
  const eligible = players.filter((p) => p.songs.length >= 3);
  const known = (p: PlayerSongs) => [...p.genres.keys()].filter((g) => g !== UNKNOWN_GENRE).length;
  const loyalist = [...eligible].sort((a, b) => b.topShare - a.topShare || b.songs.length - a.songs.length)[0] ?? null;
  const hopper = [...eligible].sort((a, b) => known(b) / b.songs.length - known(a) / a.songs.length || known(b) - known(a))[0] ?? null;
  const dated = eligible.filter((p) => p.era);
  const byEra = [...dated].sort((a, b) => a.era! - b.era!);
  const byPop = [...eligible].sort((a, b) => a.popularity - b.popularity);

  const decadeCounts = new Map<number, number>();
  for (const s of songs) if (s.year) decadeCounts.set(Math.floor(s.year / 10) * 10, (decadeCounts.get(Math.floor(s.year / 10) * 10) ?? 0) + 1);
  const withYear = songs.filter((s) => s.year);
  const byYear = [...withYear].sort((a, b) => a.year! - b.year!);

  return {
    songs,
    genres,
    bestGenre: scored[0] ?? null,
    worstGenre: scored.length > 1 ? scored[scored.length - 1] : null,
    avgPoints,
    players: [...players].sort((a, b) => a.name.localeCompare(b.name)),
    loyalist: loyalist && loyalist.topShare >= 0.5 ? loyalist : null,
    hopper: hopper !== loyalist ? hopper : null,
    oldSoul: byEra[0] ?? null,
    freshest: byEra.length > 1 ? byEra[byEra.length - 1] : null,
    hipster: byPop[0] ?? null,
    basic: byPop.length > 1 ? byPop[byPop.length - 1] : null,
    decades: [...decadeCounts.entries()].map(([decade, n]) => ({ decade, songs: n })).sort((a, b) => a.decade - b.decade),
    oldest: byYear[0] ?? null,
    newest: byYear[byYear.length - 1] ?? null,
    popularityPays: spearman(songs.map((s) => s.rank), songs.map((s) => s.points)),
    missing,
  };
}

/** "Rap/Hip Hop" reads better as "Hip Hop" in a sentence. */
export const genreName = (g: string) => (g === "Rap/Hip Hop" ? "Hip Hop" : g);
