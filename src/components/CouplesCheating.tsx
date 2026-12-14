"use client";

import Link from "next/link";
import type { CoupleScore } from "@/lib/couples";
import DirectionDetail, { signed } from "./DirectionDetail";

/** Couples ranked by how many extra points they gave each other, above what their songs earned. */
export default function CouplesCheating({
  couples,
  seasonId,
  canEdit,
}: {
  couples: CoupleScore[];
  seasonId: string;
  canEdit: boolean;
}) {
  // Bars share one scale so couples can be compared at a glance.
  const scale = Math.max(1, ...couples.map((c) => Math.abs(c.totalExcess)));

  return (
    <section id="couples">
      <h2>Cheating Couples Index</h2>
      <p className="sub wrap board-desc">
        <strong>Extra</strong> points couples gave each other. Extra is points given minus the{" "}
        <strong>expected</strong> score, what everyone else gave the same songs. So loving a song the whole league
        loved doesn&apos;t count, only favoritism does.
      </p>

      {couples.length ? (
        <div className="card board compact">
          <div className="board-head">
            <span>Couple</span>
            <span className="col-bar" />
            <span className="col-num">Extra</span>
          </div>
          {couples.map((c, i) => (
            <CoupleRow key={c.names.join()} couple={c} rank={i + 1} scale={scale} />
          ))}
        </div>
      ) : (
        <div className="empty-card">
          <p className="name">No couples tagged yet</p>
          {canEdit ? (
            <>
              <p className="sub">Tag who&apos;s together and they&apos;ll be ranked here.</p>
              <Link href={`/seasons/${seasonId}/players`} className="button">Tag couples</Link>
            </>
          ) : (
            <p className="sub">Once the person who uploaded this season tags couples, they&apos;ll be ranked here.</p>
          )}
        </div>
      )}

    </section>
  );
}

function CoupleRow({ couple: c, rank, scale }: { couple: CoupleScore; rank: number; scale: number }) {
  const width = `${Math.min(100, (Math.abs(c.totalExcess) / scale) * 100) / 2}%`;
  const positive = c.totalExcess > 0;

  return (
    <details className="board-row">
      <summary>
        <span className="rank">{rank}</span>
        <span className="couple-cell">
          <span className="name">{c.names.join(" & ")}</span>
        </span>
        <span className="col-bar">
          <span className="bar" aria-hidden>
            <span
              className={`bar-fill ${positive ? "pos" : "neg"}`}
              style={positive ? { left: "50%", width } : { right: "50%", width }}
            />
          </span>
        </span>
        <span className="col-num score">{signed(c.totalExcess)}</span>
      </summary>

      <div className="breakdown">
        {c.directions.map((d) => (
          <DirectionDetail key={d.voterId} d={d} />
        ))}
      </div>
    </details>
  );
}
