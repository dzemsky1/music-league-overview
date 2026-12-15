import { cache } from "react";
import { applyMerges } from "./merges";
import { computeOverview } from "./overview";
import type { LeagueData } from "./parse";
import type { PlayerTags } from "./store";

export type SeasonMeta = {
  leagueName: string;
  seasonName: string;
  players: number;
  rounds: number;
  /** The top three, in place order. */
  podium: { name: string; points: number }[];
};

/** What a link preview needs about a season, read on the server through get_season. null when it doesn't exist. */
export const getSeasonMeta = cache(async (id: string): Promise<SeasonMeta | null> => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/get_season`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ season_id: id }),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as { league_name: string; season_name: string; data: LeagueData; tags: PlayerTags | null }[];
    const row = rows[0];
    if (!row) return null;
    const data = applyMerges(row.data, { genders: {}, couples: [], merges: {}, ...(row.tags ?? {}) });
    const overview = computeOverview(data);
    return {
      leagueName: row.league_name,
      seasonName: row.season_name,
      players: data.competitors.length,
      rounds: data.rounds.length,
      podium: overview.race.slice(0, 3).map((r) => ({ name: r.name, points: r.final })),
    };
  } catch {
    return null;
  }
});
