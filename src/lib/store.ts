import { validSongInfo, type SongInfoMap } from "./songs";
import type { User } from "@supabase/supabase-js";
import { useEffect, useSyncExternalStore } from "react";
import type { LeagueData } from "./parse";
import { supabase, supabaseConfigured } from "./supabase";

/** One uploaded export = one season of a league. Stored in Supabase; anyone can view, the owner can edit. */
export type Season = {
  id: string;
  ownerId: string;
  leagueName: string;
  seasonName: string;
  uploadedAt: string;
  /** Sorted round IDs: identifies the same export if it's uploaded twice. */
  fingerprint: string;
  data: LeagueData;
  tags: PlayerTags;
  /** Genre, release year and popularity by Spotify URI (null = not found), looked up once for the Songs tab. */
  songInfo?: SongInfoMap;
};

export type League = { name: string; seasons: Season[] };

/* ---------- Player tags: gender, couples and merged accounts, keyed by Music League competitor ID ---------- */

export type Gender = "m" | "f";

export type PlayerTags = {
  genders: Record<string, Gender>;
  /** Each pair is [competitorId, competitorId]; a person is in at most one couple. */
  couples: [string, string][];
  /** Extra accounts folded into another: merged account ID -> kept account ID. */
  merges?: Record<string, string>;
  /** Display names chosen by the season's owner: account ID -> name. */
  names?: Record<string, string>;
};

export const EMPTY_TAGS: PlayerTags = { genders: {}, couples: [], merges: {} };

/* ---------- Auth ---------- */

type AuthState = { user: User | null; ready: boolean };
let auth: AuthState = { user: null, ready: false };
const authListeners = new Set<() => void>();
let authStarted = false;

function startAuth() {
  if (authStarted) return;
  authStarted = true;
  if (!supabaseConfigured) {
    console.warn("Supabase isn't configured; treating everyone as signed out.");
    auth = { user: null, ready: true };
    queueMicrotask(() => authListeners.forEach((l) => l()));
    return;
  }
  const sb = supabase();
  const set = (user: User | null) => {
    if (auth.ready && (user?.id ?? null) === (auth.user?.id ?? null)) return;
    mine = null;
    auth = { user, ready: true };
    authListeners.forEach((l) => l());
    notify();
  };
  sb.auth.getSession().then(({ data }) => set(data.session?.user ?? null));
  sb.auth.onAuthStateChange((_event, session) => set(session?.user ?? null));
}

/** The signed-in user: undefined while loading, null when signed out. */
export function useUser(): User | null | undefined {
  const state = useSyncExternalStore(
    (l) => {
      startAuth();
      authListeners.add(l);
      return () => authListeners.delete(l);
    },
    () => auth,
    () => null,
  );
  return state?.ready ? state.user : undefined;
}

/** Whether the signed-in user can edit this season. */
export function useCanEdit(season: Season | null | undefined) {
  const user = useUser();
  return !!season && !!user && user.id === season.ownerId;
}

/* ---------- Seasons cache ---------- */

type Row = {
  id: string;
  owner_id: string;
  league_name: string;
  season_name: string;
  fingerprint: string;
  data: LeagueData;
  tags: PlayerTags | null;
  /** Holds song info (the column predates it). */
  popularity: unknown;
  created_at: string;
};

const fromRow = (r: Row): Season => ({
  id: r.id,
  ownerId: r.owner_id,
  leagueName: r.league_name,
  seasonName: r.season_name,
  uploadedAt: r.created_at,
  fingerprint: r.fingerprint,
  data: r.data,
  tags: { ...EMPTY_TAGS, ...(r.tags ?? {}) },
  songInfo: validSongInfo(r.popularity),
});

