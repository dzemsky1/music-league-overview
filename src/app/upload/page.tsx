"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { plural } from "@/components/Results";
import { loadExport, type LeagueData } from "@/lib/parse";
import { clearDropped, clearPending, getPending, peekDropped, setPending } from "@/lib/pending";
import { carriedTags, fingerprintOf, groupByLeague, saveSeason, tagsFor, useMySeasons, useUser } from "@/lib/store";

export default function UploadPage() {
  const router = useRouter();
  const user = useUser();
  const mine = useMySeasons();
  const seasons = mine ?? [];
  const leagues = groupByLeague(seasons);

  // An export dropped on the landing page arrives already read.
  const [data, setData] = useState<LeagueData | null>(() => peekDropped());
  useEffect(() => clearDropped(), []);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [leagueName, setLeagueName] = useState("");
  const [seasonName, setSeasonName] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const existingLeague = leagues.find(
    (l) => l.name.toLowerCase() === leagueName.trim().toLowerCase(),
  );
  const defaultSeasonName = `Season ${(existingLeague?.seasons.length ?? 0) + 1}`;
  const duplicate = data && seasons.find((s) => s.fingerprint === fingerprintOf(data));

  // Uploaded before signing up: once there's an account, save it and go straight in.
  const finishing = useRef(false);
  const [finishError, setFinishError] = useState<string | null>(null);
  useEffect(() => {
    const pending = getPending();
    // Waits for their existing seasons, so returning players keep their tags.
    if (!user || !mine || !pending || finishing.current) return;
    finishing.current = true;
    saveSeason({ ...pending, tags: tagsFor(pending.data, carriedTags(mine)) })
      .then((season) => {
        clearPending();
        router.replace(`/seasons/${season.id}`);
      })
      .catch((err) => {
        finishing.current = false;
        setFinishError(`Couldn't save: ${err instanceof Error ? err.message : "please try again."}`);
      });
  }, [user, mine, router]);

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

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !leagueName.trim() || saving) return;
    // No account yet: hold onto the upload and create one first.
    if (!user) {
      setPending({ leagueName: leagueName.trim(), seasonName: seasonName?.trim() || defaultSeasonName, data });
      router.push("/login?next=/upload&signup=1");
      return;
    }
    setSaving(true);
    try {
      const season = await saveSeason({
        leagueName,
        seasonName: seasonName?.trim() || defaultSeasonName,
        data,
        // Returning players keep the tags you gave them in earlier seasons.
        tags: tagsFor(data, carriedTags(seasons)),
      });
      router.push(`/seasons/${season.id}/players`);
    } catch (err) {
      setError(`Couldn't save: ${err instanceof Error ? err.message : "please try again."}`);
      setSaving(false);
    }
  }

  if (user === undefined) return null;
  if (user && getPending()) {
    return (
      <main>
        <h1>Saving your league…</h1>
        {finishError && <p className="error">{finishError}</p>}
      </main>
    );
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
            <button className="button" type="submit" disabled={saving}>
              {saving ? "Saving…" : user ? "Save and tag players" : "Continue"}
            </button>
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
      <h1>{user ? "Add a season." : "Analyze your league."}</h1>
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
      <p className="privacy">
        {user
          ? "Saved to your account. Anyone with a season's link can view it."
          : "Next you'll create a free account to see your league's analytics."}
      </p>
    </main>
  );
}
