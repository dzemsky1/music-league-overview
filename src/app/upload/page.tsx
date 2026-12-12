"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { plural } from "@/components/Results";
import { loadExport, type LeagueData } from "@/lib/parse";
import { fingerprintOf, groupByLeague, saveSeason, useSeasons } from "@/lib/store";

export default function UploadPage() {
  const router = useRouter();
  const seasons = useSeasons() ?? [];
  const leagues = groupByLeague(seasons);

  const [data, setData] = useState<LeagueData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [leagueName, setLeagueName] = useState("");
  const [seasonName, setSeasonName] = useState<string | null>(null);

  const existingLeague = leagues.find(
    (l) => l.name.toLowerCase() === leagueName.trim().toLowerCase(),
  );
  const defaultSeasonName = `Season ${(existingLeague?.seasons.length ?? 0) + 1}`;
  const duplicate = data && seasons.find((s) => s.fingerprint === fingerprintOf(data));

  async function handleFiles(list: FileList | null) {
    if (!list?.length) return;
    setError(null);
    setLoading(true);
    try {
      setData(await loadExport([...list]));
      const fromLink = new URLSearchParams(window.location.search).get("league");
      if (fromLink && !leagueName) setLeagueName(fromLink);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong reading that file.");
    } finally {
      setLoading(false);
    }
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !leagueName.trim()) return;
    try {
      const season = saveSeason({
        leagueName,
        seasonName: seasonName?.trim() || defaultSeasonName,
        data,
      });
      router.push(`/seasons/${season.id}/players`);
    } catch {
      setError("Couldn't save. Your browser's storage may be full; try deleting an old season.");
    }
  }

  if (data) {
    return (
      <main>
        <h1>Name this season.</h1>
        <p className="lede">
          {plural(data.rounds.length, "round")} · {plural(data.competitors.length, "player")} ·{" "}
          {plural(data.submissions.length, "song")}
        </p>

        {duplicate && (
          <p className="notice">
            This export is already saved as {duplicate.leagueName} · {duplicate.seasonName}.{" "}
            <Link href={`/seasons/${duplicate.id}`}>View it</Link>
          </p>
        )}

        <form className="form" onSubmit={save}>
          <label className="field">
            <span>League name</span>
            <input
              autoFocus
              required
              list="league-names"
              placeholder="e.g. The Group Chat"
              value={leagueName}
              onChange={(e) => setLeagueName(e.target.value)}
            />
            <datalist id="league-names">
              {leagues.map((l) => (
                <option key={l.name} value={l.name} />
              ))}
            </datalist>
            {existingLeague && (
              <small>Adds to your existing league ({plural(existingLeague.seasons.length, "season")}).</small>
            )}
          </label>

          <label className="field">
            <span>Season</span>
            <input
              placeholder={defaultSeasonName}
              value={seasonName ?? ""}
              onChange={(e) => setSeasonName(e.target.value)}
            />
          </label>

          {error && <p className="error">{error}</p>}

          <div className="actions">
            <button className="button" type="submit">Save and tag players</button>
            <button className="button ghost" type="button" onClick={() => setData(null)}>
              Choose a different file
            </button>
          </div>
        </form>
      </main>
    );
  }

  return (
    <main>
      <h1>Add a season.</h1>
      <p className="lede">
        Drop in the .zip export from Music League. Each export is one season.
      </p>

      <label
        className={`dropzone${dragging ? " active" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
      >
        <span className="button">{loading ? "Reading…" : "Choose export"}</span>
        <small>or drag the .zip here (the four CSVs inside it work too)</small>
        <input
          type="file"
          accept=".zip,.csv"
          multiple
          hidden
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      {error && <p className="error">{error}</p>}
      <p className="privacy">Everything stays in your browser. Nothing is uploaded.</p>
    </main>
  );
}
