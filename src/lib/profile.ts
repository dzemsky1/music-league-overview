import type { LeagueData } from "./parse";
import { scoringVotes } from "./stats";

export type PersonPoints = { id: string; name: string; points: number };

/** How alike two players voted: 0–100% match over the songs both could vote on. */
export type TasteMatch = { id: string; name: string; match: number; songs: number };

export type ProfileSong = {
  roundId: string;
  roundName: string;
  title: string;
  artists: string;
  points: number;
  /** Finishing place in the round (ties share a place). */
  place: number;
  entries: number;
};

export type Profile = {
  id: string;
  name: string;
  place: number;
  players: number;
  totalPoints: number;
  roundsPlayed: number;
  perRound: number;
  songs: ProfileSong[];
  best: ProfileSong | null;
  worst: ProfileSong | null;
  /** Points they gave to each other player, most first. */
  gaveTo: PersonPoints[];
  /** Points each other player gave them, most first. */
  gotFrom: PersonPoints[];
  /** Average hours after the round's first ballot that they voted, with rank (1 = fastest). */
  voteSpeed: { hours: number; rank: number; of: number } | null;
  /** Average submission position (0 = first in, 1 = last in), with rank (1 = earliest). */
  submitTiming: { position: number; rank: number; of: number } | null;
  /** Their song comments and vote comments. */
  comments: number;
  /** Everyone else by how similarly they voted, most alike first. */
  taste: TasteMatch[];
};

/** Pearson correlation; 0 when either side never varies. */
function correlation(a: number[], b: number[]) {
  const n = a.length;
  const ma = a.reduce((s, x) => s + x, 0) / n;
  const mb = b.reduce((s, x) => s + x, 0) / n;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : 0;
}

/**
 * Compares two voters song by song: in every round they both voted in, the points each gave each
 * song neither of them submitted (0 if they skipped it). Correlation -1..1 becomes a 0–100% match.
 */
function tasteMatches(data: LeagueData, ids: string[]) {
  const given = new Map<string, number>(); // voter|round|uri -> points
  const voted = new Set<string>(); // voter|round
  for (const v of data.votes) {
    const k = `${v.voterId}|${v.roundId}|${v.uri}`;
    given.set(k, (given.get(k) ?? 0) + v.points);
    voted.add(`${v.voterId}|${v.roundId}`);
  }
  const result = new Map<string, TasteMatch[]>();
  const pair = new Map<string, { match: number; songs: number }>();
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const [a, b] = [ids[i], ids[j]];
      const xs: number[] = [];
      const ys: number[] = [];
      for (const s of data.submissions) {
        if (s.submitterId === a || s.submitterId === b) continue;
        if (!voted.has(`${a}|${s.roundId}`) || !voted.has(`${b}|${s.roundId}`)) continue;
        xs.push(given.get(`${a}|${s.roundId}|${s.uri}`) ?? 0);
        ys.push(given.get(`${b}|${s.roundId}|${s.uri}`) ?? 0);
      }
      if (xs.length < 4) continue;
      const m = { match: Math.round(((correlation(xs, ys) + 1) / 2) * 100), songs: xs.length };
      pair.set(`${a}|${b}`, m);
      pair.set(`${b}|${a}`, m);
    }
  }
  const names = new Map(data.competitors.map((c) => [c.id, c.name]));
  for (const a of ids) {
    result.set(
      a,
      ids
        .filter((b) => b !== a && pair.has(`${a}|${b}`))
        .map((b) => ({ id: b, name: names.get(b) ?? "Unknown", ...pair.get(`${a}|${b}`)! }))
        .sort((x, y) => y.match - x.match || x.name.localeCompare(y.name)),
    );
  }
  return result;
}

/**
 * Per-player breakdowns. Data should already have merges applied.
 * Voting is taken to open at the round's first ballot; the export has no open time.
 */
