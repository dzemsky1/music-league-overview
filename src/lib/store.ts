import { useMemo, useSyncExternalStore } from "react";
import publishedSeasons from "@/data/published.json";
import type { LeagueData } from "./parse";

/** One uploaded export = one season of a league. Saved in this browser's localStorage. */
export type Season = {
  id: string;
  leagueName: string;
  seasonName: string;
  uploadedAt: string;
  /** Sorted round IDs: identifies the same export if it's uploaded twice. */
  fingerprint: string;
  data: LeagueData;
  /** Last.fm popularity by Spotify URI (null = not found), fetched once for the Hipster tab. */
  popularity?: Record<string, { listeners: number; playcount: number; url: string } | null>;
  /** Shipped with the site for everyone to see, read-only. Carries its own tags. */
  published?: boolean;
  tags?: PlayerTags;
};

export type League = { name: string; seasons: Season[] };

/** A localStorage-backed value that React components can subscribe to. */
function createStore<T>(key: string, empty: T) {
  const listeners = new Set<() => void>();
  let cache: { raw: string | null; value: T } | null = null;

  function read(): T {
    const raw = localStorage.getItem(key);
    if (cache?.raw !== raw) {
      let value = empty;
      try {
        if (raw) value = JSON.parse(raw);
      } catch {}
      cache = { raw, value };
    }
    return cache!.value;
  }

  function write(value: T) {
    localStorage.setItem(key, JSON.stringify(value));
    listeners.forEach((l) => l());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => e.key === key && listener();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }

  /** The current value, or null while rendering on the server. */
  const use = () => useSyncExternalStore(subscribe, read, () => null);

  return { read, write, use };
}

const seasonStore = createStore<Season[]>("league-wrapped:seasons", []);

/** Seasons published with the site (src/data/published.json): visible to every visitor, read-only. */
const PUBLISHED = publishedSeasons as unknown as Season[];

/** Published seasons plus this browser's own, or null while rendering on the server. */
export function useSeasons(): Season[] | null {
  const local = seasonStore.use();
  return useMemo(() => {
    if (!local) return null;
    const ids = new Set(PUBLISHED.map((s) => s.id));
    return [...PUBLISHED, ...local.filter((s) => !ids.has(s.id))];
  }, [local]);
}

/* ---------- Player tags: gender and couples, keyed by Music League competitor ID ---------- */

export type Gender = "m" | "f";

/** Tags apply across every league and season, since competitor IDs are per Music League account. */
export type PlayerTags = {
  genders: Record<string, Gender>;
  /** Each pair is [competitorId, competitorId]; a person is in at most one couple. */
  couples: [string, string][];
  /** Extra accounts folded into another: merged account ID -> kept account ID. */
  merges?: Record<string, string>;
};

export const EMPTY_TAGS: PlayerTags = { genders: {}, couples: [], merges: {} };

const tagStore = createStore<PlayerTags>("league-wrapped:players", EMPTY_TAGS);

export const usePlayerTags = tagStore.use;

/** Tags to use for a season: a published season's own, otherwise this browser's (null on the server). */
export function useTagsFor(season: Season | undefined): PlayerTags | null {
  const local = tagStore.use();
  return season?.published ? (season.tags ?? EMPTY_TAGS) : local;
}

/** The season plus the tags for its players, ready to be published with the site. */
export function exportSeason(season: Season, tags: PlayerTags): Season {
  const ids = new Set(season.data.competitors.map((c) => c.id));
  const merges = Object.fromEntries(Object.entries(tags.merges ?? {}).filter(([from]) => ids.has(from)));
  const inSeason = (id: string) => ids.has(id) || Object.values(merges).includes(id);
  return {
    ...season,
    published: true,
    tags: {
      genders: Object.fromEntries(Object.entries(tags.genders).filter(([id]) => inSeason(id))),
      couples: tags.couples.filter((c) => c.some(inSeason)),
      merges,
    },
  };
}

export function genderOf(tags: PlayerTags, id: string): Gender | null {
  return tags.genders[id] ?? null;
}

export function partnerOf(tags: PlayerTags, id: string): string | null {
  const pair = tags.couples.find((c) => c.includes(id));
  return pair ? (pair[0] === id ? pair[1] : pair[0]) : null;
}

export function setGender(id: string, gender: Gender | null) {
  const tags = tagStore.read();
  const genders = { ...tags.genders };
  if (gender) genders[id] = gender;
  else delete genders[id];
  tagStore.write({ ...tags, genders });
}

