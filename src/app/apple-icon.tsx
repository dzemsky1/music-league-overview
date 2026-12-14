import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const bars = [
  { left: 39, top: 73, height: 68 },
  { left: 76, top: 39, height: 102 },
  { left: 113, top: 90, height: 51 },
];

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#9e00c4" }}>
        {bars.map((b) => (
          <div
            key={b.left}
            style={{ position: "absolute", left: b.left, top: b.top, width: 28, height: b.height, borderRadius: 14, background: "#fff" }}
          />
        ))}
      </div>
    ),
    size,
  );
}
