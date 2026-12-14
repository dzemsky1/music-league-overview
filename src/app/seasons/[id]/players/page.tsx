"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import SeasonHeader, { SeasonNotFound } from "@/components/SeasonHeader";
import {
  aliasesOf,
  applyMerges,
  genderOf,
  partnerOf,
  updateTags,
  useCanEdit,
  useSeason,
  useUser,
  withGender,
  withMerge,
  withName,
  withoutMerge,
  withPartner,
  type Gender,
  type Season,
} from "@/lib/store";

const GENDERS: { value: Gender; label: string }[] = [
  { value: "m", label: "M" },
  { value: "f", label: "F" },
];

export default function PlayersPage() {
  const { id } = useParams<{ id: string }>();
  const season = useSeason(id);
  const user = useUser();
  const canEdit = useCanEdit(season);
  if (season === undefined || user === undefined) return null;
  if (!season) return <SeasonNotFound />;
  if (!canEdit) {
    return (
      <main>
        <SeasonHeader season={season} />
        <h1>Players</h1>
        <p className="lede">
          Only the person who uploaded this season can tag its players.{" "}
          {user ? (
            <Link href={`/seasons/${season.id}`}>Back to results</Link>
          ) : (
            <Link href={`/login?next=/seasons/${season.id}/players`}>
              Log in
            </Link>
          )}
        </p>
      </main>
    );
  }
  const tags = season.tags;

  const names = new Map(season.data.competitors.map((c) => [c.id, c.name]));
  const players = [...applyMerges(season.data, tags).competitors].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
  const tagged = players.filter((p) => genderOf(tags, p.id)).length;
  const couples = Math.floor(
    players.filter((p) => partnerOf(tags, p.id)).length / 2,
  );

  return (
    <main>
      <SeasonHeader season={season} />
      <h1>Players</h1>
      <p className="lede">
        {tagged} of {players.length} tagged · {couples} couple
        {couples === 1 ? "" : "s"}. Use the pencil to rename someone. Returning
        players keep their names and tags in your next season.
      </p>

      <section className="card">
        {players.map((p) => {
          const gender = genderOf(tags, p.id);
          const partner = partnerOf(tags, p.id);
          return (
            <div key={p.id} className="row player">
              <div className="grow">
                <span className="name-edit">
                  <input
                    key={p.name}
                    className="name name-input"
                    defaultValue={p.name}
                    size={Math.max(p.name.length, 4)}
                    aria-label={`Rename ${p.name}`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                      if (e.key === "Escape") {
                        e.currentTarget.value = p.name;
                        e.currentTarget.blur();
                      }
                    }}
                    onBlur={(e) => {
                      const next = e.currentTarget.value.trim();
                      if (next !== p.name)
                        updateTags(season, (t) =>
                          withName(
                            t,
                            p.id,
                            next === names.get(p.id) ? "" : next,
                          ),
                        );
                    }}
                  />
                  <button
                    type="button"
                    className="name-pencil"
                    aria-label={`Rename ${p.name}`}
                    title="Rename"
                    onClick={(e) => {
                      const input = e.currentTarget
                        .previousElementSibling as HTMLInputElement | null;
                      input?.focus();
                      input?.select();
                    }}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
                      <path d="M13.5 6.5l4 4" />
                    </svg>
                  </button>
                </span>
                {tags.names?.[p.id] && (
                  <p className="sub">
                    Music League name: {names.get(p.id)} ·{" "}
                    <button
                      type="button"
                      className="inline-link"
                      onClick={() =>
                        updateTags(season, (t) => withName(t, p.id, ""))
                      }
                    >
                      Reset
                    </button>
                  </p>
                )}
                {aliasesOf(tags, p.id).map((a) => (
                  <p key={a} className="sub">
                    Also played as {names.get(a) ?? "another account"} ·{" "}
                    <button
                      type="button"
                      className="inline-link"
                      onClick={() =>
                        updateTags(season, (t) => withoutMerge(t, a))
                      }
                    >
                      Undo
                    </button>
                  </p>
                ))}
              </div>

              <div
                className="segmented"
                role="group"
                aria-label={`${p.name}'s gender`}
              >
                {GENDERS.map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    aria-pressed={gender === g.value}
                    onClick={() =>
                      updateTags(season, (t) =>
                        withGender(
                          t,
                          p.id,
                          gender === g.value ? null : g.value,
                        ),
                      )
                    }
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <select
                className="partner"
                aria-label={`${p.name}'s partner`}
                value={partner ?? ""}
                onChange={(e) =>
                  updateTags(season, (t) =>
                    withPartner(t, p.id, e.target.value || null),
                  )
                }
              >
                <option value="">No partner</option>
                {partner && !players.some((o) => o.id === partner) && (
                  <option value={partner}>
                    ♥ {names.get(partner) ?? "Someone else"}
                  </option>
                )}
                {players
                  .filter((o) => o.id !== p.id)
                  .map((o) => {
                    const theirs = partnerOf(tags, o.id);
                    return (
                      <option key={o.id} value={o.id}>
                        {o.id === partner ? "♥ " : ""}
                        {o.name}
                        {theirs && theirs !== p.id
                          ? ` (with ${names.get(theirs) ?? "someone"})`
                          : ""}
                      </option>
                    );
                  })}
              </select>
            </div>
          );
        })}
      </section>

      <MergeTool players={players} season={season} />
    </main>
  );
}

function MergeTool({
  players,
  season,
}: {
  players: { id: string; name: string }[];
  season: Season;
}) {
  const [mergedId, setMergedId] = useState("");
  const [keptId, setKeptId] = useState("");
  const name = (id: string) => players.find((p) => p.id === id)?.name;

  function merge(e: React.FormEvent) {
    e.preventDefault();
    if (!mergedId || !keptId || mergedId === keptId) return;
    if (!confirm(`Count everything by ${name(mergedId)} as ${name(keptId)}'s?`))
      return;
    updateTags(season, (t) => withMerge(t, mergedId, keptId));
    setMergedId("");
    setKeptId("");
  }

  return (
    <section>
      <h2>Same person, two accounts?</h2>
      <form className="merge" onSubmit={merge}>
        <span>Merge</span>
        <select
          className="partner"
          value={mergedId}
          onChange={(e) => setMergedId(e.target.value)}
          aria-label="Account to merge"
        >
          <option value="">Pick account…</option>
          {players.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <span>into</span>
        <select
          className="partner"
          value={keptId}
          onChange={(e) => setKeptId(e.target.value)}
          aria-label="Account to keep"
        >
          <option value="">Pick account…</option>
          {players
            .filter((p) => p.id !== mergedId)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </select>
        <button
          className="button small"
          type="submit"
          disabled={!mergedId || !keptId}
        >
          Merge
        </button>
      </form>
      <p className="sub merge-help">
        Their songs, votes and tags count as one player everywhere. The second
        account&apos;s name is kept.
      </p>
    </section>
  );
}
