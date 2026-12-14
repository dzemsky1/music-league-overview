import type { AwardIconName } from "@/components/AwardIcon";
import type { CoupleMood } from "@/components/CoupleInBed";
import type { DuoKind } from "@/components/TasteDuo";
import type { Fx, Layout } from "@/components/WrappedFx";
import { computeCouples } from "./couples";
import { computeSongs, genreName, UNKNOWN_GENRE, type Song, type SongInfoMap } from "./songs";
import { computeOverview, timingLine } from "./overview";
import { computeVotingPairs, supportFor } from "./pairs";
import { computeTastePairs } from "./profile";
import { computeStats } from "./stats";
import { applyMerges, type PlayerTags, type Season } from "./store";

/** Background palette for a slide. Each section gets its own. */
export type Theme =
  | "grape" | "sunset" | "lagoon" | "candy" | "night" | "lemon" | "inferno"
  | "gold" | "frost" | "meadow" | "dawn" | "storm" | "heaven" | "studio";

export type ListRow = { name: string; value: string; note?: string };

export type Slide = (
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
      /** A spinning record with these genres popping out around it. */
      record?: string[];
    }
  | {
      kind: "reveal";
      theme: Theme;
      icon?: AwardIconName;
      art?: CoupleMood;
      /** Two players drawn together, for the taste slides. */
      duo?: { kind: DuoKind; names: [string, string] };
      /** The slide's own little animated scene. */
      fx?: Fx;
      layout?: Layout;
      eyebrow: string;
      headline: string;
      detail: string;
    }
  | {
      kind: "number";
      theme: Theme;
      eyebrow: string;
      value: string;
      unit: string;
      detail: string;
      /** A stacked bar of shares (0–1) under the number, biggest first. */
      mix?: { label: string; share: number }[];
    }
  | {
      kind: "versus";
      theme: Theme;
      eyebrow: string;
      title: string;
      sides: [{ label: string; value: number; display: string }, { label: string; value: number; display: string }];
      detail: string;
    }
  | { kind: "list"; theme: Theme; eyebrow: string; title: string; rows: ListRow[]; fx?: Fx }
  | { kind: "pairs"; theme: Theme; eyebrow: string; title: string; top: ListRow[]; bottom: ListRow[]; labels?: [string, string] }
  | {
      kind: "outro";
      theme: Theme;
      season: string;
      /** The season in numbers, e.g. "12 rounds", "120 songs". */
      stats: string[];
      podium: { name: string; points: number }[];
    }
) & {
  /** A bouncing equalizer along the bottom. Slides in a row that share it keep it playing between them. */
  eq?: boolean;
  /** The league song that plays under this slide. */
  song?: SlideSong;
};

export type SlideSong = { deezerId: string; title: string; artists: string; submitter: string };