/** id -> season (null = not found). */
const seasons = new Map<string, Season | null>();
const pending = new Set<string>();
/** The signed-in user's seasons, or null until loaded. */
let mine: Season[] | null = null;
let mineLoading = false;
let version = 0;
const listeners = new Set<() => void>();
function notify() {
  version++;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const useVersion = () => useSyncExternalStore(subscribe, () => version, () => -1);

function remember(season: Season) {
  seasons.set(season.id, season);
  if (mine) {
    mine = mine.some((s) => s.id === season.id) ? mine.map((s) => (s.id === season.id ? season : s)) : [...mine, season];
  }
  notify();
}

async function loadSeason(id: string) {
  if (pending.has(id)) return;
  pending.add(id);
  // One season by ID: the table itself only lets owners read, so no one can list every league.
  let { data, error } = await supabase().rpc("get_season", { season_id: id }).maybeSingle<Row>();
  // Until get_season exists in the database (PGRST202), read the table directly as before.
  if (error?.code === "PGRST202")
    ({ data, error } = await supabase().from("seasons").select("*").eq("id", id).maybeSingle<Row>());
  pending.delete(id);
  // A malformed ID is just "not found".
  if (error && !/invalid input syntax/i.test(error.message)) console.error(error);
  seasons.set(id, data ? fromRow(data) : null);
  notify();
}

/** One season, readable by anyone. undefined while loading, null when it doesn't exist. */
export function useSeason(id: string): Season | null | undefined {
  const v = useVersion();
  useEffect(() => {
    if (!seasons.has(id)) loadSeason(id);
  }, [id]);
  return v < 0 ? undefined : seasons.get(id);
}

/** The signed-in user's seasons: undefined while loading, [] when signed out. */
export function useMySeasons(): Season[] | undefined {
  const user = useUser();
  const v = useVersion();
  useEffect(() => {
    if (!user || mine || mineLoading) return;
    mineLoading = true;
    supabase()
      .from("seasons")
      .select("*")
      .eq("owner_id", user.id)
      .then(({ data, error }) => {
        mineLoading = false;
        if (error) console.error(error);
        mine = ((data as Row[] | null) ?? []).map(fromRow);
        mine.forEach((s) => seasons.set(s.id, s));
        notify();
      });
  }, [user, v]);
  if (user === undefined || v < 0) return undefined;
  if (user === null) return [];
  return mine ?? undefined;
}

/* ---------- Season changes (owner only; the database enforces it) ---------- */

export async function saveSeason(input: {
  leagueName: string;
  seasonName: string;
  data: LeagueData;
  tags?: PlayerTags;
  songInfo?: SongInfoMap;
}): Promise<Season> {
  const { data, error } = await supabase()
    .from("seasons")
    .insert({
      league_name: input.leagueName.trim(),
      season_name: input.seasonName.trim(),
      fingerprint: fingerprintOf(input.data),
      data: input.data,
      tags: input.tags ?? EMPTY_TAGS,
      popularity: input.songInfo ?? null,
    })
    .select("*")
    .single<Row>();
  if (error) throw error;
  const season = fromRow(data);
  remember(season);
  return season;
}

async function update(before: Season, changes: Partial<Row>, after: Season) {
  remember(after); // optimistic
  const { error } = await supabase().from("seasons").update(changes).eq("id", before.id);
  if (error) {
    remember(before);
    alert(`Couldn't save: ${error.message}`);
  }
}

/** Applies a change to a season's tags and saves it. */
export function updateTags(season: Season, change: (tags: PlayerTags) => PlayerTags) {
  const current = seasons.get(season.id) ?? season;
  const tags = change(current.tags);
  return update(current, { tags }, { ...current, tags });
}

export function setSeasonSongInfo(season: Season, songInfo: SongInfoMap) {
  const current = seasons.get(season.id) ?? season;
  return update(current, { popularity: songInfo }, { ...current, songInfo });
}

export async function deleteSeason(season: Season) {
  const { error } = await supabase().from("seasons").delete().eq("id", season.id);
  if (error) throw error;
  seasons.set(season.id, null);
  if (mine) mine = mine.filter((s) => s.id !== season.id);
  notify();
}

/** Tags from the user's other seasons, so a new season starts with returning players already tagged. */
export function carriedTags(list: Season[]): PlayerTags {
  return list.reduce<PlayerTags>(
    (acc, s) => ({
      genders: { ...s.tags.genders, ...acc.genders },
      couples: [...acc.couples, ...s.tags.couples.filter((c) => !acc.couples.some((a) => a.some((x) => c.includes(x))))],
      merges: { ...(s.tags.merges ?? {}), ...(acc.merges ?? {}) },
      names: { ...(s.tags.names ?? {}), ...(acc.names ?? {}) },
    }),
    EMPTY_TAGS,
  );
}

/** Only the tags that involve this season's players. */
export function tagsFor(data: LeagueData, tags: PlayerTags): PlayerTags {
  const ids = new Set(data.competitors.map((c) => c.id));
  const merges = Object.fromEntries(Object.entries(tags.merges ?? {}).filter(([from]) => ids.has(from)));
  const inSeason = (id: string) => ids.has(id) || Object.values(merges).includes(id);
  return {
    genders: Object.fromEntries(Object.entries(tags.genders).filter(([id]) => inSeason(id))),
    couples: tags.couples.filter((c) => c.some(inSeason)),
    merges,
    names: Object.fromEntries(Object.entries(tags.names ?? {}).filter(([id]) => inSeason(id))),
  };
}

/* ---------- Seasons saved in this browser before accounts ---------- */

const LEGACY_SEASONS = "league-wrapped:seasons";
const LEGACY_TAGS = "league-wrapped:players";
const LEGACY_DONE = "league-wrapped:imported";

type LegacySeason = { leagueName: string; seasonName: string; data: LeagueData };

/** Seasons from the old browser-only version that haven't been imported yet. */
export function legacySeasons(): LegacySeason[] {
  if (typeof localStorage === "undefined" || localStorage.getItem(LEGACY_DONE)) return [];
  try {
    return JSON.parse(localStorage.getItem(LEGACY_SEASONS) ?? "[]");
  } catch {
    return [];
  }
}

/** Copies this browser's old seasons (and their tags) into the signed-in account. */
export async function importLegacy() {
  let tags: PlayerTags = EMPTY_TAGS;
  try {
    tags = { ...EMPTY_TAGS, ...JSON.parse(localStorage.getItem(LEGACY_TAGS) ?? "{}") };
  } catch {}
  for (const s of legacySeasons()) {
    await saveSeason({
      leagueName: s.leagueName,
      seasonName: s.seasonName,
      data: s.data,
      tags: tagsFor(s.data, tags),
    });
  }
  localStorage.setItem(LEGACY_DONE, new Date().toISOString());
}

/** Hides the import offer without importing. */
export function dismissLegacy() {
  localStorage.setItem(LEGACY_DONE, "dismissed");
}

/* ---------- Tag helpers (pure) ---------- */

export function genderOf(tags: PlayerTags, id: string): Gender | null {
  return tags.genders[id] ?? null;
}

export function partnerOf(tags: PlayerTags, id: string): string | null {
  const pair = tags.couples.find((c) => c.includes(id));
  return pair ? (pair[0] === id ? pair[1] : pair[0]) : null;
}

export function withGender(tags: PlayerTags, id: string, gender: Gender | null): PlayerTags {
  const genders = { ...tags.genders };
  if (gender) genders[id] = gender;
  else delete genders[id];
  return { ...tags, genders };
}

/** Pairs id with partnerId (breaking up any existing couples either was in), or uncouples id when partnerId is null. */
export function withPartner(tags: PlayerTags, id: string, partnerId: string | null): PlayerTags {
  const couples = tags.couples.filter((c) => !c.includes(id) && (!partnerId || !c.includes(partnerId)));
  if (partnerId && partnerId !== id) couples.push([id, partnerId]);
  return { ...tags, couples };
}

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

/** Counts everything by mergedId as keptId's. The kept account keeps its own tags; gaps are filled from the merged one. */
export function withMerge(tags: PlayerTags, mergedId: string, keptId: string): PlayerTags {
  if (resolveId(tags, keptId) === mergedId || mergedId === keptId) return tags;
  const merges = { ...(tags.merges ?? {}), [mergedId]: keptId };

  const genders = { ...tags.genders };
  if (!genders[keptId] && genders[mergedId]) genders[keptId] = genders[mergedId];
  delete genders[mergedId];

  const keptCoupled = tags.couples.some((c) => c.includes(keptId));
  const couples = tags.couples
    .map((c) => (keptCoupled ? c : (c.map((x) => (x === mergedId ? keptId : x)) as [string, string])))
    .filter((c) => !c.includes(mergedId) && c[0] !== c[1]);

  return { ...tags, genders, couples, merges };
}

export function withoutMerge(tags: PlayerTags, mergedId: string): PlayerTags {
  const merges = { ...(tags.merges ?? {}) };
  delete merges[mergedId];
  return { ...tags, merges };
}

/** Sets a player's display name; an empty name goes back to their Music League name. */
export function withName(tags: PlayerTags, id: string, name: string): PlayerTags {
  const names = { ...(tags.names ?? {}) };
  if (name.trim()) names[id] = name.trim();
  else delete names[id];
  return { ...tags, names };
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

export function fingerprintOf(data: LeagueData) {
  return data.rounds.map((r) => r.id).sort().join(",");
}

/** Season start date, taken from its earliest round. */
export function startedAt(season: Pick<Season, "data" | "uploadedAt">) {
  return season.data.rounds[0]?.created ?? season.uploadedAt;
}

export function groupByLeague(list: Season[]): League[] {
  const leagues = new Map<string, Season[]>();
  for (const s of list) {
    const k = s.leagueName.trim().toLowerCase();
    leagues.set(k, [...(leagues.get(k) ?? []), s]);
  }
  return [...leagues.values()]
    .map((l) => {
      const sorted = [...l].sort((a, b) => startedAt(a).localeCompare(startedAt(b)));
      return { name: sorted[sorted.length - 1].leagueName, seasons: sorted };
    })
    .sort((a, b) =>
      startedAt(b.seasons[b.seasons.length - 1]).localeCompare(startedAt(a.seasons[a.seasons.length - 1])),
    );
}
