import JSZip from "jszip";
import Papa from "papaparse";

export type Competitor = { id: string; name: string };
export type Round = { id: string; created: string; name: string; description: string; playlistUrl: string };
export type Submission = {
  uri: string;
  title: string;
  album: string;
  artists: string;
  submitterId: string;
  created: string;
  comment: string;
  roundId: string;
};
export type Vote = {
  uri: string;
  voterId: string;
  created: string;
  points: number;
  comment: string;
  roundId: string;
};

export type LeagueData = {
  competitors: Competitor[];
  rounds: Round[];
  submissions: Submission[];
  votes: Vote[];
};

const REQUIRED = ["competitors.csv", "rounds.csv", "submissions.csv", "votes.csv"] as const;
type FileName = (typeof REQUIRED)[number];

function rows(text: string): Record<string, string>[] {
  const result = Papa.parse<Record<string, string>>(text.replace(/^﻿/, ""), {
    header: true,
    skipEmptyLines: true,
  });
  return result.data;
}

function baseName(path: string) {
  return path.split("/").pop()!.toLowerCase();
}

/** Accepts the Music League .zip export, or the four CSVs selected directly. */
export async function loadExport(files: File[]): Promise<LeagueData> {
  const texts: Partial<Record<FileName, string>> = {};

  for (const file of files) {
    if (file.name.toLowerCase().endsWith(".zip")) {
      const zip = await JSZip.loadAsync(file);
      for (const entry of Object.values(zip.files)) {
        const name = baseName(entry.name) as FileName;
        if (!entry.dir && REQUIRED.includes(name) && !entry.name.includes("__MACOSX")) {
          texts[name] = await entry.async("string");
        }
      }
    } else {
      const name = baseName(file.name) as FileName;
      if (REQUIRED.includes(name)) texts[name] = await file.text();
    }
  }

  const missing = REQUIRED.filter((n) => !texts[n]);
  if (missing.length) {
    throw new Error(`Couldn't find ${missing.join(", ")} in that upload. Is it a Music League export?`);
  }

  return {
    competitors: rows(texts["competitors.csv"]!).map((r) => ({ id: r["ID"], name: r["Name"] })),
    rounds: rows(texts["rounds.csv"]!)
      .map((r) => ({
        id: r["ID"],
        created: r["Created"],
        name: r["Name"],
        description: r["Description"] ?? "",
        playlistUrl: r["Playlist URL"] ?? "",
      }))
      .sort((a, b) => a.created.localeCompare(b.created)),
    submissions: rows(texts["submissions.csv"]!).map((r) => ({
      uri: r["Spotify URI"],
      title: r["Title"],
      album: r["Album"],
      artists: r["Artist(s)"],
      submitterId: r["Submitter ID"],
      created: r["Created"],
      comment: r["Comment"] ?? "",
      roundId: r["Round ID"],
    })),
    votes: rows(texts["votes.csv"]!).map((r) => ({
      uri: r["Spotify URI"],
      voterId: r["Voter ID"],
      created: r["Created"],
      points: Number(r["Points Assigned"]) || 0,
      comment: r["Comment"] ?? "",
      roundId: r["Round ID"],
    })),
  };
}