/** Pairs id with partnerId (breaking up any existing couples either was in), or uncouples id when partnerId is null. */
export function setPartner(id: string, partnerId: string | null) {
  const tags = tagStore.read();
  const couples = tags.couples.filter((c) => !c.includes(id) && (!partnerId || !c.includes(partnerId)));
  if (partnerId && partnerId !== id) couples.push([id, partnerId]);
  tagStore.write({ ...tags, couples });
}

/* ---------- Merged accounts ---------- */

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

/** Accounts that were merged into id. */
export function aliasesOf(tags: PlayerTags, id: string): string[] {
  return Object.keys(tags.merges ?? {}).filter((a) => resolveId(tags, a) === id);
}

/** Counts everything by mergedId as keptId's, everywhere. The kept account keeps its own tags; gaps are filled from the merged one. */
export function mergePlayers(mergedId: string, keptId: string) {
  const tags = tagStore.read();
  if (resolveId(tags, keptId) === mergedId || mergedId === keptId) return;
  const merges = { ...(tags.merges ?? {}), [mergedId]: keptId };

  const genders = { ...tags.genders };
  if (!genders[keptId] && genders[mergedId]) genders[keptId] = genders[mergedId];
  delete genders[mergedId];

  const keptCoupled = tags.couples.some((c) => c.includes(keptId));
  const couples = tags.couples
    .map((c) => (keptCoupled ? c : (c.map((x) => (x === mergedId ? keptId : x)) as [string, string])))
    .filter((c) => !c.includes(mergedId) && c[0] !== c[1]);

  tagStore.write({ genders, couples, merges });
}

export function unmergePlayer(mergedId: string) {
  const tags = tagStore.read();
  const merges = { ...(tags.merges ?? {}) };
  delete merges[mergedId];
  tagStore.write({ ...tags, merges });
}

/** The season's data with merged accounts folded into the account they were merged into. */
export function applyMerges(data: LeagueData, tags: PlayerTags): LeagueData {
  if (!Object.keys(tags.merges ?? {}).length) return data;
  const r = (id: string) => resolveId(tags, id);

  const competitors = new Map<string, { id: string; name: string }>();
  for (const c of data.competitors) {
    const id = r(c.id);
    // Prefer the kept account's own name when it's in this season.
    if (!competitors.has(id) || c.id === id) competitors.set(id, { id, name: c.name });
  }

  return {
    ...data,
    competitors: [...competitors.values()],
    submissions: data.submissions.map((s) => ({ ...s, submitterId: r(s.submitterId) })),
    votes: data.votes.map((v) => ({ ...v, voterId: r(v.voterId) })),
  };
}

export function fingerprintOf(data: LeagueData) {
  return data.rounds.map((r) => r.id).sort().join(",");
}

/** Season start date, taken from its earliest round. */
export function startedAt(season: Season) {
  return season.data.rounds[0]?.created ?? season.uploadedAt;
}

export function groupByLeague(seasons: Season[]): League[] {
  const leagues = new Map<string, Season[]>();
  for (const s of seasons) {
    const k = s.leagueName.trim().toLowerCase();
    leagues.set(k, [...(leagues.get(k) ?? []), s]);
  }
  return [...leagues.values()]
    .map((list) => {
      const seasons = [...list].sort((a, b) => startedAt(a).localeCompare(startedAt(b)));
      return { name: seasons[seasons.length - 1].leagueName, seasons };
    })
    .sort((a, b) =>
      startedAt(b.seasons[b.seasons.length - 1]).localeCompare(startedAt(a.seasons[a.seasons.length - 1])),
    );
}

export function saveSeason(input: Omit<Season, "id" | "uploadedAt" | "fingerprint">): Season {
  const season: Season = {
    ...input,
    leagueName: input.leagueName.trim(),
    seasonName: input.seasonName.trim(),
    id: crypto.randomUUID(),
    uploadedAt: new Date().toISOString(),
    fingerprint: fingerprintOf(input.data),
  };
  seasonStore.write([...seasonStore.read(), season]);
  return season;
}

export function setSeasonPopularity(id: string, popularity: NonNullable<Season["popularity"]>) {
  seasonStore.write(seasonStore.read().map((s) => (s.id === id ? { ...s, popularity } : s)));
}

export function deleteSeason(id: string) {
  seasonStore.write(seasonStore.read().filter((s) => s.id !== id));
}
