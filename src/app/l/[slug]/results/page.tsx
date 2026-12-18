import { redirect } from "next/navigation";
import { getLeagueCtx } from "@/server/context";
import { currentWeek } from "@/server/views";

/** Old "Results" link: goes to the current week's page (or the schedule when the season has no weeks yet). */
export default async function Results({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ season?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const ctx = await getLeagueCtx(slug, sp.season);
  if (!ctx.model || !ctx.season || ctx.model.data.weeks.length === 0) redirect(`/l/${slug}/schedule${sp.season ? `?season=${encodeURIComponent(sp.season)}` : ""}`);
  redirect(`/l/${slug}/season/${ctx.season.slug}/week/${currentWeek(ctx)}`);
}
