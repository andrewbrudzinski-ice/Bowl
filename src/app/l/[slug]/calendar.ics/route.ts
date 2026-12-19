import type { NextRequest } from "next/server";
import { leagueSettings } from "@/domain/league-settings";
import { buildCalendar, type CalEvent } from "@/domain/ics";
import { currentSeason, leagueBySlug, leagueSeasons, resolveAccess, seasonData } from "@/server/access";
import { validCalendarKey } from "@/server/calendar-key";
import { getStore } from "@/server/db";
import { appUrl } from "@/server/mailer";

/**
 * The season's bowling nights as a calendar feed people can subscribe to (Apple/Google/Outlook), so a moved or postponed week updates
 * on their phone. Public and unlisted leagues need nothing; a private league's link carries a key (see calendar-key.ts).
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const key = req.nextUrl.searchParams.get("k");
  const found = await getStore().read((db) => {
    const league = leagueBySlug(db, slug);
    if (!league) return null;
    if (resolveAccess(db, league, null).via !== "public" && !validCalendarKey(league.id, key)) return null;
    const requested = req.nextUrl.searchParams.get("season");
    const season = (requested ? leagueSeasons(db, league.id).find((s) => s.slug === requested) : currentSeason(db, league.id)) ?? null;
    return { league, season, data: season ? seasonData(db, league.id, season.id) : null };
  }, { leagueSlug: slug });
  if (!found) return new Response("Not found.", { status: 404 });
  const { league, season, data } = found;
  const events: CalEvent[] = (data?.weeks ?? []).map((w) => {
    const playoff = w.phase === "playoff";
    const label = playoff ? `Playoffs ${w.number - (season?.regularWeeks ?? 0)}` : `Week ${w.number}`;
    const postponed = w.status === "postponed";
    return {
      uid: `${w.id}@sweeper`,
      date: w.date,
      time: leagueSettings(league).startTime,
      summary: `${league.name}: ${label}${postponed ? " (postponed)" : ""}`,
      description: postponed ? "This night has been postponed. Check the league site for the new date." : `Bowling night. Matchups and results: ${appUrl(`/l/${league.slug}/season/${season?.slug}/week/${w.number}`)}`,
      url: appUrl(`/l/${league.slug}/schedule`),
      postponed,
    };
  });
  return new Response(buildCalendar(`${league.name}${season ? ` · ${season.name}` : ""}`, events), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${slug}.ics"`,
      "Cache-Control": "private, max-age=900",
    },
  });
}
