"use client";

import { useParams } from "next/navigation";
import { useMemo } from "react";
import { SeasonNotFound } from "@/components/SeasonHeader";
import WrappedStory from "@/components/WrappedStory";
import { EMPTY_TAGS, useSeason } from "@/lib/store";
import { buildWrapped } from "@/lib/wrapped";

export default function WrappedPage() {
  const { id } = useParams<{ id: string }>();
  const season = useSeason(id);
  const tags = season?.tags ?? EMPTY_TAGS;
  const slides = useMemo(() => (season ? buildWrapped(season, tags) : []), [season, tags]);

  if (season === undefined) return null;
  if (!season) return <SeasonNotFound />;
  return (
    <WrappedStory
      slides={slides}
      exitHref={`/seasons/${season.id}`}
      share={{
        title: `${season.leagueName} · ${season.seasonName} Wrapped`,
        text: `Watch ${season.leagueName}'s ${season.seasonName}, wrapped.`,
      }}
    />
  );
}
