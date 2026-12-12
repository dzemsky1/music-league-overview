"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import SeasonHeader, { SeasonNotFound } from "@/components/SeasonHeader";
import {
  aliasesOf,
  applyMerges,
  genderOf,
  mergePlayers,
  unmergePlayer,
  partnerOf,
  setGender,
  setPartner,
  exportSeason,
  usePlayerTags,
  useSeasons,
  type Gender,
} from "@/lib/store";

const GENDERS: { value: Gender; label: string }[] = [
  { value: "m", label: "M" },
  { value: "f", label: "F" },
];

export default function PlayersPage() {
  const { id } = useParams<{ id: string }>();
  const seasons = useSeasons();
  const tags = usePlayerTags();
  if (!seasons || !tags) return null;

  const season = seasons.find((s) => s.id === id);
  if (!season) return <SeasonNotFound />;
  if (season.published) {
    return (
      <main>
        <SeasonHeader season={season} />
        <h1>Players</h1>
        <p className="lede">
          This season is shared read-only, so its tags can&apos;t be changed here.{" "}
          <Link href={`/seasons/${season.id}`}>Back to results</Link>
        </p>
      </main>
    );
  }

  // Names from every season, so a partner from another league still shows up.
  const names = new Map(seasons.flatMap((s) => s.data.competitors.map((c) => [c.id, c.name])));
  const players = [...applyMerges(season.data, tags).competitors].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
  const tagged = players.filter((p) => genderOf(tags, p.id)).length;
  const couples = Math.floor(players.filter((p) => partnerOf(tags, p.id)).length / 2);

  return (
    <main>
      <SeasonHeader season={season} />
      <h1>Players</h1>
      <p className="lede">
        {tagged} of {players.length} tagged · {couples} couple{couples === 1 ? "" : "s"}. Tags apply
        to every season someone plays in.
      </p>

      <section className="card">
        {players.map((p) => {
          const gender = genderOf(tags, p.id);
          const partner = partnerOf(tags, p.id);
          return (
            <div key={p.id} className="row player">
              <div className="grow">
                <p className="name">{p.name}</p>
                {aliasesOf(tags, p.id).map((a) => (
                  <p key={a} className="sub">
                    Also played as {names.get(a) ?? "another account"} ·{" "}
                    <button type="button" className="inline-link" onClick={() => unmergePlayer(a)}>
                      Undo
                    </button>
                  </p>
                ))}
              </div>

              <div className="segmented" role="group" aria-label={`${p.name}'s gender`}>
                {GENDERS.map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    aria-pressed={gender === g.value}
                    onClick={() => setGender(p.id, gender === g.value ? null : g.value)}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <select
                className="partner"
                aria-label={`${p.name}'s partner`}
                value={partner ?? ""}
                onChange={(e) => setPartner(p.id, e.target.value || null)}
              >
                <option value="">No partner</option>
                {partner && !players.some((o) => o.id === partner) && (
                  <option value={partner}>♥ {names.get(partner) ?? "Someone else"}</option>
                )}
                {players
                  .filter((o) => o.id !== p.id)
                  .map((o) => {
                    const theirs = partnerOf(tags, o.id);
                    return (
                      <option key={o.id} value={o.id}>
                        {o.id === partner ? "♥ " : ""}
                        {o.name}
                        {theirs && theirs !== p.id ? ` (with ${names.get(theirs) ?? "someone"})` : ""}
                      </option>
                    );
                  })}
              </select>
            </div>
          );
        })}
      </section>

      <MergeTool players={players} />

      <section>
        <h2>Make it public</h2>
        <p className="sub wrap board-desc">
          Download this season with its tags{season.popularity ? " and song popularity" : ""} as one file. Once
          it&apos;s added to the site, anyone with the link can see it, read-only.
        </p>
        <button type="button" className="button ghost" onClick={() => downloadSeason(exportSeason(season, tags))}>
          Download for sharing
        </button>
      </section>
    </main>
  );
}

function MergeTool({ players }: { players: { id: string; name: string }[] }) {
  const [mergedId, setMergedId] = useState("");
  const [keptId, setKeptId] = useState("");
  const name = (id: string) => players.find((p) => p.id === id)?.name;

  function merge(e: React.FormEvent) {
    e.preventDefault();
    if (!mergedId || !keptId || mergedId === keptId) return;
    if (!confirm(`Count everything by ${name(mergedId)} as ${name(keptId)}'s, in every season?`)) return;
    mergePlayers(mergedId, keptId);
    setMergedId("");
    setKeptId("");
  }

  return (
    <section>
      <h2>Same person, two accounts?</h2>
      <form className="merge" onSubmit={merge}>
        <span>Merge</span>
        <select className="partner" value={mergedId} onChange={(e) => setMergedId(e.target.value)} aria-label="Account to merge">
          <option value="">Pick account…</option>
          {players.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <span>into</span>
        <select className="partner" value={keptId} onChange={(e) => setKeptId(e.target.value)} aria-label="Account to keep">
          <option value="">Pick account…</option>
          {players
            .filter((p) => p.id !== mergedId)
            .map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
        </select>
        <button className="button small" type="submit" disabled={!mergedId || !keptId}>
          Merge
        </button>
      </form>
      <p className="sub merge-help">
        Their songs, votes and tags count as one player everywhere. The second account&apos;s name is kept.
      </p>
    </section>
  );
}

function downloadSeason(season: ReturnType<typeof exportSeason>) {
  const blob = new Blob([JSON.stringify(season)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${season.leagueName} - ${season.seasonName}.json`.replace(/[/\\:*?"<>|]/g, "");
  a.click();
  URL.revokeObjectURL(url);
}
