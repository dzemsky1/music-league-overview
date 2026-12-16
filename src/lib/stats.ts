import type { LeagueData, Round, Submission, Vote } from "./parse";

const scoringCache = new WeakMap<LeagueData, Vote[]>();

/**
 * The votes that count toward scores. Music League's rule: a player who submits but doesn't
 * vote in a round forfeits the upvotes their song got there (downvotes still count). The
 * export keeps every ballot as cast, so the forfeit is applied here. Rounds with no votes yet
 * are left alone. Use this for points, places and winners; use data.votes for who voted for who.
 */
export function scoringVotes(data: LeagueData): Vote[] {
  const cached = scoringCache.get(data);
  if (cached) return cached;
  const voted = new Set(data.votes.map((v) => `${v.roundId}|${v.voterId}`));
  const submitter = new Map(data.submissions.map((s) => [`${s.roundId}|${s.uri}`, s.submitterId]));
  const votes = data.votes.filter((v) => {
    if (v.points <= 0) return true;
    const owner = submitter.get(`${v.roundId}|${v.uri}`);
    return owner === undefined || voted.has(`${v.roundId}|${owner}`);
  });
  scoringCache.set(data, votes);
  return votes;
}

export type ScoredSong = Submission & { points: number; voters: number; submitter: string };

export type PlayerTotal = { id: string; name: string; points: number; songs: number };

export type RoundResult = { round: Round; winners: ScoredSong[] };

export type LeagueStats = {
  counts: { rounds: number; players: number; songs: number; points: number };
  leaderboard: PlayerTotal[];
  topSongs: ScoredSong[];
  /** Every song, highest points first. */
  ranked: ScoredSong[];
  roundResults: RoundResult[];
  topArtist: { name: string; count: number } | null;
};

const key = (roundId: string, uri: string) => `${roundId}|${uri}`;

export function computeStats(data: LeagueData): LeagueStats {
  const names = new Map(data.competitors.map((c) => [c.id, c.name]));
  const nameOf = (id: string) => names.get(id) ?? "Unknown";

  // Points and voter count per song, scoped to its round.
  const tally = new Map<string, { points: number; voters: number }>();
  for (const v of scoringVotes(data)) {
    const k = key(v.roundId, v.uri);
    const t = tally.get(k) ?? { points: 0, voters: 0 };
    t.points += v.points;
    if (v.points > 0) t.voters += 1;
    tally.set(k, t);
  }

  const songs: ScoredSong[] = data.submissions.map((s) => ({
    ...s,
    ...(tally.get(key(s.roundId, s.uri)) ?? { points: 0, voters: 0 }),
    submitter: nameOf(s.submitterId),
  }));

  const totals = new Map<string, PlayerTotal>(
    data.competitors.map((c) => [c.id, { id: c.id, name: c.name, points: 0, songs: 0 }]),
  );
  for (const s of songs) {
    const p = totals.get(s.submitterId) ?? { id: s.submitterId, name: s.submitter, points: 0, songs: 0 };
    p.points += s.points;
    p.songs += 1;
    totals.set(s.submitterId, p);
  }
  const leaderboard = [...totals.values()].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));

  const roundResults = data.rounds.map((round) => {
    const inRound = songs.filter((s) => s.roundId === round.id);
    const best = Math.max(...inRound.map((s) => s.points));
    return { round, winners: inRound.length ? inRound.filter((s) => s.points === best) : [] };
  });

  const topPoints = Math.max(...songs.map((s) => s.points));
  const topSongs = songs.filter((s) => s.points === topPoints);

  const artistCounts = new Map<string, number>();
  for (const s of data.submissions) {
    for (const artist of s.artists.split(/,\s*/).filter(Boolean)) {
      artistCounts.set(artist, (artistCounts.get(artist) ?? 0) + 1);
    }
  }
  const [artistName, artistCount] = [...artistCounts.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];

  return {
    counts: {
      rounds: data.rounds.length,
      players: data.competitors.length,
      songs: data.submissions.length,
      points: scoringVotes(data).reduce((sum, v) => sum + v.points, 0),
    },
    leaderboard,
    topSongs,
    ranked: [...songs].sort((a, b) => b.points - a.points || a.title.localeCompare(b.title)),
    roundResults,
    topArtist: artistName ? { name: artistName, count: artistCount! } : null,
  };
}
