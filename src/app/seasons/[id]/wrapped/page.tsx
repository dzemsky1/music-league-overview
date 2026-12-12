"use client";

import { useParams } from "next/navigation";
import { useMemo } from "react";
import { SeasonNotFound } from "@/components/SeasonHeader";
import WrappedStory from "@/components/WrappedStory";
import { EMPTY_TAGS, usePlayerTags, useSeasons } from "@/lib/store";
import { buildWrapped } from "@/lib/wrapped";

export default function WrappedPage() {
  const { id } = useParams<{ id: string }>();
  const seasons = useSeasons();
  const tags = usePlayerTags() ?? EMPTY_TAGS;
  const season = seasons?.find((s) => s.id === id);
  const slides = useMemo(() => (season ? buildWrapped(season, tags) : []), [season, tags]);

  if (!seasons) return null;
  if (!season) return <SeasonNotFound />;
  return <WrappedStory slides={slides} exitHref={`/seasons/${season.id}`} />;
}
