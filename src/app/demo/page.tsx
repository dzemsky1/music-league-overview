"use client";

import { useMemo } from "react";
import WrappedStory from "@/components/WrappedStory";
import { DEMO_SEASON } from "@/lib/demo";
import { buildWrapped } from "@/lib/wrapped";

export default function DemoPage() {
  const slides = useMemo(() => buildWrapped(DEMO_SEASON, DEMO_SEASON.tags), []);
  return (
    <WrappedStory
      slides={slides}
      exitHref="/upload"
      exitLabel="Make one for your league"
      closeHref="/"
      share={{ title: "Music League Analytics", text: "A Wrapped for your Music League season. Here's a demo." }}
    />
  );
}
