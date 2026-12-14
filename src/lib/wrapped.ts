import type { AwardIconName } from "@/components/AwardIcon";
import type { CoupleMood } from "@/components/CoupleInBed";
import type { Fx, Layout } from "@/components/WrappedFx";
import { computeCouples } from "./couples";
import { computeGender } from "./gender";
import { computeSongs, genreName, UNKNOWN_GENRE } from "./songs";
import { computeOverview } from "./overview";
import { computeVotingPairs, supportFor } from "./pairs";
import { applyMerges, type PlayerTags, type Season } from "./store";

/** Background palette for a slide. Each section gets its own. */
export type Theme =
  | "grape" | "sunset" | "lagoon" | "candy" | "night" | "lemon" | "inferno"
  | "gold" | "frost" | "meadow" | "dawn" | "storm";

export type ListRow = { name: string; value: string; note?: string };

export type Slide =
  | { kind: "cover"; theme: Theme; eyebrow: string; title: string }
  | {
      kind: "section";
      theme: Theme;
      icon: AwardIconName;
      eyebrow: string;
      title: string;
      line: string;
      art?: CoupleMood;
      /** Draws the season's race chart in place of the icon. */
      race?: { totals: number[]; place: number }[];
    }
  | {
      kind: "reveal";
      theme: Theme;
      icon?: AwardIconName;
      art?: CoupleMood;
      /** The slide's own little animated scene. */
      fx?: Fx;
      layout?: Layout;
      eyebrow: string;
      headline: string;
      detail: string;
    }
  | { kind: "number"; theme: Theme; eyebrow: string; value: string; unit: string; detail: string }
  | {
      kind: "versus";
      theme: Theme;
      eyebrow: string;
      title: string;
      sides: [{ label: string; value: number; display: string }, { label: string; value: number; display: string }];
      detail: string;
    }
  | { kind: "list"; theme: Theme; eyebrow: string; title: string; rows: ListRow[] }
  | { kind: "pairs"; theme: Theme; eyebrow: string; title: string; top: ListRow[]; bottom: ListRow[] }
  | { kind: "outro"; theme: Theme; podium: { name: string; points: number }[] };

