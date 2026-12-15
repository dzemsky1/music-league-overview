/* Shared look for link preview images (1200 x 630). Satori supports flexbox only. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const OG_SIZE = { width: 1200, height: 630 };

/** The site's heading font (SIL Open Font License), read once. */
const font = (file: string) => readFile(join(process.cwd(), "src/assets/fonts", file));
const [medium, bold] = await Promise.all([font("InstrumentSans-Medium.ttf"), font("InstrumentSans-Bold.ttf")]);

/** Size and fonts for ImageResponse. */
export const OG_OPTIONS = {
  ...OG_SIZE,
  fonts: [
    { name: "Instrument Sans", data: medium, weight: 500 as const, style: "normal" as const },
    { name: "Instrument Sans", data: bold, weight: 700 as const, style: "normal" as const },
  ],
};

export function OgFrame({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        color: "#fff",
        background: "linear-gradient(150deg, #9e00c4 0%, #5a0080 55%, #1d0730 100%)",
        fontFamily: "Instrument Sans",
        fontWeight: 500,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 14,
            background: "#fff",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            gap: 5,
            paddingBottom: 12,
          }}
        >
          <div style={{ width: 8, height: 20, borderRadius: 4, background: "#9e00c4" }} />
          <div style={{ width: 8, height: 30, borderRadius: 4, background: "#9e00c4" }} />
          <div style={{ width: 8, height: 15, borderRadius: 4, background: "#9e00c4" }} />
        </div>
        <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: -0.5 }}>Music League Recap</div>
      </div>
      {children}
    </div>
  );
}
