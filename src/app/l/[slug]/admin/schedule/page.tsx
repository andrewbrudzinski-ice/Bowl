import Link from "next/link";
import { addMatchupAction, deleteMatchupAction, drawPartnersAction, generateScheduleAction, moveMatchupAction, playoffBracketAction, shiftWeeksAction, updateWeekAction } from "@/app/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmAction } from "@/components/confirm-action";
import { WatchDrawButton } from "@/components/draw-reveal";
import { PartnerDrawForm, type DrawWeek } from "@/components/partner-draw-form";
import { ShiftWeeksForm } from "@/components/shift-weeks-form";
import { Alert, Badge, Card, CardHead, EmptyState, PageHeader } from "@/components/ui";
import { getLeagueCtx } from "@/server/context";
import { getStore } from "@/server/db";
import { participantsForSchedule, previewSchedule } from "@/server/services/season";
import { currentWeek, drawnShown, formatDate, participant } from "@/server/views";
import { usesPartners } from "@/domain/config";
import { firstEligibleWeek } from "@/domain/rulechange";
import { isOfficial } from "@/domain/types";

export const metadata = { title: "Schedule" };

export default async function ScheduleAdmin({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await getLeagueCtx(slug, undefined, "schedule.manage");
  if (!ctx.model || !ctx.season || !ctx.actor) return <Card><EmptyState title="Create a season first" /></Card>;
  const m = ctx.model;
  const season = ctx.season;
  const kind = ctx.cfg.format === "individual" ? "individual" : "team";
  const store = getStore();
  const partners = usesPartners(ctx.cfg);
  const { ids } = partners ? { ids: [] as string[] } : await store.read((db) => participantsForSchedule(db, ctx.league.id, season.id), { leagueId: ctx.league.id });
  const preview = !partners && ids.length >= 2 ? await previewSchedule(store, ctx.actor, ctx.league.id, season.id) : null;
  const weeks = [...m.data.weeks].sort((a, b) => a.number - b.number);
  const names = ids.map((id) => participant(ctx, id, kind).name);
  const options = (kind === "team" ? m.data.teams.filter((t) => t.active) : m.data.bowlers.filter((b) => b.active)).map((x) => ({ id: x.id, name: x.name }));
  // Rotating partners: which weeks can be drawn, and who can be drawn into them.
  const eligible = firstEligibleWeek(m.data);
  const drawWeeks: DrawWeek[] = weeks.filter((w) => w.phase === "regular").map((w) => {
    const ms = m.data.matchups.filter((x) => x.weekNumber === w.number);
    const locked = w.number < eligible || ms.some((x) => x.sideB != null && (x.state !== "scheduled" || m.data.scores.some((sc) => sc.matchupId === x.id)));
    return { number: w.number, label: formatDate(w.date, { weekday: "short", month: "short", day: "numeric" }), drawn: ms.length > 0, locked };
  });
  const drawBowlers = [...new Set(m.data.roster.filter((r) => r.toWeek == null).map((r) => r.bowlerId))]
    .map((id) => m.bowlerById.get(id))
    .filter((b): b is NonNullable<typeof b> => !!b && b.active)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((b) => ({ id: b.id, name: b.name }));
  const defaultWeek = (drawWeeks.find((w) => !w.locked && !w.drawn) ?? drawWeeks.find((w) => !w.locked) ?? drawWeeks[0])?.number ?? 1;
  const regularDone = m.results.filter((r) => (m.weekByNumber.get(r.weekNumber)?.phase ?? "regular") === "regular" && !r.isBye).every((r) => r.official) && m.results.length > 0;
  const hasPlayoffMatchups = m.data.matchups.some((x) => x.weekNumber > season.regularWeeks);
  const wk = currentWeek(ctx);
  const shiftWeeks = weeks.map((w) => ({ number: w.number, date: w.date, name: w.phase === "playoff" ? (w.label || `Playoffs ${w.number - season.regularWeeks}`) : `Week ${w.number}` }));
  const setupSummary = [
    !partners ? (m.data.matchups.length ? `${m.data.matchups.length} matchups scheduled` : "No schedule yet") : null,
    ctx.cfg.playoffs.enabled ? (hasPlayoffMatchups ? "playoff bracket created" : "playoffs not set up") : null,
  ].filter(Boolean).join(" · ") + ". Open to generate, add matchups or set up playoffs.";
  return (
    <div className="grid gap-6 md:gap-8">
      <PageHeader title="Schedule" eyebrow={season.name} sub="Finalized weeks are never touched." />
      {partners ? (
        <Card>
          <CardHead title="This week" />
          <div className="grid gap-3 p-5">
            <h2 className="text-[15px] font-semibold">Draw partners</h2>
            {drawBowlers.length < 4 ? <Alert tone="warn">Add at least four bowlers to this season's roster first.</Alert> : (
              <>
                <p className="muted text-[13px]">Partners are random, but nobody repeats a partner until they have bowled with everyone. Each partner earns what their pair earns ({ctx.cfg.scoring.pointsPerGame} per game won, {ctx.cfg.scoring.pointsPerSeries} for the higher total). When the pairs don't split into matches, the extra pair bowls against another pair's scores. With an odd number of bowlers, the odd bowler bowls a 1v1 against one bowler's scores. Only the extra pair and the odd bowler can earn points from those.</p>
                <PartnerDrawForm action={drawPartnersAction.bind(null, slug, season.id)} weeks={drawWeeks} bowlers={drawBowlers} defaultWeek={defaultWeek} league={ctx.league.name} />
              </>
            )}
          </div>
        </Card>
      ) : null}

      {!partners || ctx.cfg.playoffs.enabled ? (
        <details className="card">
          <summary className="cursor-pointer px-5 py-4"><span className="text-[15px] font-semibold">Season setup</span><span className="muted ml-2 text-[13px]">{setupSummary}</span></summary>
          <div className="grid gap-5 border-t border-line p-5">
            {!partners ? (
              <>
                <section aria-labelledby="gen-h" className="grid gap-3">
                  <h3 id="gen-h" className="text-[15px] font-semibold">Generate schedule</h3>
                  {ids.length < 2 ? <Alert tone="warn">Add at least two {kind === "team" ? "teams with bowlers on this season's roster" : "bowlers to this season's roster"} first.</Alert> : (
                    <>
                      <p className="text-[13px]"><b>{ids.length}</b> {kind === "team" ? "teams" : "bowlers"} will be scheduled over <b>{preview ? season.regularWeeks - preview.from + 1 : season.regularWeeks}</b> regular-season week(s) starting week <b>{preview?.from ?? 1}</b>: <span className="muted">{names.join(", ")}</span></p>
                      {preview?.warnings.map((w, i) => <Alert key={i} tone="warn">{w}</Alert>)}
                      {preview && preview.warnings.length === 0 ? <Alert tone="ok">Balanced: every pair meets the same number of times{ids.length % 2 ? "" : ", no byes"}.</Alert> : null}
                      <ActionForm action={generateScheduleAction.bind(null, slug, season.id)} submit={m.data.matchups.length ? "Replace unplayed matchups with a new schedule" : "Generate schedule"} className="flex flex-wrap items-end gap-3">
                        <div className="field"><label htmlFor="from">Start at week</label><input id="from" name="from" type="number" min={1} max={season.regularWeeks} defaultValue={preview?.from ?? 1} className="input !w-24" /></div>
                        <span className="help max-w-md">Replaces only matchups with no scores. It refuses if any week from here on has drafts or results.</span>
                      </ActionForm>
                    </>
                  )}
                </section>
                <section aria-labelledby="add-h" className="grid gap-3 border-t border-line pt-5">
                  <h3 id="add-h" className="text-[15px] font-semibold">Add a matchup</h3>
                  <ActionForm action={addMatchupAction.bind(null, slug, season.id)} submit="Add matchup" reset className="flex flex-wrap items-end gap-2">
                    <div className="field"><label htmlFor="mw">Week</label><select id="mw" name="week" className="select !w-24">{weeks.map((w) => <option key={w.number} value={w.number}>{w.number}</option>)}</select></div>
                    <div className="field"><label htmlFor="ma">{kind === "team" ? "Team" : "Bowler"} A</label><select id="ma" name="a" className="select !w-44">{options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></div>
                    <div className="field"><label htmlFor="mb">Opponent</label><select id="mb" name="b" className="select !w-44"><option value="">Bye</option>{options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></div>
                  </ActionForm>
                </section>
              </>
            ) : null}
            {ctx.cfg.playoffs.enabled ? (
              <section aria-labelledby="po-h" className={`grid gap-3 ${partners ? "" : "border-t border-line pt-5"}`}>
                <h3 id="po-h" className="text-[15px] font-semibold">Playoffs</h3>
                <div className="flex flex-wrap items-center gap-3 text-[13px]">
                  <span className="muted">Top {ctx.cfg.playoffs.qualifiers} seed a single-elimination bracket. Later rounds are created automatically as rounds finish.</span>
                  {hasPlayoffMatchups ? <Badge tone="info">BRACKET CREATED</Badge> : <ConfirmAction className="btn btn-primary btn-sm" action={playoffBracketAction.bind(null, slug, season.id, !regularDone)} confirm={regularDone ? "Create the playoff bracket from the final standings?" : "Regular-season matchups are still unfinalized. Seed the bracket from the CURRENT standings anyway?"}>Generate bracket</ConfirmAction>}
                </div>
              </section>
            ) : null}
          </div>
        </details>
      ) : null}

      <section aria-labelledby="all-weeks" className="grid gap-3">
        <h2 id="all-weeks" className="text-[17px] font-bold">All weeks</h2>
        {weeks.length === 0 ? <p className="muted text-[13px]">No weeks yet.</p> : null}
        {weeks.map((w) => {
          const rs = m.results.filter((r) => r.weekNumber === w.number);
          const when = `${w.phase === "playoff" ? "Playoffs" : "Week"} ${w.number} · ${formatDate(w.date, { weekday: "short", month: "short", day: "numeric" })}`;
          return (
            <details key={w.id} className="card" open={w.number === wk}>
              <summary className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3">
                <span className="text-[15px] font-semibold">{when}</span>
                {m.isSettingWeek(w.number) ? <Badge tone="info" title="Bowled scratch. Counts toward averages and handicaps, not the standings.">HANDICAP WEEK</Badge> : null}
                <Badge tone={w.status === "completed" ? "win" : w.status === "postponed" ? "warn" : "neutral"}>{w.status.replace("_", " ").toUpperCase()}</Badge>
                <span className="muted text-[13px]">{rs.length === 0 ? "No matchups" : `${rs.length} matchup${rs.length === 1 ? "" : "s"}`}</span>
              </summary>
              <div className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-2 text-[13px]">
                <Link className="text-[var(--accent-text)]" href={`/l/${slug}/admin/scores?week=${w.number}`}>Scores →</Link>
                {partners && rs.length ? <WatchDrawButton matches={drawnShown(ctx, w.number)} week={w.number} league={ctx.league.name} label="Watch the draw" /> : null}
              </div>
              <details className="border-t border-line"><summary className="muted cursor-pointer px-5 py-2 text-[13px] hover:text-fg">Reschedule</summary>
                <div className="grid gap-5 px-5 pb-4">
                  <ShiftWeeksForm action={shiftWeeksAction.bind(null, slug, season.id)} week={w.number} weeks={shiftWeeks} />
                  <ActionForm action={updateWeekAction.bind(null, slug, season.id, w.number)} submit="Save status" className="flex flex-wrap items-end gap-2">
                    <div className="field"><label htmlFor={`s${w.number}`}>Status</label><select id={`s${w.number}`} name="status" defaultValue={w.status} className="select !w-56"><option value="scheduled">Scheduled</option><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="postponed">Postponed (not bowling this date)</option></select></div>
                  </ActionForm>
                </div>
              </details>
              {rs.length === 0 ? <p className="muted border-t border-line px-5 py-3 text-[13px]">No matchups.</p> : (
                <ul className="divide-y divide-line border-t border-line">{rs.map((r) => (
                  <li key={r.matchup.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2 text-[13px]">
                    <span><Link className="font-semibold hover:underline" href={`/l/${slug}/matchup/${r.matchup.id}`}>{participant(ctx, r.a.participantId, kind).name}{r.b ? ` vs ${participant(ctx, r.b.participantId, kind).name}${r.guest ? "’s scores" : ""}` : partners ? " sits out" : " — bye"}</Link> {r.guest ? <Badge tone="info">{r.a.lineup.length === 1 ? "1V1" : "EXTRA COMPARISON"}</Badge> : null} {r.official && !r.isBye ? <Badge tone="win">FINAL</Badge> : r.matchup.state !== "scheduled" ? <Badge tone="warn">{r.matchup.state.replace("_", " ").toUpperCase()}</Badge> : null}</span>
                    {!isOfficial(r.matchup.state) || r.isBye ? (
                      <details className="text-[13px]">
                        <summary className="muted cursor-pointer hover:text-fg">Edit<span className="sr-only"> this matchup</span></summary>
                        <span className="mt-2 flex flex-wrap items-center gap-2">
                          {!r.isBye && !partners ? <ActionForm action={moveMatchupAction.bind(null, slug, r.matchup.id)} submit="Move" submitClass="btn btn-sm" className="flex items-center gap-1.5"><label className="sr-only" htmlFor={`mv${r.matchup.id}`}>Move to week</label><select id={`mv${r.matchup.id}`} name="week" className="select !h-8 !w-20 text-[13px]" defaultValue={w.number}>{weeks.map((x) => <option key={x.number} value={x.number}>{x.number}</option>)}</select></ActionForm> : null}
                          <ConfirmAction className="btn btn-danger btn-sm" action={deleteMatchupAction.bind(null, slug, r.matchup.id)} confirm="Remove this matchup from the schedule? This can't be undone.">Remove</ConfirmAction>
                        </span>
                      </details>
                    ) : <span className="faint text-[13px]">Finalized — reopen to change</span>}
                  </li>
                ))}</ul>
              )}
            </details>
          );
        })}
      </section>
    </div>
  );
}