const plural = (n: number, word: string) => `${n} ${Math.abs(n) === 1 ? word : `${word}s`}`;
const signed = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(Math.round(n * 10) / 10)}`;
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
        detail: `${plural(mutual.given, "point")} back and forth. Get a room.`,
      });
    }
    const cold = [...pairs.oneWay].sort((a, b) => a.given - b.given || a.excess - b.excess)[0];
    if (cold && cold !== fan) {
      slides.push({
        kind: "reveal",
        theme: "frost",
        icon: "cold",
        fx: "frost",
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

    // Taste: how alike two players voted on everyone else's songs.
    const taste = computeTastePairs(data);
    if (taste.length >= 2) {
      const twins = taste[0];
      const opposites = taste[taste.length - 1];
      slides.push({
        kind: "reveal",
        theme: "lagoon",
        icon: "locked",
        duo: { kind: "twins", names: twins.names },
        eyebrow: "Taste twins",
        headline: twins.names.join(" & "),
        detail: `${twins.match}% taste match. Same ballot, different names.`,
      });
      slides.push({
        kind: "reveal",
        theme: "storm",
        icon: "opposites",
        duo: { kind: "opposites", names: opposites.names },
        eyebrow: "Polar opposites",
        headline: opposites.names.join(" & "),
        detail: `${opposites.match}% taste match. Their ballots rarely agreed.`,
      });
      if (taste.length >= 6) {
        // Nobody appears twice within a list, unless there aren't enough people to go around.
        const pick = (list: typeof taste) => {
          const used = new Set<string>();
          const out: typeof taste = [];
          for (const t of list) if (out.length < 3 && !t.ids.some((id) => used.has(id))) { out.push(t); t.ids.forEach((id) => used.add(id)); }
          for (const t of list) if (out.length < 3 && !out.includes(t)) out.push(t);
          return out;
        };
        const top = pick(taste);
        const bottom = pick([...taste].reverse().filter((t) => !top.includes(t))).sort((a, b) => a.match - b.match);
        const row = (t: (typeof taste)[number]) => ({ name: t.names.join(" & "), value: `${t.match}%` });
        slides.push({
          kind: "pairs",
          theme: "lagoon",
          eyebrow: "Taste match",
          title: "Most and least alike",
          labels: ["Same wavelength", "Different planets"],
          top: top.map(row),
          bottom: bottom.map(row),
        });
      }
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
        theme: "heaven",
        art: "angel",
        fx: "heaven",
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
      detail: `${signed(cheaters.totalExcess)} extra points to each other. I'm sure you just have similar taste… I'm sure…`,
    });
    if (couples.length > 1) {
      slides.push({
        kind: "list",
        theme: "inferno",
        fx: "embers",
        eyebrow: "The cheating couples index",
        title: "Every couple, ranked",
        rows: couples.map((c) => ({ name: c.names.join(" & "), value: signed(c.totalExcess), note: c.verdict })),
      });
    }
  }

  /* ---- Your sound: the best songs, then genres and hipsters ---- */
  const ranked = [...computeStats(data).ranked].sort((a, b) => b.points - a.points || b.voters - a.voters);
  const st = season.songInfo ? computeSongs(data, season.songInfo) : null;
  const named = st ? st.genres.filter((g) => g.genre !== UNKNOWN_GENRE) : [];
  const top = named[0];
  if (ranked.length && (ranked[0].points > 0 || top)) {
    slides.push({
      kind: "section",
      theme: "studio",
      eq: true,
      icon: "genre",
      record: named.length ? named.slice(0, 6).map((g) => genreName(g.genre)) : undefined,
      eyebrow: nextPart(),
      title: "Your sound",
      line: "Enough about the votes. Let's talk about the music.",
    });
  }
  if (ranked.length && ranked[0].points > 0) {
    const best = ranked[0];
    const tied = ranked.filter((s) => s.points === best.points).length - 1;
    slides.push({
      kind: "reveal",
      theme: "gold",
      eq: true,
      icon: "trophy",
      fx: "sparkle",
      eyebrow: "Song of the season",
      headline: short(best.title),
      detail: `${best.artists}. ${best.submitter}'s pick scored ${plural(best.points, "point")}${tied ? `, tied for the most of any song` : ", the most of any song"}.`,
    });
    if (ranked.length > 3) {
      slides.push({
        kind: "list",
        theme: "studio",
        eq: true,
        eyebrow: "The season's best",
        title: "Top songs",
        rows: ranked.slice(0, 7).map((s) => ({ name: short(s.title), note: s.submitter, value: plural(s.points, "pt") })),
      });
    }
  }
  if (st && top) {
      const rest = named.slice(4).reduce((n, g) => n + g.share, 0) + (st.genres.find((g) => g.genre === UNKNOWN_GENRE)?.share ?? 0);
      slides.push({
        kind: "number",
        theme: "candy",
        eq: true,
        eyebrow: "This league's genre",
        value: `${Math.round(top.share * 100)}%`,
        unit: `of songs were ${genreName(top.genre)}`,
        detail: "",
        mix: [...named.slice(0, 4).map((g) => ({ label: genreName(g.genre), share: g.share })), ...(rest > 0 ? [{ label: "Everything else", share: rest }] : [])],
      });
      if (st.hipster) {
        slides.push({
          eq: true,
          kind: "reveal",
          theme: "night",
          icon: "hipster",
          fx: "deepcuts",
          eyebrow: "Biggest hipster",
          headline: st.hipster.name,
          detail: "The deepest cuts in the league. You probably haven't heard of them.",
        });
      }
      if (st.basic) {
        slides.push({
          eq: true,
          kind: "reveal",
          theme: "lemon",
          icon: "basic",
          fx: "hits",
          eyebrow: "Basic Bitch",
          headline: st.basic.name,
          detail: "The biggest hits in the league. Pumpkin spice energy.",
        });
      }
      // Everyone, deepest cuts first.
      const byPopularity = [...st.players].filter((p) => p.songs.length).sort((a, b) => a.popularity - b.popularity);
      if (byPopularity.length > 2) {
        slides.push({
          eq: true,
          kind: "list",
          theme: "studio",
          eyebrow: "Average song popularity, out of 100",
          title: "From hipster to basic",
          rows: byPopularity.map((p) => ({ name: p.name, value: String(Math.round(p.popularity / 10000)) })),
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
      detail: timingLine(o.earlyBird, "first"),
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
      detail: `${timingLine(o.procrastinator, "last")} Deadlines are a suggestion.`,
    });
  }
  const loyalist = season.songInfo ? computeSongs(data, season.songInfo).loyalist : null;
  if (loyalist) {
    superlatives.push({
      kind: "reveal",
      theme: "candy",
      icon: "target",
      fx: "rings",
      eyebrow: "Genre loyalist",
      headline: loyalist.name,
      detail: `${Math.round(loyalist.topShare * 100)}% of their songs were ${genreName(loyalist.topGenre)}. They know what they like.`,
    });
  }
  if (superlatives.length) {
    slides.push({
      kind: "section",
      theme: "grape",
      icon: "trophy",
      eyebrow: nextPart(),
      title: "More superlatives",
      line: "A few more honors. Some of them are compliments.",
    });
    slides.push(...superlatives);
  }

  /* ---- Outro ---- */
  const pointsGiven = data.votes.reduce((n, v) => n + Math.max(0, v.points), 0);
  slides.push({
    kind: "outro",
    theme: "grape",
    season: season.seasonName,
    stats: [
      plural(data.rounds.length, "round"),
      plural(data.submissions.length, "song"),
      `${pointsGiven.toLocaleString()} points`,
    ],
    podium: o.race.slice(0, 3).map((r) => ({ name: r.name, points: r.final })),
  });
  if (season.songInfo) {
    // Only songs that finished in their round's top 4 (ties share a place) make the soundtrack.
    const results = computeStats(data).ranked;
    const good = new Set(
      results
        .filter((s) => results.filter((t) => t.roundId === s.roundId && t.points > s.points).length < 4)
        .map((s) => s.uri),
    );
    const songs = computeSongs(data, season.songInfo).songs;
    const picks = songs.filter((s) => good.has(s.uri));
    addSoundtrack(slides, picks.length ? picks : songs, season.songInfo, o.controversial);
  }
  return slides;
}

