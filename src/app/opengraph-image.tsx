import { ImageResponse } from "next/og";
import { OG_OPTIONS, OG_SIZE, OgFrame } from "@/lib/og";

export const alt = "Music League Recap: your Music League season, finally explained.";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <OgFrame>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2, maxWidth: 960 }}>
            Your Music League season, finally explained.
          </div>
          <div style={{ fontSize: 32, opacity: 0.8, maxWidth: 940 }}>
            Standings, awards, the Cheating Couples Index, and a Wrapped for your whole league.
          </div>
        </div>
      </OgFrame>
    ),
    OG_OPTIONS,
  );
}
