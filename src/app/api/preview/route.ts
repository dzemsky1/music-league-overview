/**
 * Fresh 30-second preview links for Deezer tracks. Deezer signs these links and they expire,
 * so Wrapped asks for them each time it opens rather than saving them.
 */

const MAX_IDS = 80;
const CONCURRENCY = 4;
/** Deezer allows about 50 requests per 5 seconds. */
const GAP_MS = 110;

let lastCall = 0;
async function preview(id: string): Promise<string | null> {
  const wait = lastCall + GAP_MS - Date.now();
  lastCall = Math.max(Date.now(), lastCall + GAP_MS);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  const res = await fetch(`https://api.deezer.com/track/${id}`, { headers: { "User-Agent": "league-wrapped/0.1" } });
  const json: { preview?: string; error?: unknown } | null = res.ok ? await res.json().catch(() => null) : null;
  return json && !json.error && json.preview ? json.preview : null;
}

export async function GET(request: Request) {
  const ids = [...new Set((new URL(request.url).searchParams.get("ids") ?? "").split(","))]
    .filter((id) => /^\d+$/.test(id))
    .slice(0, MAX_IDS);
  const results: Record<string, string | null> = {};
  let next = 0;
  async function worker() {
    while (next < ids.length) {
      const id = ids[next++];
      results[id] = await preview(id).catch(() => null);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  // Links last a while; let the CDN reuse them for a few minutes.
  return Response.json({ results }, { headers: { "Cache-Control": "public, s-maxage=600" } });
}
