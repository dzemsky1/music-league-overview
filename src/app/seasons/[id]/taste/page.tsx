"use client";

import { useParams } from "next/navigation";
import { Fragment, useMemo, useState } from "react";
import SeasonHeader, { SeasonNotFound } from "@/components/SeasonHeader";
import { computeTastePairs, type TastePair } from "@/lib/profile";
import { applyMerges, EMPTY_TAGS, useSeason } from "@/lib/store";

const TOP = 10;

export default function TastePage() {
  const { id } = useParams<{ id: string }>();
  const season = useSeason(id);
  const tags = season?.tags ?? EMPTY_TAGS;
  const pairs = useMemo(() => (season ? computeTastePairs(applyMerges(season.data, tags)) : []), [season, tags]);

  if (season === undefined) return null;
  if (!season) return <SeasonNotFound />;

  return (
    <main>
      <SeasonHeader season={season} />
      {pairs.length < 2 ? (
        <>
          <h1>Taste</h1>
          <section className="empty-card">
            <p className="name">Not enough votes yet to compare tastes</p>
          </section>
        </>
      ) : (
        <TasteViews pairs={pairs} />
      )}
    </main>
  );
}

function PairChart({ title, pairs }: { title: string; pairs: TastePair[] }) {
  return (
    <section>
      <h2>{title}</h2>
      <div className="chart-card">
        <div className="hchart taste-pairs">
          {pairs.map((p) => (
            <div key={p.ids.join()} className="hrow" title={`Compared over ${p.songs} songs`}>
              <span className="hname">{p.names.join(" & ")}</span>
              <span className="htrack">
                <span className="hbar" style={{ width: `${p.match}%`, background: "#9e00c4" }} />
              </span>
              <span className="hval">{p.match}%</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Everyone at once by default; pick a player to see how alike they are with everyone else. */
function TasteViews({ pairs }: { pairs: TastePair[] }) {
  const players = [...new Map(pairs.flatMap((p) => p.ids.map((id, i) => [id, p.names[i]] as const)))]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
  const [picked, setPicked] = useState<string | null>(null);
  const me = players.find((p) => p.id === picked);

  return (
    <>
      <div className="page-head">
        <h1>Taste</h1>
        <select
          className="select"
          aria-label="Show taste for"
          value={me?.id ?? ""}
          onChange={(e) => setPicked(e.target.value || null)}
        >
          <option value="">Everyone</option>
          {players.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      {me ? (
        <PlayerTaste me={me} pairs={pairs} />
      ) : (
        <>
          <PairChart title="Most alike" pairs={pairs.slice(0, TOP)} />
          <PairChart title="Least alike" pairs={[...pairs].reverse().slice(0, TOP)} />
          <section>
            <h2>Everyone vs everyone</h2>
            <TasteGrid pairs={pairs} />
          </section>
        </>
      )}
    </>
  );
}

function PlayerTaste({ me, pairs }: { me: { id: string; name: string }; pairs: TastePair[] }) {
  const rows = pairs
    .filter((p) => p.ids.includes(me.id))
    .map((p) => {
      const other = p.ids[0] === me.id ? 1 : 0;
      return { id: p.ids[other], name: p.names[other], match: p.match, songs: p.songs };
    });

  return (
    <section>
      <h2>{me.name}&apos;s taste match</h2>
      <div className="chart-card">
        <div className="hchart taste-pairs">
          {rows.map((r) => (
            <div key={r.id} className="hrow" title={`Compared over ${r.songs} songs`}>
              <span className="hname">{r.name}</span>
              <span className="htrack">
                <span className="hbar" style={{ width: `${r.match}%`, background: "#9e00c4" }} />
              </span>
              <span className="hval">{r.match}%</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Same ramp as the voting heatmap: pale lavender to deep purple, spread by rank. */
const LOW = "#f5f2f7";
const MID = "#c9a2dc";
const HIGH = "#6f008c";
const shade = (t: number) =>
  t < 0.5
    ? `color-mix(in oklab, ${MID} ${Math.round(t * 200)}%, ${LOW})`
    : `color-mix(in oklab, ${HIGH} ${Math.round((t - 0.5) * 200)}%, ${MID})`;

function TasteGrid({ pairs }: { pairs: TastePair[] }) {
  const [hover, setHover] = useState<TastePair | null>(null);
  const players = [...new Map(pairs.flatMap((p) => p.ids.map((id, i) => [id, p.names[i]] as const)))]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
  const cell = new Map(pairs.flatMap((p) => [[`${p.ids[0]}|${p.ids[1]}`, p], [`${p.ids[1]}|${p.ids[0]}`, p]] as const));
  const sorted = pairs.map((p) => p.match).sort((a, b) => a - b);
  const rank = (v: number) => (sorted.indexOf(v) + sorted.lastIndexOf(v)) / 2 / Math.max(1, sorted.length - 1);

  return (
    <div className="heatmap-card">
      <div className="heatmap-head">
        <p className="heatmap-readout" aria-live="polite">
          {hover ? (
            <>
              <strong>{hover.names.join(" & ")}</strong> {hover.match}% match · over {hover.songs} songs
            </>
          ) : (
            <span className="sub">Hover a square to see the numbers.</span>
          )}
        </p>
        <div className="hm-legend">
          <span>Less alike</span>
          <span className="hm-ramp" style={{ background: `linear-gradient(90deg, ${LOW}, ${MID}, ${HIGH})` }} />
          <span>More</span>
        </div>
      </div>
      <div className="heatmap-scroll">
        <div
          className="heatmap"
          style={{ gridTemplateColumns: `auto repeat(${players.length}, minmax(28px, 1fr))`, ["--cols" as string]: players.length }}
          onMouseLeave={() => setHover(null)}
        >
          <span className="hm-corner" />
          {players.map((p) => (
            <span key={p.id} className={`hm-col${hover?.ids.includes(p.id) ? " on" : ""}`} title={p.name}>
              <span>{p.name}</span>
            </span>
          ))}
          {players.map((row) => (
            <Fragment key={row.id}>
              <span className={`hm-row${hover?.ids.includes(row.id) ? " on" : ""}`}>{row.name}</span>
              {players.map((col) => {
                if (row.id === col.id) return <span key={col.id} className="hm-cell self" aria-hidden />;
                const p = cell.get(`${row.id}|${col.id}`);
                if (!p) return <span key={col.id} className="hm-cell empty" aria-hidden />;
                return (
                  <button
                    key={col.id}
                    type="button"
                    className={`hm-cell${hover === p ? " active" : ""}`}
                    style={{ background: shade(rank(p.match)) }}
                    aria-label={`${p.names.join(" and ")}: ${p.match}% taste match`}
                    onMouseEnter={() => setHover(p)}
                    onFocus={() => setHover(p)}
                  />
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
