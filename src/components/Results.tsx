"use client";

import Link from "next/link";
import { useMemo } from "react";
import { computeCouples } from "@/lib/couples";
import { computeGender } from "@/lib/gender";
import { computeSongs, genreName } from "@/lib/songs";
import { computeOverview } from "@/lib/overview";
import { computeVotingPairs, supportFor } from "@/lib/pairs";
import { applyMerges, type Season } from "@/lib/store";
import { fmt, signed } from "./DirectionDetail";
import AwardIcon, { type AwardIconName } from "./AwardIcon";
import RaceChart from "./RaceChart";
import SeasonHeader from "./SeasonHeader";

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

type Tile = { label: string; winner: string; detail: string; locked?: boolean };

const BADGES: Record<string, AwardIconName> = {
  "Most controversial song": "controversial",
  Crickets: "crickets",
  Lukewarm: "lukewarm",
  "Downvote magnet": "downvote",
  "Early bird": "early",
  Procrastinator: "late",
  "Biggest cheaters": "couple",
  Kingmaker: "crown",
  "Biggest fan": "fan",
  "Coldest shoulder": "cold",
  "Most gender conforming": "conforming",
  "Opposites attract": "opposites",
  "Biggest hipster": "hipster",
  "Most basic": "basic",
  "Genre loyalist": "genre",
  "Old soul": "vinyl",
};

export default function Results({ season, onDelete }: { season: Season; onDelete?: () => void }) {
  const tags = season.tags;
  const data = useMemo(() => applyMerges(season.data, tags), [season.data, tags]);
  const overview = useMemo(() => computeOverview(data), [data]);
  const tiles = useMemo(() => awardTiles(season, data, tags, overview), [season, data, tags, overview]);

  const [champ, runnerUp] = overview.race;

  return (
    <main>
      <SeasonHeader season={season} />
      <div className="results-head">
        <h1>{champ ? `${champ.name} took the crown.` : "Your league, wrapped."}</h1>
        <Link href={`/seasons/${season.id}/wrapped`} className="wrapped-cta">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
            <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
          </svg>
          View Wrapped
        </Link>
      </div>
      {champ && (
        <p className="lede">
          {plural(champ.final, "point")}
          {runnerUp && champ.final > runnerUp.final && `, ${plural(champ.final - runnerUp.final, "point")} ahead of ${runnerUp.name}`}
          {runnerUp && champ.final === runnerUp.final && `, tied with ${runnerUp.name}`}. {story(overview)}
        </p>
      )}

      <section>
        <h2>The race</h2>
        <div className="chart-card">
          <div className="chart-head">
            <div>
              <p className="chart-title">Running total, round by round</p>
              <p className="sub">Top three in color.</p>
            </div>
          </div>
          <RaceChart rounds={overview.rounds} race={overview.race} />
        </div>
      </section>

      <section>
        <h2>Awards</h2>
        <div className="award-grid">
          {tiles.map((t) => (
            <div key={t.label} className={`award-tile${t.locked ? " locked" : ""}`}>
              <span className="award-badge" aria-hidden>
                <AwardIcon name={t.locked ? "locked" : (BADGES[t.label] ?? "trophy")} />
              </span>
              <span className="tile-label">{t.label}</span>
              <span className="award-winner">{t.winner}</span>
              <span className="sub wrap">{t.detail}</span>
            </div>
          ))}
        </div>
      </section>

      {onDelete && (
        <div className="footer">
          <button className="button ghost danger" onClick={onDelete}>Delete this season</button>
        </div>
      )}
    </main>
  );
}

function story(o: ReturnType<typeof computeOverview>) {
  if (o.wireToWire) return `${o.wireToWire} led from start to finish.`;
  if (o.leadChanges === 0) return "";
  return `The lead changed hands ${o.leadChanges === 1 ? "once" : `${o.leadChanges} times`}.`;
}

