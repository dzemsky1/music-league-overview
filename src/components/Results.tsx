"use client";

import { useMemo } from "react";
import { computeCouples } from "@/lib/couples";
import { computeSongs, genreName } from "@/lib/songs";
import { computeOverview, timingLine } from "@/lib/overview";
import { computeVotingPairs, supportFor } from "@/lib/pairs";
import { computeTastePairs } from "@/lib/profile";
import { computeStats } from "@/lib/stats";
import { applyMerges, type Season } from "@/lib/store";
import { fmt, signed } from "./DirectionDetail";
import AwardIcon, { AWARDS } from "./AwardIcon";
import RaceChart from "./RaceChart";
import SeasonHeader from "./SeasonHeader";

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

type Tile = { label: string; winner: string; detail: string; locked?: boolean };


export default function Results({ season, onDelete }: { season: Season; onDelete?: () => void }) {
  const tags = season.tags;
  const data = useMemo(() => applyMerges(season.data, tags), [season.data, tags]);
  const overview = useMemo(() => computeOverview(data), [data]);
  const tiles = useMemo(() => awardTiles(season, data, tags, overview), [season, data, tags, overview]);

  const champ = overview.race[0];

  return (
    <main>
      <SeasonHeader season={season} />
      <h1>{champ ? `${champ.name} took the crown.` : "Your league, wrapped."}</h1>
      {champ && story(overview) && <p className="lede">{story(overview)}</p>}

      <section>
        <h2>The race</h2>
        <div className="chart-card">
          <div className="chart-head">
            <div>
              <p className="chart-title">Running total, round by round</p>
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
              <span className={`award-badge tone-${AWARDS[t.label]?.tone ?? "grape"}`} aria-hidden>
                <AwardIcon name={t.locked ? "locked" : (AWARDS[t.label]?.icon ?? "trophy")} />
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

export function awardTiles(
  season: Season,
  data: Season["data"],
  tags: Parameters<typeof computeCouples>[1],
  o: ReturnType<typeof computeOverview>,
): Tile[] {
  const tiles: Tile[] = [];

  // The season's best song; ties go to the song more people voted for.
  const best = [...computeStats(data).ranked].sort((a, b) => b.points - a.points || b.voters - a.voters);
  if (best[0] && best[0].points > 0) {
    const tied = best.filter((s) => s.points === best[0].points).length > 1;
    tiles.push({
      label: "Song of the season",
      winner: shortTitle(best[0].title),
      detail: `${best[0].submitter}'s pick. ${plural(best[0].points, "point")}${tied ? ", tied for the most" : ""}.`,
    });
  }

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
      detail: timingLine(t, "first"),
    });
  }
  if (o.procrastinator) {
    const t = o.procrastinator;
    tiles.push({
      label: "Procrastinator",
      winner: t.name,
      detail: timingLine(t, "last"),
    });
  }
  // One headline from each tab.
  const couples = computeCouples(data, tags);
  const couple = couples[0];
  tiles.push(
    couple
      ? { label: "Biggest cheaters", winner: couple.names.join(" & "), detail: `${signed(couple.totalExcess)} extra points to each other.` }
      : { label: "Biggest cheaters", winner: "Locked", detail: "Tag couples to unlock.", locked: true },
  );
  // Needs two couples, so it's never the same couple as the cheaters.
  if (couples.length >= 2) {
    const honest = couples[couples.length - 1];
    tiles.push({
      label: "Most honest couple",
      winner: honest.names.join(" & "),
      detail: `${signed(honest.totalExcess)} extra points to each other.`,
    });
  }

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
  const mutual = [...pairs.mutual].sort((a, b) => b.given - a.given || b.excess - a.excess)[0];
  if (mutual) {
    tiles.push({
      label: "Mutual admiration society",
      winner: mutual.names.join(" & "),
      detail: `${plural(mutual.given, "point")} back and forth.`,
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

  const taste = computeTastePairs(data);
  if (taste.length >= 2) {
    const twins = taste[0];
    const opposites = taste[taste.length - 1];
    tiles.push({ label: "Taste twins", winner: twins.names.join(" & "), detail: `${twins.match}% taste match. They vote alike.` });
    tiles.push({ label: "Polar opposites", winner: opposites.names.join(" & "), detail: `${opposites.match}% taste match. Their ballots rarely agree.` });
  }

  if (season.songInfo) {
    const st = computeSongs(data, season.songInfo);
    if (st.loyalist) tiles.push({ label: "Genre loyalist", winner: st.loyalist.name, detail: `${Math.round(st.loyalist.topShare * 100)}% of their songs were ${genreName(st.loyalist.topGenre)}.` });
    if (st.hopper) tiles.push({ label: "Genre hopper", winner: st.hopper.name, detail: `${st.hopper.genres.size} genres in ${st.hopper.songs.length} songs.` });
    if (st.oldSoul) tiles.push({ label: "Old soul", winner: st.oldSoul.name, detail: `Their typical song came out in ${st.oldSoul.era}.` });
    if (st.hipster) tiles.push({ label: "Biggest hipster", winner: st.hipster.name, detail: `Lowest average song popularity: ${Math.round(st.hipster.popularity / 10000)} out of 100.` });
    if (st.basic) tiles.push({ label: "Basic Bitch", winner: st.basic.name, detail: `Highest average song popularity: ${Math.round(st.basic.popularity / 10000)} out of 100.` });
  } else {
    tiles.push({ label: "Song awards", winner: "Locked", detail: "Look up songs on the Songs tab to unlock.", locked: true });
  }

  return tiles.sort((a, b) => rank(a.label) - rank(b.label));
}

/**
 * Awards grouped so related ones sit side by side, most interesting groups first:
 * headliners, couples, who loves whom, taste, how songs landed, the music itself, then timing.
 */
const ORDER = [
  "Song of the season",
  "Kingmaker",
  "Biggest cheaters",
  "Most honest couple",
  "Biggest fan",
  "Mutual admiration society",
  "Coldest shoulder",
  "Taste twins",
  "Polar opposites",
  "Most controversial song",
  "Downvote magnet",
  "Lukewarm",
  "Crickets",
  "Biggest hipster",
  "Basic Bitch",
  "Genre loyalist",
  "Genre hopper",
  "Old soul",
  "Song awards",
  "Early bird",
  "Procrastinator",
];
const rank = (label: string) => (ORDER.indexOf(label) + 1 || ORDER.length + 1);

/** Drops " - From ...", " - Remastered" and similar suffixes so titles fit on a card. */
function shortTitle(title: string) {
  return title.replace(/\s+-\s+.*$/, "").replace(/\s*\((feat|with|from)[^)]*\)/i, "").trim() || title;
}
