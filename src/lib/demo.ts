import raw from "./demo-season.json";
import type { Season } from "./store";

/**
 * A made-up league for the landing page's demo Wrapped: fictional players, real songs,
 * with the Deezer details already looked up so the demo plays music.
 */
export const DEMO_SEASON = {
  id: "demo",
  ownerId: "",
  uploadedAt: "2026-04-28T00:00:00.000Z",
  fingerprint: "demo",
  ...raw,
} as unknown as Season;
