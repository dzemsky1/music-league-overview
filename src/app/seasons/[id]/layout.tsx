import type { Metadata } from "next";
import { getSeasonMeta } from "@/lib/season-meta";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const s = await getSeasonMeta(id);
  if (!s) return { title: "Season not found" };
  const title = `${s.leagueName} · ${s.seasonName}`;
  const champ = s.podium[0];
  const description = champ
    ? `${champ.name} won with ${champ.points} points. See the standings, the awards, and who voted for who.`
    : "See the standings, the awards, and who voted for who.";
  return { title, description, openGraph: { title, description }, twitter: { title, description } };
}

export default function SeasonLayout({ children }: { children: React.ReactNode }) {
  return children;
}