export function computeProfiles(data: LeagueData): Profile[] {
  const names = new Map(data.competitors.map((c) => [c.id, c.name]));
  const roundName = new Map(data.rounds.map((r) => [r.id, r.name]));
  const key = (roundId: string, uri: string) => `${roundId}|${uri}`;
  const owner = new Map(data.submissions.map((s) => [key(s.roundId, s.uri), s]));

  // Song totals and places in each round.
  const songPoints = new Map<string, number>();
  for (const v of scoringVotes(data)) {
    const k = key(v.roundId, v.uri);
    if (owner.has(k)) songPoints.set(k, (songPoints.get(k) ?? 0) + v.points);
  }
  const songs = new Map<string, ProfileSong>();
  for (const r of data.rounds) {
    const inRound = data.submissions
      .filter((s) => s.roundId === r.id)
      .map((s) => ({ s, pts: songPoints.get(key(s.roundId, s.uri)) ?? 0 }))
      .sort((a, b) => b.pts - a.pts);
    inRound.forEach(({ s, pts }) => {
      songs.set(key(s.roundId, s.uri), {
        roundId: r.id,
        roundName: (roundName.get(r.id) ?? "").trim(),
        title: s.title,
        artists: s.artists,
        points: pts,
        place: 1 + inRound.filter((o) => o.pts > pts).length,
        entries: inRound.length,
      });
    });
  }

  // Who gave whom how many points.
  const flows = new Map<string, number>(); // voter|submitter
  for (const v of data.votes) {
    const song = owner.get(key(v.roundId, v.uri));
    if (!song || song.submitterId === v.voterId) continue;
    const k = `${v.voterId}|${song.submitterId}`;
    flows.set(k, (flows.get(k) ?? 0) + v.points);
  }

  // Players: anyone who submitted or voted.
  const ids = [...new Set([...data.submissions.map((s) => s.submitterId), ...data.votes.map((v) => v.voterId)])];
  const taste = tasteMatches(data, ids);

  // Totals and final places.
  const totals = new Map(ids.map((id) => [id, 0]));
  for (const s of data.submissions) totals.set(s.submitterId, (totals.get(s.submitterId) ?? 0) + (songPoints.get(key(s.roundId, s.uri)) ?? 0));
  const placeOf = (id: string) => 1 + ids.filter((o) => (totals.get(o) ?? 0) > (totals.get(id) ?? 0)).length;

  // Vote speed: hours from the round's first ballot (the best sign voting was open) to the player's.
  const opened = new Map<string, number>();
  for (const v of data.votes) {
    const t = Date.parse(v.created);
    if (!Number.isNaN(t) && t < (opened.get(v.roundId) ?? Infinity)) opened.set(v.roundId, t);
  }
  const firstVote = new Map<string, number>(); // voter|round
  for (const v of data.votes) {
    const t = Date.parse(v.created);
    const k = `${v.voterId}|${v.roundId}`;
    if (!Number.isNaN(t) && t < (firstVote.get(k) ?? Infinity)) firstVote.set(k, t);
  }
  const speedSum = new Map<string, { hours: number; n: number }>();
  for (const [k, t] of firstVote) {
    const [voterId, roundId] = k.split("|");
    const open = opened.get(roundId);
    if (open === undefined) continue;
    const s = speedSum.get(voterId) ?? { hours: 0, n: 0 };
    s.hours += Math.max(0, t - open) / 3_600_000;
    s.n += 1;
    speedSum.set(voterId, s);
  }
  const speeds = [...speedSum.entries()].map(([id, s]) => ({ id, hours: s.hours / s.n })).sort((a, b) => a.hours - b.hours);

  // Submission timing: position in each round's submission order.
  const posSum = new Map<string, { sum: number; n: number }>();
  for (const r of data.rounds) {
    const subs = data.submissions.filter((s) => s.roundId === r.id).sort((a, b) => a.created.localeCompare(b.created));
    if (subs.length < 2) continue;
    subs.forEach((s, i) => {
      const p = posSum.get(s.submitterId) ?? { sum: 0, n: 0 };
      p.sum += i / (subs.length - 1);
      p.n += 1;
      posSum.set(s.submitterId, p);
    });
  }
  const timings = [...posSum.entries()].map(([id, p]) => ({ id, position: p.sum / p.n })).sort((a, b) => a.position - b.position);

  const rankIn = <T extends { id: string }>(list: T[], id: string, value: (t: T) => number) => {
    const me = list.find((t) => t.id === id);
    return me ? 1 + list.filter((t) => value(t) < value(me)).length : 0;
  };

  return ids
    .map((id) => {
      const mine = data.submissions
        .filter((s) => s.submitterId === id)
        .map((s) => songs.get(key(s.roundId, s.uri))!)
        .filter(Boolean);
      const ordered = [...mine].sort((a, b) => b.points - a.points || a.place - b.place);
      const others = ids.filter((o) => o !== id);
      const byPoints = (list: PersonPoints[]) => list.sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
      const speed = speeds.find((s) => s.id === id);
      const timing = timings.find((t) => t.id === id);
      const total = totals.get(id) ?? 0;
      return {
        id,
        name: names.get(id) ?? "Unknown",
        place: placeOf(id),
        players: ids.length,
        totalPoints: total,
        roundsPlayed: mine.length,
        perRound: mine.length ? total / mine.length : 0,
        songs: mine,
        best: ordered[0] ?? null,
        worst: ordered.length > 1 ? ordered[ordered.length - 1] : null,
        gaveTo: byPoints(others.map((o) => ({ id: o, name: names.get(o) ?? "Unknown", points: flows.get(`${id}|${o}`) ?? 0 }))),
        gotFrom: byPoints(others.map((o) => ({ id: o, name: names.get(o) ?? "Unknown", points: flows.get(`${o}|${id}`) ?? 0 }))),
        voteSpeed: speed ? { hours: speed.hours, rank: rankIn(speeds, id, (s) => s.hours), of: speeds.length } : null,
        submitTiming: timing ? { position: timing.position, rank: rankIn(timings, id, (t) => t.position), of: timings.length } : null,
        taste: taste.get(id) ?? [],
        comments:
          data.submissions.filter((s) => s.submitterId === id && s.comment.trim()).length +
          data.votes.filter((v) => v.voterId === id && v.comment.trim()).length,
      } satisfies Profile;
    })
    .sort((a, b) => a.place - b.place || a.name.localeCompare(b.name));
}

export type TastePair = { ids: [string, string]; names: [string, string]; match: number; songs: number };

/** Every pair of players by how alike they voted, most alike first. */
export function computeTastePairs(data: LeagueData): TastePair[] {
  const ids = [...new Set([...data.submissions.map((s) => s.submitterId), ...data.votes.map((v) => v.voterId)])];
  const names = new Map(data.competitors.map((c) => [c.id, c.name]));
  const out: TastePair[] = [];
  for (const [a, list] of tasteMatches(data, ids)) {
    for (const t of list) {
      if (a < t.id) out.push({ ids: [a, t.id], names: [names.get(a) ?? "Unknown", t.name], match: t.match, songs: t.songs });
    }
  }
  return out.sort((x, y) => y.match - x.match || x.names.join().localeCompare(y.names.join()));
}
