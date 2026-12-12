import type { LeagueData } from "./parse";
import { partnerOf, type PlayerTags } from "./store";

export type RoundDetail = { roundName: string; songTitle: string; given: number; expected: number };

/** One partner's votes for the other, compared with what everyone else gave the same songs. */
export type Direction = {
  voterId: string;
  voterName: string;
  partnerId: string;
  partnerName: string;
  /** Rounds where the voter voted and the partner had a song. */
  rounds: number;
  given: number;
  expected: number;
  /** given - expected */
  excess: number;
  details: RoundDetail[];
};

export type CoupleScore = {
  names: [string, string];
  directions: Direction[];
  rounds: number;
  /** Extra points both partners gave each other over the season, above what was expected. */
  totalExcess: number;
  /** Average extra points per partner vote, above what the room gave the same song. */
  excessPerRound: number;
  /** excessPerRound as a share of a typical voter's points per round. */
  index: number;
  /** Typical points one voter hands out per round in this season. */
  ballot: number;
  verdict: string;
};

function median(xs: number[]) {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function verdictFor(index: number) {
  if (index < -0.05) return "Tougher on each other than the room";
  if (index < 0.05) return "Squeaky clean";
  if (index < 0.15) return "A little sweet on each other";
  if (index < 0.3) return "Suspicious";
  return "Caught red-handed";
}

/**
 * Compares what one player gave another's songs with what everyone else gave the same songs.
 * Data should already have merges applied.
 */
export function createPairAnalyzer(data: LeagueData) {
  const names = new Map(data.competitors.map((c) => [c.id, c.name]));
  const roundNames = new Map(data.rounds.map((r) => [r.id, r.name.trim()]));
  const roundOrder = new Map(data.rounds.map((r, i) => [r.id, i]));

  // Points given: round -> voter -> song -> points
  const given = new Map<string, Map<string, Map<string, number>>>();
  for (const v of data.votes) {
    const round = given.get(v.roundId) ?? new Map<string, Map<string, number>>();
    const voter = round.get(v.voterId) ?? new Map<string, number>();
    voter.set(v.uri, (voter.get(v.uri) ?? 0) + v.points);
    round.set(v.voterId, voter);
    given.set(v.roundId, round);
  }

  // Typical points a voter hands out per round, to put the index on a common scale.
  const budgets = [...given.values()].flatMap((round) =>
    [...round.values()].map((songs) => [...songs.values()].filter((p) => p > 0).reduce((a, b) => a + b, 0)),
  );
  const budget = median(budgets) || 1;

  function direction(voterId: string, partnerId: string): Direction {
    const d: Direction = {
      voterId,
      voterName: names.get(voterId) ?? "Unknown",
      partnerId,
      partnerName: names.get(partnerId) ?? "Unknown",
      rounds: 0,
      given: 0,
      expected: 0,
      excess: 0,
      details: [],
    };
    const songs = data.submissions
      .filter((s) => s.submitterId === partnerId)
      .sort((a, b) => (roundOrder.get(a.roundId) ?? 0) - (roundOrder.get(b.roundId) ?? 0));
    for (const song of songs) {
      const round = given.get(song.roundId);
      const mine = round?.get(voterId);
      if (!round || !mine) continue; // voter sat this round out

      const others = [...round.entries()].filter(([id]) => id !== voterId && id !== partnerId);
      if (!others.length) continue;
      const expected = others.reduce((sum, [, songs]) => sum + (songs.get(song.uri) ?? 0), 0) / others.length;

      const gave = mine.get(song.uri) ?? 0;
      d.rounds += 1;
      d.given += gave;
      d.expected += expected;
      d.details.push({ roundName: roundNames.get(song.roundId) ?? "Round", songTitle: song.title, given: gave, expected });
    }
    d.excess = d.given - d.expected;
    return d;
  }

  return { direction, budget, names };
}

/** Data should already have merges applied. */
export function computeCouples(data: LeagueData, tags: PlayerTags): CoupleScore[] {
  const { direction, budget, names } = createPairAnalyzer(data);

  const ids = new Set(data.competitors.map((c) => c.id));
  const seen = new Set<string>();
  const scores: CoupleScore[] = [];

  for (const a of ids) {
    const b = partnerOf(tags, a);
    if (!b || !ids.has(b) || seen.has(a)) continue;
    seen.add(a).add(b);

    const directions = [direction(a, b), direction(b, a)].filter((d) => d.rounds > 0);
    const rounds = directions.reduce((n, d) => n + d.rounds, 0);
    if (!rounds) continue;

    const totalExcess = directions.reduce((n, d) => n + d.excess, 0);
    const excessPerRound = totalExcess / rounds;
    const index = excessPerRound / budget;
    scores.push({
      names: [names.get(a) ?? "Unknown", names.get(b) ?? "Unknown"],
      directions: directions.sort((x, y) => y.excess / y.rounds - x.excess / x.rounds),
      rounds,
      totalExcess,
      excessPerRound,
      index,
      ballot: budget,
      verdict: verdictFor(index),
    });
  }

  return scores.sort((x, y) => y.totalExcess - x.totalExcess);
}
