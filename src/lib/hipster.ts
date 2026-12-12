import type { LeagueData } from "./parse";
import type { Season } from "./store";

export type PopSong = {
  uri: string;
  title: string;
  artists: string;
  submitterId: string;
  submitter: string;
  points: number;
  listeners: number;
  url: string;
};

export type PlayerPop = {
  id: string;
  name: string;
  /** Geometric mean of their songs' Last.fm listeners, so one megahit doesn't swamp the rest. */
  typical: number;
  songs: PopSong[];
};

export type HipsterStats = {
  songs: PopSong[];
  players: PlayerPop[];
  hipster: PlayerPop | null;
  basic: PlayerPop | null;
  /** Spearman rank correlation between listeners and points (-1 to 1), null if too few songs. */
  correlation: number | null;
  missing: { title: string; artists: string }[];
};

const geoMean = (xs: number[]) => Math.exp(xs.reduce((a, x) => a + Math.log(x), 0) / xs.length);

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
export function computeHipster(data: LeagueData, popularity: NonNullable<Season["popularity"]>): HipsterStats {
  const names = new Map(data.competitors.map((c) => [c.id, c.name]));
  const points = new Map<string, number>();
  for (const v of data.votes) points.set(`${v.roundId}|${v.uri}`, (points.get(`${v.roundId}|${v.uri}`) ?? 0) + v.points);

  const songs: PopSong[] = [];
  const missing: HipsterStats["missing"] = [];
  for (const s of data.submissions) {
    const pop = popularity[s.uri];
    if (!pop || pop.listeners <= 0) {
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
      listeners: pop.listeners,
      url: pop.url,
    });
  }

  const bySubmitter = new Map<string, PopSong[]>();
  for (const s of songs) bySubmitter.set(s.submitterId, [...(bySubmitter.get(s.submitterId) ?? []), s]);
  const players: PlayerPop[] = [...bySubmitter.entries()]
    .map(([id, list]) => ({
      id,
      name: names.get(id) ?? "Unknown",
      typical: geoMean(list.map((s) => s.listeners)),
      songs: [...list].sort((a, b) => a.listeners - b.listeners),
    }))
    .sort((a, b) => a.typical - b.typical);

  // Awards need at least two songs, so one lucky deep cut doesn't decide it.
  const eligible = players.filter((p) => p.songs.length >= 2);
  return {
    songs,
    players,
    hipster: eligible[0] ?? null,
    basic: eligible.length > 1 ? eligible[eligible.length - 1] : null,
    correlation: spearman(songs.map((s) => s.listeners), songs.map((s) => s.points)),
    missing,
  };
}

export function compact(n: number) {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}
