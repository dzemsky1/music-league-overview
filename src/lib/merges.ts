import type { LeagueData } from "./parse";
import type { PlayerTags } from "./store";

/* Pure helpers, kept apart from the store so server code (link previews) can use them. */

/** The account an ID counts as, after merges. */
export function resolveId(tags: PlayerTags, id: string): string {
  const merges = tags.merges ?? {};
  const seen = new Set<string>();
  while (merges[id] && !seen.has(id)) {
    seen.add(id);
    id = merges[id];
  }
  return id;
}

/** The season's data with merged accounts folded into the account they were merged into, and players renamed. */
export function applyMerges(data: LeagueData, tags: PlayerTags): LeagueData {
  const renames = tags.names ?? {};
  if (!Object.keys(tags.merges ?? {}).length && !Object.keys(renames).length) return data;
  const r = (id: string) => resolveId(tags, id);

  const competitors = new Map<string, { id: string; name: string }>();
  for (const c of data.competitors) {
    const id = r(c.id);
    // Prefer the kept account's own name when it's in this season.
    if (!competitors.has(id) || c.id === id) competitors.set(id, { id, name: c.name });
  }

  return {
    ...data,
    competitors: [...competitors.values()].map((c) => (renames[c.id] ? { ...c, name: renames[c.id] } : c)),
    submissions: data.submissions.map((s) => ({ ...s, submitterId: r(s.submitterId) })),
    votes: data.votes.map((v) => ({ ...v, voterId: r(v.voterId) })),
  };
}