const plural = (n: number, word: string) => `${n} ${Math.abs(n) === 1 ? word : `${word}s`}`;
const signed = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(Math.round(n * 10) / 10)}`;
const people = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const one = (n: number) => (Math.round(n * 10) / 10).toString();
const pct = (x: number) => `${Math.round(x * 100)}%`;
const short = (title: string) => title.replace(/\s+-\s+.*$/, "").replace(/\s*\((feat|with|from)[^)]*\)/i, "").trim() || title;

/** The season as a click-through story, section by section. Sections without data are skipped. */
export function buildWrapped(season: Season, tags: PlayerTags): Slide[] {
  const data = applyMerges(season.data, tags);
  const o = computeOverview(data);
  const slides: Slide[] = [];
  // Parts are numbered in the order they appear, so a skipped section leaves no gap.
  const PARTS = ["one", "two", "three", "four", "five", "six", "seven", "eight"];
  let part = 0;
  const nextPart = () => `Part ${PARTS[part++] ?? part}`;

  /* ---- Intro ---- */
  slides.push({ kind: "cover", theme: "grape", eyebrow: `${season.leagueName} · ${season.seasonName}`, title: "Your season, wrapped." });

  /* ---- The race ---- */
  const [champ, second] = o.race;
  if (champ) {
    slides.push({
      kind: "section",
      theme: "sunset",
      icon: "trophy",
      eyebrow: nextPart(),
      title: "The race",
      line: `${plural(o.rounds.length, "round")}. ${o.leadChanges ? `${plural(o.leadChanges, "lead change")}.` : ""} Somebody had to win.`.replace(".  ", ". "),
      race: o.race.map((r) => ({ totals: r.totals, place: r.place })),
    });
    const margin = second ? champ.final - second.final : 0;
    slides.push({
      kind: "reveal",
      theme: "gold",
      icon: "trophy",
      fx: "confetti",
      eyebrow: "Your champion",
      headline: champ.name,
      detail: `${plural(champ.final, "point")}${
        second ? (margin > 0 ? `, ${plural(margin, "point")} ahead of ${second.name}.` : `, tied with ${second.name}.`) : "."
      } ${o.wireToWire ? "Led from start to finish." : o.leadChanges ? `The lead changed hands ${plural(o.leadChanges, "time")}.` : ""}`.trim(),
    });
    // How the champion got there: who carried them, who didn't, and every vote.
    const support = supportFor(computeVotingPairs(data, tags), champ.id);
    const kingmaker = support[0];
    const critic = support.length > 1 ? support[support.length - 1] : undefined;
    if (kingmaker) {
      slides.push({
        kind: "section",
        theme: "lemon",
        icon: "crown",
        eyebrow: "Every champion has a backer",
        title: `How did ${champ.name} get here?`,
        line: "Let's follow the points.",
      });
      slides.push({
        kind: "reveal",
        theme: "lemon",
        icon: "crown",
        fx: "crown",
        eyebrow: "Their number one supporter. The kingmaker:",
        headline: kingmaker.voterName,
        detail: `Gave ${champ.name} ${plural(kingmaker.given, "point")} this season. ${
          kingmaker.given > 0 ? `That's ${pct(kingmaker.given / Math.max(1, champ.final))} of their total.` : ""
        }`.trim(),
      });
    }
    if (critic && critic.given < (kingmaker?.given ?? 0)) {
      slides.push({
        kind: "reveal",
        theme: "frost",
        icon: "cold",
        fx: "frost",
        eyebrow: `But not everyone was so fond of ${champ.name}…`,
        headline: critic.voterName,
        detail: critic.given > 0 ? `Gave them just ${plural(critic.given, "point")} all season.` : "Didn't give them a single point all season.",
      });
    }
    if (support.length > 1) {
      slides.push({
        kind: "list",
        theme: "sunset",
        eyebrow: `Every vote for ${champ.name}`,
        title: "Where the points came from",
        rows: support.map((d) => ({ name: d.voterName, value: plural(d.given, "pt") })),
      });
    }
  }

  /* ---- Voting pairs ---- */
  const pairs = computeVotingPairs(data, tags);
  const fan = [...pairs.oneWay].sort((a, b) => b.given - a.given || b.excess - a.excess)[0];
  if (fan) {
    slides.push({
      kind: "section",
      theme: "lemon",
      icon: "fan",
      eyebrow: nextPart(),
      title: "Who's got a crush?",
      line: "Every ballot leaves a trail. Here's where the points really went.",
    });
    slides.push({
      kind: "reveal",
      theme: "candy",
      icon: "fan",
      fx: "hearts",
      eyebrow: "Biggest fan",
      headline: `${fan.voterName} → ${fan.partnerName}`,
      detail: `${plural(fan.given, "point")} over the season. Somebody's a fan.`,
    });
    const mutual = [...pairs.mutual].sort((a, b) => b.given - a.given || b.excess - a.excess)[0];
    if (mutual) {
      slides.push({
        kind: "reveal",
        theme: "grape",
        icon: "couple",
        fx: "pingpong",
        eyebrow: "Mutual admiration society",
        headline: mutual.names.join(" & "),
        detail: `${plural(mutual.given, "point")} back and forth.`,
      });
    }
    const cold = [...pairs.oneWay].sort((a, b) => a.given - b.given || a.excess - b.excess)[0];
    if (cold && cold !== fan) {
      slides.push({
        kind: "reveal",
        theme: "lagoon",
        icon: "cold",
        fx: "wind",
        eyebrow: "Coldest shoulder",
        headline: `${cold.voterName} → ${cold.partnerName}`,
        detail: `${plural(cold.given, "point")} in ${plural(cold.rounds, "round")}. Everyone else gave them ${one(cold.expected)} a round.`,
      });
    }
    // Pairs by points traded both ways: the tightest bonds and the frostiest.
    const ranked = [...pairs.mutual].sort((a, b) => b.given - a.given || b.excess - a.excess);
    if (ranked.length >= 4) {
      const row = (m: (typeof ranked)[number]) => ({ name: m.names.join(" & "), value: plural(m.given, "pt") });
      const n = Math.min(3, Math.floor(ranked.length / 2));
      slides.push({
        kind: "pairs",
        theme: "sunset",
        eyebrow: "Points traded, both ways",
        title: "Top pairs",
        top: ranked.slice(0, n).map(row),
        bottom: ranked.slice(-n).reverse().map(row),
      });
    }
  }

  /* ---- Couples cheating ---- */
  const couples = computeCouples(data, tags);
  if (couples.length) {
    slides.push({
      kind: "section",
      theme: "candy",
      icon: "couple",
      art: "sweet",
      eyebrow: nextPart(),
      title: "Let's talk about the couples",
      line: "Did anyone vote for their partner a little too much? We checked every ballot.",
    });
    const honest = couples[couples.length - 1];
    const cheaters = couples[0];
    if (couples.length > 1) {
      slides.push({
        kind: "reveal",
        theme: "lagoon",
        art: "angel",
        fx: "sparkle",
        eyebrow: "Most honest couple",
        headline: honest.names.join(" & "),
        detail: `${signed(honest.totalExcess)} extra points to each other. Angels. ${honest.verdict}.`,
      });
    }
    slides.push({
      kind: "section",
      theme: "inferno",
      icon: "couple",
      art: "devil",
      eyebrow: couples.length > 1 ? "But then…" : "Meanwhile…",
      title: "One couple wasn't so innocent.",
      line: "Late nights. Loud music. Suspiciously generous ballots.",
    });
    slides.push({
      kind: "reveal",
      theme: "inferno",
      icon: "couple",
      art: "devil",
      fx: "embers",
      eyebrow: "The biggest cheaters",
      headline: cheaters.names.join(" & "),
      detail: `${signed(cheaters.totalExcess)} extra points to each other, beyond what their songs earned. Verdict: ${cheaters.verdict.toLowerCase()}.`,
    });
    if (couples.length > 1) {
      slides.push({
        kind: "list",
        theme: "candy",
        eyebrow: "The cheating couples index",
        title: "Every couple, ranked",
        rows: couples.map((c) => ({ name: c.names.join(" & "), value: signed(c.totalExcess), note: c.verdict })),
      });
    }
  }

  /* ---- Gender ---- */
  const gender = computeGender(data, tags);
  if (gender.average.m.players && gender.average.f.players) {
    slides.push({
      kind: "section",
      theme: "night",
      icon: "conforming",
      eyebrow: nextPart(),
      title: "Battle of the sexes",
      line: "Men vs. women. Who scored more, and who stuck with their own?",
    });
    const m = gender.average.m.perRound;
    const f = gender.average.f.perRound;
    slides.push({
      kind: "versus",
      theme: "night",
      eyebrow: "Points per round",
      title: Math.abs(m - f) < 0.05 ? "Dead even." : m > f ? "The men outscored the women." : "The women outscored the men.",
      sides: [
        { label: "The average woman", value: f, display: one(f) },
        { label: "The average man", value: m, display: one(m) },
      ],
      detail: `Per song, across ${people(gender.average.f.players, "woman", "women")} and ${people(gender.average.m.players, "man", "men")}.`,
    });
    const loyal = (g: "m" | "f") => gender.loyalty.find((l) => l.gender === g);
    const lf = loyal("f");
    const lm = loyal("m");
    if (lf && lm) {
      slides.push({
        kind: "versus",
        theme: "night",
        eyebrow: "Sticking with your own",
        title: loyaltyTitle(lf.sameShare - lf.blindShare, lm.sameShare - lm.blindShare),
        sides: [
          { label: "Women → women's songs", value: lf.sameShare, display: pct(lf.sameShare) },
          { label: "Men → men's songs", value: lm.sameShare, display: pct(lm.sameShare) },
        ],
        detail: `Voting blind, you'd expect about ${pct(lf.blindShare)} and ${pct(lm.blindShare)}.`,
      });
    }
    const conf = gender.mostConforming[0];
    const opp = gender.oppositesAttract[0];
    const songs = (g: "m" | "f") => (g === "m" ? "men's" : "women's");
    if (conf) {
      slides.push({
        kind: "reveal",
        theme: "night",
        icon: "conforming",
        fx: "rings",
        eyebrow: "Most gender conforming",
        headline: conf.name,
        detail: `${pct(conf.sameShare)} of their points went to ${songs(conf.gender)} songs.`,
      });
    }
    if (opp) {
      slides.push({
        kind: "reveal",
        theme: "candy",
        icon: "opposites",
        fx: "rings",
        eyebrow: "Opposites attract",
        headline: opp.name,
        detail: `${pct(1 - opp.sameShare)} of their points went to ${songs(opp.gender === "m" ? "f" : "m")} songs.`,
      });
    }
  }

  /* ---- Superlatives ---- */
  const superlatives: Slide[] = [];
  if (o.controversial) {
    const c = o.controversial;
    superlatives.push({
      kind: "reveal",
      theme: "storm",
      icon: "controversial",
      fx: "lightning",
      eyebrow: "Most controversial song",
      headline: short(c.title),
      detail: `${c.submitter}'s pick. +${c.up} up, −${c.down} down. You loved it or you didn't.`,
    });
  }
  if (o.downvoteMagnet) {
    superlatives.push({
      kind: "reveal",
      theme: "night",
      icon: "downvote",
      fx: "downpour",
      eyebrow: "Downvote magnet",
      headline: o.downvoteMagnet.name,
      detail: `Took ${plural(o.downvoteMagnet.points, "downvote point")}. Haters gonna hate.`,
    });
  }
  if (o.crickets) {
    superlatives.push({
      kind: "reveal",
      theme: "meadow",
      icon: "crickets",
      fx: "chirp",
      eyebrow: "Crickets",
      headline: o.crickets.name,
      detail: `Got zero points from a voter ${plural(o.crickets.zeros, "time")}. *chirp chirp*`,
    });
  }
  if (o.lukewarm) {
    superlatives.push({
      kind: "reveal",
      theme: "lemon",
      icon: "lukewarm",
      fx: "plusone",
      eyebrow: "Lukewarm",
      headline: o.lukewarm.name,
      detail: `Got a single point ${plural(o.lukewarm.ones, "time")}. Liked, never loved.`,
    });
  }
  if (o.earlyBird) {
    superlatives.push({
      kind: "reveal",
      theme: "dawn",
      icon: "early",
      fx: "sunrise",
      eyebrow: "Early bird",
      headline: o.earlyBird.name,
      detail: o.earlyBird.firsts ? `First to submit in ${o.earlyBird.firsts} of ${plural(o.earlyBird.rounds, "round")}.` : "Always one of the first in.",
    });
  }
  if (o.procrastinator) {
    superlatives.push({
      kind: "reveal",
      theme: "night",
      icon: "late",
      fx: "zzz",
      eyebrow: "Procrastinator",
      headline: o.procrastinator.name,
      detail: o.procrastinator.lasts
        ? `Last to submit in ${o.procrastinator.lasts} of ${plural(o.procrastinator.rounds, "round")}. Deadlines are a suggestion.`
        : "Always cutting it close.",
    });
  }
  if (superlatives.length) {
    slides.push({
      kind: "section",
      theme: "grape",
      icon: "trophy",
      eyebrow: nextPart(),
      title: "Superlatives",
      line: "A few more honors. Some of them are compliments.",
    });
    slides.push(...superlatives);
  }

  /* ---- Your sound: genres, eras, hipsters ---- */
  if (season.songInfo) {
    const st = computeSongs(data, season.songInfo);
    const top = st.genres.find((g) => g.genre !== UNKNOWN_GENRE);
    if (top) {
      slides.push({
        kind: "section",
        theme: "lagoon",
        icon: "genre",
        eyebrow: nextPart(),
        title: "Your sound",
        line: "Genres, eras, deep cuts and hits. Here's what this league actually listens to.",
      });
      slides.push({
        kind: "number",
        theme: "candy",
        eyebrow: "This league's genre",
        value: `${Math.round(top.share * 100)}%`,
        unit: `of songs were ${genreName(top.genre)}`,
        detail: st.genres.length > 2 ? `Then ${st.genres.filter((g) => g !== top && g.genre !== UNKNOWN_GENRE).slice(0, 2).map((g) => genreName(g.genre)).join(" and ")}.` : "",
      });
      if (st.bestGenre) {
        slides.push({
          kind: "reveal",
          theme: "sunset",
          icon: "genre",
          fx: "sparkle",
          eyebrow: "What actually scored",
          headline: genreName(st.bestGenre.genre),
          detail: `${one(st.bestGenre.avgPoints)} points per song. The average song got ${one(st.avgPoints)}.`,
        });
      }
      if (st.loyalist) {
        slides.push({
          kind: "reveal",
          theme: "grape",
          icon: "genre",
          fx: "rings",
          eyebrow: "Genre loyalist",
          headline: st.loyalist.name,
          detail: `${Math.round(st.loyalist.topShare * 100)}% of their songs were ${genreName(st.loyalist.topGenre)}. They know what they like.`,
        });
      }
      if (st.oldSoul) {
        slides.push({
          kind: "reveal",
          theme: "gold",
          icon: "vinyl",
          fx: "vinyl",
          eyebrow: "Old soul",
          headline: st.oldSoul.name,
          detail: `Their typical song came out in ${st.oldSoul.era}. They don't make 'em like they used to.`,
        });
      }
      if (st.hipster) {
        slides.push({
          kind: "reveal",
          theme: "night",
          icon: "hipster",
          fx: "zzz",
          eyebrow: "Biggest hipster",
          headline: st.hipster.name,
          detail: "The deepest cuts in the league. You probably haven't heard of them.",
        });
      }
      if (st.basic) {
        slides.push({
          kind: "reveal",
          theme: "lemon",
          icon: "basic",
          fx: "radio",
          eyebrow: "Most basic",
          headline: st.basic.name,
          detail: "The biggest hits in the league. Pumpkin spice energy.",
        });
      }
    }
  }

  /* ---- Outro ---- */
  slides.push({ kind: "outro", theme: "grape", podium: o.race.slice(0, 3).map((r) => ({ name: r.name, points: r.final })) });
  return slides;
}

/** Compares how far each group leaned toward its own gender beyond what chance would give. */
function loyaltyTitle(women: number, men: number) {
  const leans = (lift: number) => lift > 0.03;
  if (leans(women) && leans(men)) return women > men ? "Both stuck together. The women more so." : "Both stuck together. The men more so.";
  if (leans(women)) return "The women stuck together.";
  if (leans(men)) return "The men stuck together.";
  return "Nobody played favorites.";
}
