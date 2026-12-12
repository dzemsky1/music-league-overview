"use client";

import { useParams, useRouter } from "next/navigation";
import Results from "@/components/Results";
import { SeasonNotFound } from "@/components/SeasonHeader";
import { deleteSeason, useSeasons } from "@/lib/store";

export default function SeasonPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const seasons = useSeasons();

  if (!seasons) return null;

  const season = seasons.find((s) => s.id === id);
  if (!season) return <SeasonNotFound />;

  return (
    <Results
      season={season}
      onDelete={season.published ? undefined : () => {
        if (confirm(`Delete ${season.leagueName} · ${season.seasonName}? This can't be undone.`)) {
          deleteSeason(season.id);
          router.push("/");
        }
      }}
    />
  );
}