function awardTiles(
  season: Season,
  data: Season["data"],
  tags: Parameters<typeof computeCouples>[1],
  o: ReturnType<typeof computeOverview>,
): Tile[] {
  const tiles: Tile[] = [];

  // Season awards, only on this page.
  if (o.controversial) {
    const c = o.controversial;
    tiles.push({
      label: "Most controversial song",
      winner: shortTitle(c.title),
      detail: `${c.submitter}'s pick. +${c.up} up, −${c.down} down.`,
    });
  }
  if (o.crickets) {
    const c = o.crickets;
    tiles.push({
      label: "Crickets",
      winner: c.name,
      detail: `Got 0 points from a voter ${plural(c.zeros, "time")}, out of ${c.chances} chances.`,
    });
  }
  if (o.lukewarm) {
    tiles.push({
      label: "Lukewarm",
      winner: o.lukewarm.name,
      detail: `Got a single point ${plural(o.lukewarm.ones, "time")}. Liked, never loved.`,
    });
  }
  if (o.downvoteMagnet) {
    tiles.push({
      label: "Downvote magnet",
      winner: o.downvoteMagnet.name,
      detail: `Took ${plural(o.downvoteMagnet.points, "downvote point")} this season.`,
    });
  }
  if (o.earlyBird) {
    const t = o.earlyBird;
    tiles.push({
      label: "Early bird",
      winner: t.name,
      detail: t.firsts ? `First to submit in ${t.firsts} of ${plural(t.rounds, "round")}.` : "Usually one of the first to submit.",
    });
  }
  if (o.procrastinator) {
    const t = o.procrastinator;
    tiles.push({
      label: "Procrastinator",
      winner: t.name,
      detail: t.lasts ? `Last to submit in ${t.lasts} of ${plural(t.rounds, "round")}.` : "Usually one of the last to submit.",
    });
  }
  // One headline from each tab.
  const couple = computeCouples(data, tags)[0];
  tiles.push(
    couple
      ? { label: "Biggest cheaters", winner: couple.names.join(" & "), detail: `${couple.verdict}. ${signed(couple.totalExcess)} extra points.` }
      : { label: "Biggest cheaters", winner: "Locked", detail: "Tag couples to unlock.", locked: true },
  );

  const pairs = computeVotingPairs(data, tags);
  const oneWay = pairs.oneWay;
  const champ = o.race[0];
  const kingmaker = champ ? supportFor(pairs, champ.id)[0] : undefined;
  if (champ && kingmaker && kingmaker.given > 0) {
    tiles.push({
      label: "Kingmaker",
      winner: kingmaker.voterName,
      detail: `Gave ${champ.name} ${plural(kingmaker.given, "point")}, more than anyone else did.`,
    });
  }
  const fan = [...oneWay].sort((a, b) => b.given - a.given || b.excess - a.excess)[0];
  if (fan) {
    tiles.push({
      label: "Biggest fan",
      winner: `${fan.voterName} → ${fan.partnerName}`,
      detail: `Gave them ${plural(fan.given, "point")} over the season.`,
    });
  }
  // Fewest points one player gave another; among ties, the snub furthest below what everyone else gave.
  const cold = [...oneWay].sort((a, b) => a.given - b.given || a.excess - b.excess)[0];
  if (cold && cold !== fan) {
    tiles.push({
      label: "Coldest shoulder",
      winner: `${cold.voterName} → ${cold.partnerName}`,
      detail: `Gave them ${plural(cold.given, "point")} over ${plural(cold.rounds, "round")}. Everyone else averaged ${fmt(cold.expected)}.`,
    });
  }

  const gender = computeGender(data, tags);
  if (gender.average.m.players && gender.average.f.players) {
    const conf = gender.mostConforming[0];
    const opp = gender.oppositesAttract[0];
    const songs = (g: "m" | "f") => (g === "m" ? "men's" : "women's");
    if (conf) tiles.push({ label: "Most gender conforming", winner: conf.name, detail: `${Math.round(conf.sameShare * 100)}% of points to ${songs(conf.gender)} songs.` });
    if (opp) tiles.push({ label: "Opposites attract", winner: opp.name, detail: `${Math.round((1 - opp.sameShare) * 100)}% of points to ${songs(opp.gender === "m" ? "f" : "m")} songs.` });
  } else {
    tiles.push({ label: "Gender awards", winner: "Locked", detail: "Tag genders to unlock.", locked: true });
  }

  if (season.songInfo) {
    const st = computeSongs(data, season.songInfo);
    if (st.loyalist) tiles.push({ label: "Genre loyalist", winner: st.loyalist.name, detail: `${Math.round(st.loyalist.topShare * 100)}% of their songs were ${genreName(st.loyalist.topGenre)}.` });
    if (st.oldSoul) tiles.push({ label: "Old soul", winner: st.oldSoul.name, detail: `Their typical song came out in ${st.oldSoul.era}.` });
    if (st.hipster) tiles.push({ label: "Biggest hipster", winner: st.hipster.name, detail: `Lowest average song popularity: ${Math.round(st.hipster.popularity / 10000)} out of 100.` });
    if (st.basic) tiles.push({ label: "Most basic", winner: st.basic.name, detail: `Highest average song popularity: ${Math.round(st.basic.popularity / 10000)} out of 100.` });
  } else {
    tiles.push({ label: "Song awards", winner: "Locked", detail: "Look up songs on the Songs tab to unlock.", locked: true });
  }

  return tiles;
}

/** Drops " - From ...", " - Remastered" and similar suffixes so titles fit on a card. */
function shortTitle(title: string) {
  return title.replace(/\s+-\s+.*$/, "").replace(/\s*\((feat|with|from)[^)]*\)/i, "").trim() || title;
}
