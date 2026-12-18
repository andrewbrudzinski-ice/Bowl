"use client";
import { useId, useState } from "react";
import { ActionForm } from "@/components/action-form";
import type { ActionState } from "@/app/actions/util";
import { addDays, daysBetween, isIsoDate } from "@/domain/dates";

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;
export interface ShiftWeek {
  number: number;
  date: string;
  /** "Week 3", or "Playoffs · Round 1". */
  name: string;
}

const show = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/**
 * Reschedule one week. By default that week and every week after it move together, so the gaps between weeks stay as they are (a skipped
 * holiday pushes the rest of the season back); "Only this week" moves just that one. The preview says exactly where things land before
 * anything is saved.
 */
export function ShiftWeeksForm({ action, weeks, week: number }: { action: Action; weeks: ShiftWeek[]; week: number }) {
  const uid = useId();
  const [scope, setScope] = useState<"from" | "only">("from");
  const idx = Math.max(0, weeks.findIndex((w) => w.number === number));
  const week = weeks[idx];
  const [value, setValue] = useState(week.date);
  const later = weeks.slice(idx + 1);
  const previous = weeks[idx - 1];
  const next = weeks[idx + 1];
  const days = isIsoDate(value) ? daysBetween(week.date, value) : null;
  const unit = (n: number) => `${Math.abs(n)} day${Math.abs(n) === 1 ? "" : "s"} ${n < 0 ? "earlier" : "later"}`;
  const moveAll = scope === "from" && idx === 0;
  const warn =
    days === null || days === 0 ? null
    : previous && value <= previous.date ? `Heads up: that is on or before ${previous.name} (${show(previous.date)}).`
    : scope === "only" && next && value >= next.date ? `Heads up: that is on or after ${next.name} (${show(next.date)}).`
    : null;
  return (
    <ActionForm action={action} submit={moveAll ? "Move all weeks" : "Change date"} className="grid gap-3">
      <input type="hidden" name="week" value={week.number} />
      <div className="field">
        <label htmlFor={`${uid}-date`}>New date for {week.name}</label>
        <input id={`${uid}-date`} name="date" type="date" required value={value} onChange={(e) => setValue(e.target.value)} className="input !w-44" aria-describedby={`${uid}-preview`} />
      </div>
      {later.length ? (
        <fieldset className="grid gap-1.5">
          <legend className="label">What moves</legend>
          <label className="check"><input type="radio" name="scope" value="from" checked={scope === "from"} onChange={() => setScope("from")} />This and every later week (the gaps stay the same)</label>
          <label className="check"><input type="radio" name="scope" value="only" checked={scope === "only"} onChange={() => setScope("only")} />Only this week</label>
        </fieldset>
      ) : null}
      <p id={`${uid}-preview`} className="help" aria-live="polite" data-shift-preview>
        {days === null ? "Pick a date to see where the weeks would land." : days === 0 ? `${week.name} is on ${show(week.date)} now. Pick a different date to change it.` : scope === "only" || later.length === 0 ? (
          <>{week.name} would move from {show(week.date)} to <b>{show(value)}</b>. The other weeks stay where they are.</>
        ) : (
          <>{week.name} would move from {show(week.date)} to <b>{show(value)}</b>, and the {later.length} week{later.length === 1 ? "" : "s"} after it move with it: every one moves {unit(days)}. The last, {weeks[weeks.length - 1].name}, goes from {show(weeks[weeks.length - 1].date)} to <b>{show(addDays(weeks[weeks.length - 1].date, days))}</b>.</>
        )}
        {warn ? <span className="mt-1 block text-warn">{warn}</span> : null}
      </p>
    </ActionForm>
  );
}
