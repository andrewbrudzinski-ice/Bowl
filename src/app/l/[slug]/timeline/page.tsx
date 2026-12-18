import Link from "next/link";
import { Trophy } from "lucide-react";
import { championOf } from "@/domain/awards";
import { buildRecordBook, recordsBrokenInWeek } from "@/domain/records";
import { computeStandings, standingsScope } from "@/domain/standings";
import { seasonParam } from "@/components/links";
import { Badge, Card, EmptyState, PageHeader, NoSeason } from "@/components/ui";
import { getLeagueCtx } from "@/server/context";
import { allModels, formatDate, participant } from "@/server/views";
import { fmtPts } from "@/domain/math";

export const metadata = { title: "Week by week" };

export default async function Timeline({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ season?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const ctx = await getLeagueCtx(slug, sp.season);
  if (!ctx.model || !ctx.season) return <NoSeason slug={slug} canManage={ctx.can("season.manage")} what="This page follows a season week by week." />;
  const m = ctx.model;
  const kind = ctx.cfg.format === "individual" ? "individual" : "team";
  const scope = standingsScope(ctx.cfg);
  const book = buildRecordBook(await allModels(ctx));
  const weeks = [...m.data.weeks].sort((a, b) => a.number - b.number).filter((w) => m.results.some((r) => r.weekNumber === w.number));
  const champ = championOf(m);
  const sq = seasonParam(ctx);
  let prevRows = computeStandings(m, { scope, throughWeek: 0 }).rows;
  return (
    <div>
      <PageHeader title="Week by week" eyebrow={ctx.season.name} sub="The season as it unfolded: results, movement in the standings, records and streaks. Open any week for its full recap." />
      {weeks.length === 0 ? <Card><EmptyState title="Nothing to show yet" action={<Link href={`/l/${slug}/schedule${sq ? `?season=${sq}` : ""}`} className="btn">See the schedule</Link>}>Weeks show up here once matchups are scheduled and scores come in.</EmptyState></Card> : (
        <ol className="relative grid gap-10 border-l border-line-strong pl-7">
          {weeks.map((w) => {
            const rs = m.results.filter((r) => r.weekNumber === w.number && !r.isBye);
            const done = rs.length > 0 && rs.every((r) => r.official);
            const any = rs.some((r) => r.official);
            const rows = any && w.phase === "regular" ? computeStandings(m, { scope, throughWeek: w.number }).rows : null;
            const movers = rows ? rows.map((r) => ({ r, d: (prevRows.find((p) => p.id === r.id)?.rank ?? r.rank) - r.rank })).filter((x) => Math.abs(x.d) >= 2).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 2) : [];
            const leaderChanged = rows && prevRows[0] && prevRows[0].played > 0 && rows[0] && rows[0].id !== prevRows[0].id && !rows[0].fullyTied;
            const streaks = rows ? rows.filter((r) => r.streak.type === "W" && r.streak.count >= 3).slice(0, 2) : [];
            const broken = any ? recordsBrokenInWeek(book, ctx.season!.id, w.number).filter((x) => x.kind === "new") : [];
            const tl = { rows, prev: prevRows };
            if (rows) prevRows = rows;
            void tl;
            return (
              <li key={w.number} className="relative">
                <span className="absolute -left-[35px] top-1 h-3.5 w-3.5 rounded-full border-[3px] border-bg bg-[var(--accent)]" aria-hidden />
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <h2 className="text-[18px] font-extrabold tracking-tight"><Link className="hover:underline" href={`/l/${slug}/season/${ctx.season!.slug}/week/${w.number}`}>{w.phase === "playoff" ? `Playoffs · ${w.label.replace(/^Playoffs · /, "")}` : `Week ${w.number}`}</Link></h2>
                  <span className="muted text-[13px]">{formatDate(w.date, { month: "short", day: "numeric" })}</span>
                  {done ? <Badge tone="win">FINAL</Badge> : any ? <Badge tone="warn">PARTIAL</Badge> : <Badge>UPCOMING</Badge>}
                  {m.isSettingWeek(w.number) ? <Badge tone="info" title="Bowled scratch. Counts toward averages and handicaps, not the standings.">HANDICAP WEEK</Badge> : null}
                </div>
                {m.isSettingWeek(w.number) ? <p className="muted -mt-2 mb-4 text-[13px]">Handicap week: bowled scratch to set averages and handicaps. No standings points.</p> : null}
                <Card>
                  <ul className="divide-y divide-line">{rs.map((r) => { const a = participant(ctx, r.a.participantId, kind, sq); const b = participant(ctx, r.b!.participantId, kind, sq); const win = r.official && !r.settingWeek ? (r.winner === "A" ? a.name : r.winner === "B" && !r.guest ? b.name : null) : null; return (
                    <li key={r.matchup.id} className="flex items-baseline justify-between gap-4 px-5 py-3.5 text-[14px]"><Link href={`/l/${slug}/matchup/${r.matchup.id}`} className="min-w-0 truncate hover:underline"><span className={win === a.name ? "font-bold" : ""}>{a.name}</span> <span className="muted">vs</span> <span className={win === b.name ? "font-bold" : ""}>{b.name}</span></Link><span className="num muted shrink-0">{r.official ? (r.settingWeek ? "handicap week · no points" : r.guest ? `${fmtPts(r.a.points)} pts · extra comparison` : `${fmtPts(r.a.points)}–${fmtPts(r.b!.points)}${win ? ` · ${win} won` : r.winner === "tie" ? " · tie" : ""}`) : "not final"}</span></li>); })}</ul>
                  {(leaderChanged || movers.length || streaks.length || broken.length) ? (
                    <ul className="grid gap-2 border-t border-line bg-[color-mix(in_srgb,var(--color-raised)_55%,transparent)] px-5 py-4 text-[13px]">
                      {leaderChanged ? <li><b>New leader:</b> {rows![0].name} take over first place.</li> : null}
                      {movers.map(({ r, d }) => <li key={r.id} className="muted">{r.name} {d > 0 ? "climbed" : "fell"} {Math.abs(d)} places to #{r.rank}</li>)}
                      {streaks.map((r) => <li key={r.id} className="muted">{r.name} have won {r.streak.count} straight</li>)}
                      {broken.map((x, i) => <li key={i}><b>Record:</b> {x.item.title} — {x.event.holderName}, {x.event.detail}</li>)}
                    </ul>
                  ) : null}
                </Card>
              </li>
            );
          })}
          {champ ? <li className="relative"><span className="absolute -left-[35px] top-1 h-3.5 w-3.5 rounded-full border-[3px] border-bg bg-warn" aria-hidden /><Card><div className="flex items-center gap-3 p-5"><Trophy className="text-warn" aria-hidden /><div><div className="eyebrow">Champion</div><div className="text-[16px] font-bold">{champ.name}</div><div className="muted text-[13px]">{champ.how}</div></div></div></Card></li> : null}
        </ol>
      )}
    </div>
  );
}