/**
 * Gives Wrapped a soundtrack from the league's own songs: one per part. A part plays one of the
 * picks of the first player it's about (the champion's best, the hipster's deepest cut, the
 * downvote magnet's worst flop); otherwise one of the season's top songs. No song repeats
 * while there are unused ones left.
 */
function addSoundtrack(
  slides: Slide[],
  songs: Song[],
  info: SongInfoMap,
  controversial: { title: string; submitter: string } | null,
) {
  const idOf = (uri: string) => info[uri]?.link.match(/track\/(\d+)/)?.[1];
  const playable = songs.filter((s) => idOf(s.uri)).sort((a, b) => b.points - a.points);
  if (!playable.length) return;
  const used = new Set<string>();
  const take = (s: Song | undefined): SlideSong | undefined => {
    if (!s) return undefined;
    used.add(s.uri);
    return { deezerId: idOf(s.uri)!, title: short(s.title), artists: s.artists, submitter: s.submitter };
  };
  const fresh = () => playable.filter((s) => !used.has(s.uri));
  const byPlayer = (name: string) => fresh().filter((s) => s.submitter === name);

  // First pass: slides about a particular player or song.
  for (const slide of slides) {
    if (slide.kind !== "reveal") continue;
    if (slide.eyebrow === "Song of the season") {
      slide.song = take(fresh().find((s) => short(s.title) === slide.headline));
      continue;
    }
    if (slide.eyebrow === "Most controversial song" && controversial) {
      slide.song = take(fresh().find((s) => short(s.title) === short(controversial.title) && s.submitter === controversial.submitter));
      continue;
    }
    const name = slide.headline.split(/ → | & /)[0];
    const mine = byPlayer(name);
    if (!mine.length) continue;
    if (slide.eyebrow === "Biggest hipster") slide.song = take([...mine].sort((a, b) => a.rank - b.rank)[0]);
    else if (slide.eyebrow === "Basic Bitch") slide.song = take([...mine].sort((a, b) => b.rank - a.rank)[0]);
    else if (slide.eyebrow === "Downvote magnet" || slide.eyebrow === "Crickets") slide.song = take(mine[mine.length - 1]);
    else slide.song = take(mine[0]);
  }
  // Second pass: one song per part ("Part one", "Part two"…, plus the outro), so the music changes
  // with the story rather than with every tap. Each part plays the first fitting pick inside it,
  // or else the best song left. The cover is silent: browsers only allow sound after the first
  // tap, which moves past it.
  const parts: Slide[][] = [];
  for (const slide of slides) {
    if (slide.kind === "cover") continue;
    const starts = (slide.kind === "section" && slide.eyebrow.startsWith("Part ")) || slide.kind === "outro";
    if (starts || !parts.length) parts.push([]);
    parts[parts.length - 1].push(slide);
  }
  for (const part of parts) {
    let song = part.find((s) => s.song)?.song;
    if (!song) {
      if (!fresh().length) used.clear();
      song = take(fresh()[0]);
    }
    for (const s of part) s.song = song;
  }
}

