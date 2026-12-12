import type { LeagueData, Round } from "./parse";

export type RaceLine = {
  id: string;
  name: string;
  /** Running total after each round, in round order. */
  totals: number[];
  final: number;
  place: number;
};

export type Overview = {
  rounds: Round[];
  race: RaceLine[];
  leadChanges: number;
  /** Set when one player led after every round. */
  wireToWire: string | null;
  controversial: { title: string; artists: string; submitter: string; up: number; down: number } | null;
  earlyBird: Timing | null;
  procrastinator: Timing | null;
  contrarian: { name: string; theirPicks: number; typical: number } | null;
  /** Player whose songs were most often given 0 points by a voter. */
  crickets: { name: string; zeros: number; chances: number } | null;
  downvoteMagnet: { name: string; points: number } | null;
  /** Player who most often got exactly 1 point from a voter. */
  lukewarm: { name: string; ones: number } | null;
};

/** Where someone tends to submit in each round: 0 = first, 1 = last. */
export type Timing = { name: string; position: number; firsts: number; lasts: number; rounds: number };

/** Data should already have merges applied. */
export function computeOverview(data: LeagueData): Overview {
  const names = new Map(data.competitors.map((c) => [c.id, c.name]));
  const rounds = data.rounds;
  const roundIndex = new Map(rounds.map((r, i) => [r.id, i]));
  const owner = new Map(data.submissions.map((s) => [`${s.roundId}|${s.uri}`, s]));

  // Points per player per round.
  const perRound = new Map<string, number[]>();
  const ensure = (id: string) => {
    if (!perRound.has(id)) perRound.set(id, rounds.map(() => 0));
    return perRound.get(id)!;
  };
  for (const s of data.submissions) ensure(s.submitterId);
  for (const v of data.votes) {
    const song = owner.get(`${v.roundId}|${v.uri}`);
    const i = roundIndex.get(v.roundId);
    if (song && i !== undefined) ensure(song.submitterId)[i] += v.points;
  }

  const race: RaceLine[] = [...perRound.entries()]
    .map(([id, pts]) => {
      let sum = 0;
      const totals = pts.map((p) => (sum += p));
      return { id, name: names.get(id) ?? "Unknown", totals, final: sum, place: 0 };
    })
    .sort((a, b) => b.final - a.final || a.name.localeCompare(b.name));
  race.forEach((r, i) => (r.place = i > 0 && race[i - 1].final === r.final ? race[i - 1].place : i + 1));

  // Who led after each round.
  const leaders = rounds.map((_, i) => {
    const best = Math.max(...race.map((r) => r.totals[i]));
    return new Set(race.filter((r) => r.totals[i] === best).map((r) => r.id));
  });
  let leadChanges = 0;
  for (let i = 1; i < leaders.length; i++) {
    if (![...leaders[i]].some((id) => leaders[i - 1].has(id))) leadChanges++;
  }
  const alwaysLed = race.find((r) => leaders.every((l) => l.has(r.id) && l.size === 1));

  // Most controversial song: lots of love and lots of hate at once.
  const split = new Map<string, { up: number; down: number }>();
  for (const v of data.votes) {
    const k = `${v.roundId}|${v.uri}`;
    const t = split.get(k) ?? { up: 0, down: 0 };
    if (v.points > 0) t.up += v.points;
    else t.down -= v.points;
    split.set(k, t);
  }
  const [controversialKey, controversialSplit] =
    [...split.entries()]
      .filter(([, t]) => t.up > 0 && t.down > 0)
      .sort(
        (a, b) =>
          Math.min(b[1].up, b[1].down) - Math.min(a[1].up, a[1].down) ||
          b[1].up + b[1].down - (a[1].up + a[1].down),
      )[0] ?? [];
  const controversialSong = controversialKey ? owner.get(controversialKey) : undefined;

  // --- Submission timing ---
  const timing = new Map<string, { sum: number; firsts: number; lasts: number; rounds: number }>();
  for (const r of rounds) {
    const subs = data.submissions
      .filter((s) => s.roundId === r.id)
      .sort((a, b) => a.created.localeCompare(b.created));
    if (subs.length < 2) continue;
    subs.forEach((s, i) => {
      const t = timing.get(s.submitterId) ?? { sum: 0, firsts: 0, lasts: 0, rounds: 0 };
      t.sum += i / (subs.length - 1);
      t.rounds += 1;
      if (i === 0) t.firsts += 1;
      if (i === subs.length - 1) t.lasts += 1;
      timing.set(s.submitterId, t);
    });
  }
  const timings: Timing[] = [...timing.entries()]
    .filter(([, t]) => t.rounds >= Math.min(2, rounds.length))
    .map(([id, t]) => ({ name: names.get(id) ?? "Unknown", position: t.sum / t.rounds, firsts: t.firsts, lasts: t.lasts, rounds: t.rounds }))
    .sort((a, b) => a.position - b.position || b.firsts - a.firsts);

  // --- Contrarian: their favorite songs, as rated by everyone else ---
  const given = new Map<string, Map<string, number>>(); // song -> voter -> points
  const votersInRound = new Map<string, Set<string>>();
  for (const v of data.votes) {
    const k = `${v.roundId}|${v.uri}`;
    const m = given.get(k) ?? new Map<string, number>();
    m.set(v.voterId, (m.get(v.voterId) ?? 0) + v.points);
    given.set(k, m);
    votersInRound.set(v.roundId, (votersInRound.get(v.roundId) ?? new Set()).add(v.voterId));
  }
  /** Average points a song got from voters other than `voterId` (and its submitter). */
  const othersAverage = (k: string, voterId: string) => {
    const song = owner.get(k)!;
    const voters = [...(votersInRound.get(song.roundId) ?? [])].filter((id) => id !== voterId && id !== song.submitterId);
    if (!voters.length) return 0;
    const m = given.get(k);
    return voters.reduce((sum, id) => sum + (m?.get(id) ?? 0), 0) / voters.length;
  };
  const picks = new Map<string, { weighted: number; points: number }>();
  for (const [k, m] of given) {
    if (!owner.has(k)) continue;
    for (const [voterId, pts] of m) {
      if (pts <= 0) continue;
      const t = picks.get(voterId) ?? { weighted: 0, points: 0 };
      t.weighted += pts * othersAverage(k, voterId);
      t.points += pts;
      picks.set(voterId, t);
    }
  }
  const allSongs = [...owner.keys()];
  const typicalSong = allSongs.reduce((sum, k) => sum + othersAverage(k, ""), 0) / Math.max(1, allSongs.length);
  const [contrarianId, contrarianPick] = [...picks.entries()]
    .filter(([, t]) => t.points > 0)
    .map(([id, t]) => [id, t.weighted / t.points] as const)
    .sort((a, b) => a[1] - b[1])[0] ?? [];

  // --- Crickets: most times a voter gave their song nothing at all ---
  const zeros = new Map<string, { zeros: number; chances: number }>();
  for (const sub of data.submissions) {
    const m = given.get(`${sub.roundId}|${sub.uri}`);
    for (const voterId of votersInRound.get(sub.roundId) ?? []) {
      if (voterId === sub.submitterId) continue;
      const t = zeros.get(sub.submitterId) ?? { zeros: 0, chances: 0 };
      t.chances += 1;
      if (!m?.get(voterId)) t.zeros += 1;
      zeros.set(sub.submitterId, t);
    }
  }
  const [cricketsId, cricketsCount] =
    [...zeros.entries()].sort((a, b) => b[1].zeros - a[1].zeros || b[1].zeros / b[1].chances - a[1].zeros / a[1].chances)[0] ?? [];
  const crickets = cricketsId ? { name: names.get(cricketsId) ?? "Unknown", ...cricketsCount! } : null;

  // --- Lukewarm: most times a voter gave their song exactly 1 point ---
  const ones = new Map<string, number>();
  for (const [k, m] of given) {
    const song = owner.get(k);
    if (!song) continue;
    for (const [voterId, pts] of m) {
      if (pts === 1 && voterId !== song.submitterId) ones.set(song.submitterId, (ones.get(song.submitterId) ?? 0) + 1);
    }
  }
  const [lukewarmId, lukewarmOnes] = [...ones.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];

  // --- Downvote magnet: most downvote points received ---
  const downReceived = new Map<string, number>();
  for (const [k, t] of split) {
    const song = owner.get(k);
    if (song && t.down > 0) downReceived.set(song.submitterId, (downReceived.get(song.submitterId) ?? 0) + t.down);
  }
  const [magnetId, magnetPts] = [...downReceived.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];

  return {
    rounds,
    race,
    leadChanges,
    wireToWire: alwaysLed && rounds.length > 1 ? alwaysLed.name : null,
    controversial:
      controversialSong && controversialSplit
        ? {
            title: controversialSong.title,
            artists: controversialSong.artists,
            submitter: names.get(controversialSong.submitterId) ?? "Unknown",
            ...controversialSplit,
          }
        : null,
    earlyBird: timings[0] ?? null,
    procrastinator: timings.length > 1 ? timings[timings.length - 1] : null,
    contrarian: contrarianId ? { name: names.get(contrarianId) ?? "Unknown", theirPicks: contrarianPick!, typical: typicalSong } : null,
    crickets,
    lukewarm: lukewarmId ? { name: names.get(lukewarmId) ?? "Unknown", ones: lukewarmOnes! } : null,
    downvoteMagnet: magnetId ? { name: names.get(magnetId) ?? "Unknown", points: magnetPts! } : null,
  };
}
