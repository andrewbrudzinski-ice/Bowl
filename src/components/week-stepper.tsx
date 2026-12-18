"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface StepperWeek {
  number: number;
  /** "Week 3" or "Playoffs 1". */
  label: string;
  /** "Jan 7" */
  date: string;
  /** Every matchup is final. */
  done: boolean;
}

/** "‹ Week 3 · Jan 7 ›" with a jump-to-week select, for choosing which night's scores to enter. */
export function WeekStepper({ slug, current, weeks }: { slug: string; current: number; weeks: StepperWeek[] }) {
  const router = useRouter();
  const idx = weeks.findIndex((w) => w.number === current);
  const href = (n: number) => `/l/${slug}/admin/scores?week=${n}`;
  const prev = idx > 0 ? weeks[idx - 1] : null;
  const next = idx >= 0 && idx < weeks.length - 1 ? weeks[idx + 1] : null;
  const here = weeks[idx];
  const arrow = "btn btn-sm !px-2";
  return (
    <nav className="mb-4 flex flex-wrap items-center gap-2" aria-label="Choose week">
      {prev ? <Link href={href(prev.number)} className={arrow} aria-label={`Previous: ${prev.label}`}><ChevronLeft size={16} aria-hidden /></Link> : <span className={`${arrow} opacity-40`} aria-hidden><ChevronLeft size={16} /></span>}
      <span className="min-w-36 text-center text-[15px] font-semibold" aria-current="page">{here ? `${here.label} · ${here.date}` : `Week ${current}`}{here?.done ? " ✓" : ""}</span>
      {next ? <Link href={href(next.number)} className={arrow} aria-label={`Next: ${next.label}`}><ChevronRight size={16} aria-hidden /></Link> : <span className={`${arrow} opacity-40`} aria-hidden><ChevronRight size={16} /></span>}
      <label className="sr-only" htmlFor="jump-week">Jump to week</label>
      <select id="jump-week" className="select !h-9 !w-44 text-[13px]" value={current} onChange={(e) => router.push(href(Number(e.target.value)))}>
        {weeks.map((w) => <option key={w.number} value={w.number}>{w.label} · {w.date}{w.done ? " ✓" : ""}</option>)}
      </select>
    </nav>
  );
}
