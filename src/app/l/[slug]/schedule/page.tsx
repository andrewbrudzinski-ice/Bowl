import Link from "next/link";
import { Scoreboard } from "@/components/scoreboard";
import { Badge, Card, CardHead, EmptyState, PageHeader, NoSeason } from "@/components/ui";
import { getLeagueCtx } from "@/server/context";
import { currentWeek, formatDate, participant, recordsEntering } from "@/server/views";
import { seasonParam } from "@/components/links";
import { CalendarLink } from "@/components/calendar-link";
import { calendarKey } from "@/server/calendar-key";

export const metadata = { title: "Schedule" };

export default async function Schedule({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ season?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const ctx = await getLeagueCtx(slug, sp.season);
  if (!ctx.model || !ctx.season) return <NoSeason slug={slug} canManage={ctx.can("season.manage")} what="The schedule appears once the league has a season." />;
  const m = ctx.model;
  const kind = ctx.cfg.format === "individual" ? "individual" : "team";
  const cur = currentWeek(ctx);
  const weeks = [...m.data.weeks].sort((a, b) => a.number - b.number);
  const sq = seasonParam(ctx);
  return (
    <div>
      <PageHeader title="Schedule" eyebrow={ctx.season.name} sub="Every week of the season. Tap a week for its full recap, or a matchup for the box score." actions={<>{ctx.season.status === "active" && weeks.some((w) => w.number === cur) ? <a href={`#week-${cur}`} className="btn btn-sm">Jump to this week</a> : null}{ctx.can("schedule.manage") ? <Link href={`/l/${slug}/admin/schedule`} className="btn btn-sm">Edit schedule</Link> : null}</>} />
      <CalendarLink href={`/l/${slug}/calendar.ics${ctx.league.visibility === "public" ? "" : `?k=${calendarKey(ctx.league.id)}`}${ctx.league.visibility === "public" ? (sp.season ? `?season=${sp.season}` : "") : (sp.season ? `&season=${sp.season}` : "")}`} />
      {m.data.matchups.length === 0 ? (
        <Card><EmptyState title="No schedule yet" action={ctx.can("schedule.manage") ? <Link className="btn btn-primary" href={`/l/${slug}/admin/schedule`}>Build the schedule</Link> : undefined}>{ctx.can("schedule.manage") ? "Add teams and rosters, then generate a round robin or enter matchups by hand." : "The commissioner hasn't published the schedule yet."}</EmptyState></Card>
      ) : (
        <div className="grid gap-6 md:gap-8">
          {weeks.map((w) => {
            const rs = m.results.filter((r) => r.weekNumber === w.number);
            const rec = recordsEntering(ctx, w.number);
            const done = rs.filter((r) => !r.isBye).length > 0 && rs.filter((r) => !r.isBye).every((r) => r.official);
            return (
              <section key={w.id} id={`week-${w.number}`} aria-labelledby={`h${w.number}`}>
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <h2 id={`h${w.number}`} className="text-[15px] font-bold"><Link href={`/l/${slug}/season/${ctx.season!.slug}/week/${w.number}`} className="hover:underline">{w.phase === "playoff" ? `Playoffs · ${w.label.replace(/^Playoffs · /, "")}` : `Week ${w.number}`}</Link></h2>
                  <span className="muted text-[13px]">{formatDate(w.date, { weekday: "short", month: "short", day: "numeric" })}</span>
                  {w.number === cur && ctx.season!.status === "active" ? <Badge tone="accent">THIS WEEK</Badge> : null}
                  {done ? <Badge tone="win">COMPLETE</Badge> : null}
                  {w.status === "postponed" ? <Badge tone="warn">POSTPONED</Badge> : null}
                  {m.isSettingWeek(w.number) ? <Badge tone="info" title="Bowled scratch. Counts toward averages and handicaps, not the standings.">HANDICAP WEEK</Badge> : null}
                </div>
                {m.isSettingWeek(w.number) ? <p className="muted -mt-2 mb-4 text-[13px]">Handicap week: bowled scratch to set averages and handicaps. No standings points.</p> : null}
                {rs.length === 0 ? <p className="muted text-[13px]">No matchups scheduled{w.phase === "playoff" ? " yet — the bracket is set when the previous round finishes." : "."}</p> : (() => {
                  const grid = (
                    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                      {rs.map((r) => <Scoreboard key={r.matchup.id} r={r} a={participant(ctx, r.a.participantId, kind, sq)} b={r.b ? participant(ctx, r.b.participantId, kind, sq) : undefined} recA={rec.get(r.a.participantId)} recB={r.b ? rec.get(r.b.participantId) : undefined} href={`/l/${slug}/matchup/${r.matchup.id}`} compact />)}
                    </div>
                  );
                  // Finished weeks fold away (the current week stays open); the matchups are still one tap away.
                  if (!done || w.number === cur) return grid;
                  const n = rs.filter((r) => !r.isBye).length;
                  return (
                    <details className="group">
                      <summary className="btn btn-sm mb-4 cursor-pointer">Show {n} matchup{n === 1 ? "" : "s"}</summary>
                      {grid}
                    </details>
                  );
                })()}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
