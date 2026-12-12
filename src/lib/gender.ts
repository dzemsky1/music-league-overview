import type { LeagueData } from "./parse";
import { genderOf, type Gender, type PlayerTags } from "./store";

export type PlayerScoring = { id: string; name: string; gender: Gender; perRound: number; songs: number };

export type VoterLean = {
  id: string;
  name: string;
  gender: Gender;
  /** Share of their upvote points that went to their own gender's songs (0-1). */
  sameShare: number;
  /** Share they'd give their own gender by voting blind: own gender's share of the songs they could vote on. */
  blindShare: number;
  /** sameShare - blindShare: how much more they favored their own gender than chance. */
  lift: number;
  points: number;
};

export type GroupLoyalty = { gender: Gender; voters: number; sameShare: number; blindShare: number };

export type GenderStats = {
  scoring: PlayerScoring[];
  average: Record<Gender, { perRound: number; players: number }>;
  leans: VoterLean[];
  mostConforming: VoterLean[];
  oppositesAttract: VoterLean[];
  loyalty: GroupLoyalty[];
  untagged: string[];
};

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** Data should already have merges applied. */
export function computeGender(data: LeagueData, tags: PlayerTags): GenderStats {
  const names = new Map(data.competitors.map((c) => [c.id, c.name]));
  const g = (id: string) => genderOf(tags, id);

  // Who submitted each song, per round.
  const songOwner = new Map(data.submissions.map((s) => [`${s.roundId}|${s.uri}`, s.submitterId]));

  // --- Points per round each player earned ---
  const received = new Map<string, { points: number; songs: number }>();
  for (const s of data.submissions) {
    const r = received.get(s.submitterId) ?? { points: 0, songs: 0 };
    r.songs += 1;
    received.set(s.submitterId, r);
  }
  for (const v of data.votes) {
    const owner = songOwner.get(`${v.roundId}|${v.uri}`);
    const r = owner && received.get(owner);
    if (r) r.points += v.points;
  }
  const scoring: PlayerScoring[] = [...received.entries()]
    .filter(([id]) => g(id))
    .map(([id, r]) => ({ id, name: names.get(id) ?? "Unknown", gender: g(id)!, perRound: r.points / r.songs, songs: r.songs }))
    .sort((a, b) => b.perRound - a.perRound);

  const average = {
    m: { perRound: mean(scoring.filter((p) => p.gender === "m").map((p) => p.perRound)), players: scoring.filter((p) => p.gender === "m").length },
    f: { perRound: mean(scoring.filter((p) => p.gender === "f").map((p) => p.perRound)), players: scoring.filter((p) => p.gender === "f").length },
  };

  // --- Who each voter gave their points to ---
  const votedRounds = new Map<string, Set<string>>();
  const tally = new Map<string, { same: number; total: number }>();
  for (const v of data.votes) {
    const mine = g(v.voterId);
    if (!mine) continue;
    votedRounds.set(v.voterId, (votedRounds.get(v.voterId) ?? new Set()).add(v.roundId));
    const owner = songOwner.get(`${v.roundId}|${v.uri}`);
    const theirs = owner && g(owner);
    if (!theirs || v.points <= 0) continue;
    const t = tally.get(v.voterId) ?? { same: 0, total: 0 };
    t.total += v.points;
    if (theirs === mine) t.same += v.points;
    tally.set(v.voterId, t);
  }

  // Blind-vote share: own gender's share of the tagged songs on each ballot they filled in (not counting their own song).
  const songsByRound = new Map<string, { submitterId: string }[]>();
  for (const s of data.submissions) songsByRound.set(s.roundId, [...(songsByRound.get(s.roundId) ?? []), s]);
  const blind = new Map<string, { same: number; total: number }>();
  for (const [voterId, rounds] of votedRounds) {
    const b = { same: 0, total: 0 };
    for (const r of rounds) {
      for (const s of songsByRound.get(r) ?? []) {
        const theirs = g(s.submitterId);
        if (s.submitterId === voterId || !theirs) continue;
        b.total += 1;
        if (theirs === g(voterId)) b.same += 1;
      }
    }
    blind.set(voterId, b);
  }

  const leans: VoterLean[] = [...tally.entries()]
    .filter(([, t]) => t.total > 0)
    .map(([id, t]) => {
      const b = blind.get(id)!;
      return {
        id,
        name: names.get(id) ?? "Unknown",
        gender: g(id)!,
        sameShare: t.same / t.total,
        blindShare: b.total ? b.same / b.total : 0,
        lift: 0,
        points: t.total,
      };
    })
    .map((l) => ({ ...l, lift: l.sameShare - l.blindShare }))
    .sort((a, b) => b.lift - a.lift);

  // Awards are judged against chance, so having more men's songs to pick from doesn't decide them.
  const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
  const top = leans[0]?.lift;
  const bottom = leans[leans.length - 1]?.lift;
  const mostConforming = leans.filter((l) => close(l.lift, top));
  const oppositesAttract = leans.length > 1 && !close(top, bottom) ? leans.filter((l) => close(l.lift, bottom)) : [];

  const loyalty: GroupLoyalty[] = (["m", "f"] as const).map((gender) => {
    const group = [...tally.entries()].filter(([id]) => g(id) === gender);
    const same = group.reduce((n, [, t]) => n + t.same, 0);
    const total = group.reduce((n, [, t]) => n + t.total, 0);
    const b = group.map(([id]) => blind.get(id)!);
    const bSame = b.reduce((n, x) => n + x.same, 0);
    const bTotal = b.reduce((n, x) => n + x.total, 0);
    return { gender, voters: group.length, sameShare: total ? same / total : 0, blindShare: bTotal ? bSame / bTotal : 0 };
  });

  const active = new Set([...data.submissions.map((s) => s.submitterId), ...data.votes.map((v) => v.voterId)]);
  const untagged = data.competitors.filter((c) => active.has(c.id) && !g(c.id)).map((c) => c.name);

  return { scoring, average, leans, mostConforming, oppositesAttract, loyalty, untagged };
}
