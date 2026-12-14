"use client";

import { useParams, useRouter } from "next/navigation";
import Results from "@/components/Results";
import { SeasonNotFound } from "@/components/SeasonHeader";
import { deleteSeason, useCanEdit, useSeason } from "@/lib/store";

export default function SeasonPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const season = useSeason(id);
  const canEdit = useCanEdit(season);

  if (season === undefined) return null;
  if (!season) return <SeasonNotFound />;

  return (
    <Results
      season={season}
      onDelete={
        canEdit
          ? async () => {
              if (!confirm(`Delete ${season.leagueName} · ${season.seasonName}? This can't be undone.`)) return;
              try {
                await deleteSeason(season);
                router.push("/");
              } catch (e) {
                alert(`Couldn't delete: ${e instanceof Error ? e.message : e}`);
              }
            }
          : undefined
      }
    />
  );
}
