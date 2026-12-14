"use client";

import { usePathname, useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import AwardIcon from "@/components/AwardIcon";
import SeasonHeader, { SeasonNotFound } from "@/components/SeasonHeader";
import { computeProfiles, type PersonPoints, type ProfileSong, type TasteMatch } from "@/lib/profile";
import { applyMerges, EMPTY_TAGS, partnerOf, useSeason } from "@/lib/store";

const LIST = 3;

export default function ProfilesPage() {
  // The selected player lives in the URL (?p=), which needs a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <Profiles />
    </Suspense>
  );
}

function Profiles() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const pathname = usePathname();
  const selected = useSearchParams().get("p");
  const season = useSeason(id);
  const tags = season?.tags ?? EMPTY_TAGS;
  const profiles = useMemo(() => (season ? computeProfiles(applyMerges(season.data, tags)) : []), [season, tags]);

  if (season === undefined) return null;
  if (!season) return <SeasonNotFound />;

  const p = profiles.find((x) => x.id === selected) ?? profiles[0];
  if (!p) return null;
  const partner = partnerOf(tags, p.id);
  const pillNames = shortNames(profiles);

  return (
    <main>
      <SeasonHeader season={season} />

      <nav className="player-pills" aria-label="Players">
        {[...profiles]
          .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }))
          .map((x) => (
            <button
              key={x.id}
              type="button"
              className="pill"
              aria-pressed={x.id === p.id}
              title={x.name}
              onClick={() => router.replace(`${pathname}?p=${x.id}`, { scroll: false })}
            >
              {pillNames.get(x.id)}
            </button>
          ))}
      </nav>

      <h1>{p.name}</h1>
      <p className="lede">
        Finished {ordinal(p.place)} of {p.players} with {plural(p.totalPoints, "point")}
        {p.best ? `. Best moment: ${ordinal(p.best.place)} place in ${p.best.roundName}.` : "."}
      </p>

      <Glance
        twin={p.taste[0]}
        opposite={p.taste.length > 1 ? p.taste[p.taste.length - 1] : undefined}
        fan={p.gotFrom[0]}
        critic={p.gotFrom.length > 1 ? p.gotFrom[p.gotFrom.length - 1] : undefined}
        onPick={(id) => router.replace(`${pathname}?p=${id}`, { scroll: false })}
      />

      <section>
        <div className="profile-stats strip">
          <Stat label="Final place" value={ordinal(p.place)} sub={`of ${p.players} players`} />
          <Stat
            label="Voting speed"
            value={p.voteSpeed ? duration(p.voteSpeed.hours) : "—"}
            sub={p.voteSpeed ? rankLine(p.voteSpeed.rank, p.voteSpeed.of, "fastest", "slowest") : "No votes cast"}
          />
          <Stat
            label="Submits"
            value={p.submitTiming ? timingWord(p.submitTiming.position) : "—"}
            sub={p.submitTiming ? rankLine(p.submitTiming.rank, p.submitTiming.of, "earliest", "latest") : "Not enough rounds"}
          />
        </div>
      </section>

      {p.best && (
        <section>
          <h2>Highs and lows</h2>
          <div className="tiles two">
            <SongTile label="Best song" song={p.best} />
            {p.worst && <SongTile label="Worst song" song={p.worst} />}
          </div>
        </section>
      )}

      <section>
        <h2>Who they voted for</h2>
        <div className="tiles two">
          <PeopleCard label="Gave the most to" people={p.gaveTo.slice(0, LIST)} partner={partner} />
          <PeopleCard label="Gave the least to" people={p.gaveTo.slice(-LIST).reverse()} partner={partner} />
        </div>
      </section>

      {p.taste.length > 1 && (
        <section>
          <h2>Taste twins</h2>
          <p className="sub wrap board-desc">
            How alike their ballots were: the points each gave the same songs, in rounds they both voted.
          </p>
          <div className="tiles two">
            <MatchCard label="Most similar taste" people={p.taste.slice(0, LIST)} partner={partner} />
            <MatchCard label="Least similar taste" people={p.taste.slice(-LIST).reverse()} partner={partner} />
          </div>
        </section>
      )}

      <section>
        <h2>Who voted for them</h2>
        <div className="tiles two">
          <PeopleCard label="Biggest fans" people={p.gotFrom.slice(0, LIST)} partner={partner} />
          <PeopleCard label="Toughest critics" people={p.gotFrom.slice(-LIST).reverse()} partner={partner} />
        </div>
      </section>

      <section>
        <h2>Every song</h2>
        <div className="card board compact">
          <div className="board-head song-head">
            <span>Song</span>
            <span className="col-num">Place</span>
            <span className="col-num">Points</span>
          </div>
          {p.songs.map((s) => (
            <div key={s.roundId} className="song-row">
              <span className="couple-cell">
                <span className="name">{s.title}</span>
                <span className="sub">
                  {s.artists} · {s.roundName}
                </span>
              </span>
              <span className="col-num place">
                {ordinal(s.place)}
                <span className="sub"> /{s.entries}</span>
              </span>
              <span className="col-num score">{s.points}</span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

/** The four people who say the most about a player, up top. */
function Glance({
  twin,
  opposite,
  fan,
  critic,
  onPick,
}: {
  twin?: TasteMatch;
  opposite?: TasteMatch;
  fan?: PersonPoints;
  critic?: PersonPoints;
  onPick: (id: string) => void;
}) {
  const cards = [
    twin && { tone: "grape", icon: "conforming" as const, label: "Taste twin", id: twin.id, name: twin.name, detail: `${twin.match}% match` },
    opposite && { tone: "teal", icon: "opposites" as const, label: "Least similar taste", id: opposite.id, name: opposite.name, detail: `${opposite.match}% match` },
    fan && { tone: "orange", icon: "fan" as const, label: "Biggest fan", id: fan.id, name: fan.name, detail: `Gave them ${plural(fan.points, "point")}` },
    critic && { tone: "blue", icon: "downvote" as const, label: "Toughest critic", id: critic.id, name: critic.name, detail: `Gave them ${plural(critic.points, "point")}` },
  ].filter((c) => !!c);
  if (!cards.length) return null;
  return (
    <section className="glance" aria-label="At a glance">
      {cards.map((c) => (
        <div key={c.label} className={`glance-card tone-${c.tone}`}>
          <span className="glance-icon" aria-hidden>
            <AwardIcon name={c.icon} size={22} />
          </span>
          <span className="glance-label">{c.label}</span>
          <button type="button" className="glance-name" onClick={() => onPick(c.id)} title={`See ${c.name}'s stats`}>
            {c.name}
          </button>
          <span className="glance-detail">{c.detail}</span>
        </div>
      ))}
    </section>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="tile">
      <p className="tile-label">{label}</p>
      <p className="profile-value">{value}</p>
      <p className="sub">{sub}</p>
    </div>
  );
}

function SongTile({ label, song }: { label: string; song: ProfileSong }) {
  return (
    <div className="tile">
      <p className="tile-label">{label}</p>
      <p className="award-winner">{song.title}</p>
      <p className="sub wrap">{song.artists}</p>
      <p className="sub wrap">
        {plural(song.points, "point")}, {ordinal(song.place)} of {song.entries} in {song.roundName}.
      </p>
    </div>
  );
}

function MatchCard({ label, people, partner }: { label: string; people: TasteMatch[]; partner: string | null }) {
  return (
    <div className="tile">
      <p className="tile-label">{label}</p>
      <ol className="people-list">
        {people.map((x) => (
          <li key={x.id} title={`Compared over ${x.songs} songs`}>
            <span className="name">
              {x.name}
              {x.id === partner && <span className="heart" title="Their partner"> ♥</span>}
            </span>
            <span className="score">{x.match}% match</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function PeopleCard({ label, people, partner }: { label: string; people: PersonPoints[]; partner: string | null }) {
  return (
    <div className="tile">
      <p className="tile-label">{label}</p>
      <ol className="people-list">
        {people.map((x) => (
          <li key={x.id}>
            <span className="name">
              {x.name}
              {x.id === partner && <span className="heart" title="Their partner"> ♥</span>}
            </span>
            <span className="score">{plural(x.points, "pt")}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}
function plural(n: number, word: string) {
  return `${n} ${Math.abs(n) === 1 ? word : `${word}s`}`;
}
function round1(n: number) {
  return (Math.round(n * 10) / 10).toString();
}
function duration(hours: number) {
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  if (hours < 48) return `${Math.round(hours)} hr`;
  return `${round1(hours / 24)} d`;
}
function timingWord(position: number) {
  if (position < 0.2) return "Early";
  if (position < 0.4) return "Prompt";
  if (position < 0.6) return "Midpack";
  if (position < 0.8) return "Late";
  return "Tardy";
}
/** "Fastest of 13", "3rd fastest of 13", "2nd slowest of 13", "Slowest of 13". */
function rankLine(rank: number, of: number, best: string, worst: string) {
  const cap = (w: string) => w[0].toUpperCase() + w.slice(1);
  if (rank === 1) return `${cap(best)} of ${of}`;
  if (rank === of) return `${cap(worst)} of ${of}`;
  const fromEnd = of - rank + 1;
  return rank <= fromEnd ? `${ordinal(rank)} ${best} of ${of}` : `${ordinal(fromEnd)} ${worst} of ${of}`;
}

/** "Jamie Rivera" -> "Jamie R."; single-word names stay whole, and clashes keep full names. */
function shortNames(people: { id: string; name: string }[]) {
  const short = (name: string) => {
    const parts = name.trim().split(/\s+/);
    return parts.length > 1 ? `${parts.slice(0, -1).join(" ")} ${parts[parts.length - 1][0].toUpperCase()}.` : name;
  };
  const counts = new Map<string, number>();
  for (const x of people) counts.set(short(x.name), (counts.get(short(x.name)) ?? 0) + 1);
  return new Map(people.map((x) => [x.id, counts.get(short(x.name))! > 1 ? x.name : short(x.name)]));
}
