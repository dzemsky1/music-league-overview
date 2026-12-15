import { ImageResponse } from "next/og";
import { OG_OPTIONS, OG_SIZE, OgFrame } from "@/lib/og";
import { getSeasonMeta } from "@/lib/season-meta";

export const alt = "A Music League season's results";
export const size = OG_SIZE;
export const contentType = "image/png";

const MEDALS = ["#ffd54a", "#e3e3e3", "#f0a868"];

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await getSeasonMeta(id);

  return new ImageResponse(
    (
      <OgFrame>
        {s ? (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 48 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 560 }}>
              <div style={{ fontSize: 28, opacity: 0.75 }}>{s.seasonName}</div>
              <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.05, letterSpacing: -1.5 }}>{s.leagueName}</div>
              <div style={{ fontSize: 26, opacity: 0.75 }}>{`${s.players} players · ${s.rounds} rounds`}</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14, width: 460 }}>
              {s.podium.map((p, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 18,
                    padding: "16px 22px",
                    borderRadius: 18,
                    background: i === 0 ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.1)",
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      background: MEDALS[i],
                      color: "#3a0050",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 24,
                      fontWeight: 700,
                    }}
                  >
                    {i + 1}
                  </div>
                  <div style={{ flex: 1, fontSize: 30, fontWeight: 700, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                    {p.name}
                  </div>
                  <div style={{ fontSize: 26, opacity: 0.8 }}>{`${p.points} pts`}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ fontSize: 68, fontWeight: 700, letterSpacing: -1.5 }}>Your Music League season, finally explained.</div>
        )}
      </OgFrame>
    ),
    OG_OPTIONS,
  );
}
