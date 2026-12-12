import { createPairAnalyzer, type Direction } from "./couples";
import type { LeagueData } from "./parse";
import { partnerOf, type PlayerTags } from "./store";

export type Mutual = {
  key: string;
  names: [string, string];
  /** Both directions, the bigger fan first. */
  directions: Direction[];
  given: number;
  expected: number;
  excess: number;
  couple: boolean;
};

export type VotingPairs = { oneWay: (Direction & { couple: boolean })[]; mutual: Mutual[] };

/** Every ordered pair of players (A's points to B's songs), plus each two-way pair. Data should already have merges applied. */
export function computeVotingPairs(data: LeagueData, tags: PlayerTags): VotingPairs {
  const { direction } = createPairAnalyzer(data);
  const ids = [...new Set(data.competitors.map((c) => c.id))];
  const isCouple = (a: string, b: string) => partnerOf(tags, a) === b;

  const oneWay: VotingPairs["oneWay"] = [];
  for (const a of ids) {
    for (const b of ids) {
      if (a === b) continue;
      const d = direction(a, b);
      if (d.rounds > 0) oneWay.push({ ...d, couple: isCouple(a, b) });
    }
  }

  const byKey = new Map(oneWay.map((d) => [`${d.voterId}|${d.partnerId}`, d]));
  const mutual: Mutual[] = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const ds = [byKey.get(`${ids[i]}|${ids[j]}`), byKey.get(`${ids[j]}|${ids[i]}`)].filter(
        (d): d is VotingPairs["oneWay"][number] => !!d,
      );
      if (!ds.length) continue;
      ds.sort((x, y) => y.given - x.given);
      mutual.push({
        key: `${ids[i]}|${ids[j]}`,
        names: [ds[0].voterName, ds[0].partnerName],
        directions: ds,
        given: ds.reduce((n, d) => n + d.given, 0),
        expected: ds.reduce((n, d) => n + d.expected, 0),
        excess: ds.reduce((n, d) => n + d.excess, 0),
        couple: isCouple(ids[i], ids[j]),
      });
    }
  }

  return { oneWay, mutual };
}
