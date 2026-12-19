import type { MetadataRoute } from "next";
import { searchable } from "@/domain/league-settings";
import { getStore } from "@/server/db";

export const dynamic = "force-dynamic";

/** The site's own pages, plus the main pages of every public league whose owner allowed search listing. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const own = ["", "/login", "/register", "/privacy", "/terms"].map((p) => ({ url: `${base}${p}`, changeFrequency: "monthly" as const, priority: p === "" ? 1 : 0.4 }));
  const slugs = await getStore().read((db) => db.leagues.filter((l) => !l.archivedAt && searchable(l)).map((l) => l.slug), { publicLeagues: true });
  const leaguePages = slugs.flatMap((slug) => ["", "/schedule", "/standings", "/stats"].map((p) => ({ url: `${base}/l/${slug}${p}`, changeFrequency: "daily" as const, priority: p === "" ? 0.7 : 0.5 })));
  return [...own, ...leaguePages];
}
