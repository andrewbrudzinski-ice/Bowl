import type { Metadata } from "next";
import Link from "next/link";
import { searchable } from "@/domain/league-settings";
import type { CSSProperties, ReactNode } from "react";
import { Bell } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { DesktopNav, MobileNav, SeasonSwitcher, type NavItem } from "@/components/league-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { usesPartners } from "@/domain/config";
import { accentVars, resolveAccent } from "@/components/theme";
import { getLeagueCtx } from "@/server/context";
import { getStore } from "@/server/db";
import { unreadCount } from "@/server/services/content";
import { listUserLeagues } from "@/server/services/leagues";

/** League pages stay out of search results unless a public league's owner opted in (Settings → Visibility). */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const ctx = await getLeagueCtx(slug);
  if (!searchable(ctx.league)) return { robots: { index: false, follow: false } };
  return { title: { default: ctx.league.name, template: `%s · ${ctx.league.name}` }, description: ctx.league.description || `Schedule, standings and results for ${ctx.league.name}.`, robots: { index: true, follow: true } };
}

export default async function LeagueLayout({ children, params }: { children: ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await getLeagueCtx(slug);
  const store = getStore();
  const mine = ctx.actor ? await listUserLeagues(store, ctx.actor.id) : [];
  const unread = ctx.actor ? await unreadCount(store, ctx.actor.id) : 0;
  const base = `/l/${slug}`;
  const items: NavItem[] = [
    { href: base, label: "Home", icon: "home", primary: true },
    { href: `${base}/schedule`, label: "Schedule", icon: "schedule", primary: true, match: [`${base}/season`, `${base}/matchup`] },
    { href: `${base}/standings`, label: "Standings", icon: "standings", primary: true },
    { href: `${base}/bowlers`, label: "Bowlers", icon: "bowlers", primary: true },
    { href: `${base}/stats`, label: "Stats & records", icon: "stats", group: "season" },
    ...(usesPartners(ctx.cfg) ? [] : [{ href: `${base}/teams`, label: "Teams", icon: "teams", group: "season" } as NavItem]),
    { href: `${base}/timeline`, label: "Week by week", icon: "timeline", group: "season" },
    { href: `${base}/news`, label: "News", icon: "news", group: "league" },
    { href: `${base}/rules`, label: "Rules", icon: "rules", group: "league" },
    { href: `${base}/history`, label: "History", icon: "history", group: "league" },
    { href: `${base}/sheet`, label: "Score sheet (print)", icon: "sheet", group: "print" },
  ];
  if (ctx.can("league.view_admin")) items.push({ href: `${base}/admin`, label: "Manage league", icon: "admin", group: "manage" });
  // Week numbers per season, so the season switcher can stay on the same week when the other season has it.
  const seasonWeeks: Record<string, number[]> = ctx.seasons.length > 1
    ? await store.read((db) => Object.fromEntries(ctx.seasons.map((s) => [s.slug, db.weeks.filter((w) => w.seasonId === s.id).map((w) => w.number)])), { leagueId: ctx.league.id })
    : {};
  const style = accentVars(ctx.league.accent);
  const accountMenu = ctx.actor ? (
    <div className="grid gap-2">
      <div className="muted px-1 pb-1 text-[13px]">Signed in as <span className="font-semibold text-fg">{ctx.actor.name}</span></div>
      <Link href="/account" className="btn btn-sm justify-start">Account & notifications</Link>
      <Link href="/" className="btn btn-sm justify-start">My leagues</Link>
      <form action={logoutAction}><button className="btn btn-sm w-full justify-start" type="submit">Sign out</button></form>
      <div className="mt-1 border-t border-line px-1 pt-3"><div className="eyebrow mb-2">Appearance</div><ThemeToggle /></div>
    </div>
  ) : (
    <div className="grid gap-3">
      <Link href={`/login?next=${encodeURIComponent(base)}`} className="btn btn-primary btn-sm">Sign in</Link>
      <div className="border-t border-line px-1 pt-3"><div className="eyebrow mb-2">Appearance</div><ThemeToggle /></div>
    </div>
  );
  return (
    <div style={style} className="min-h-dvh pb-28 lg:pb-12">
      <header className="no-print sticky top-0 z-30 -mt-[env(safe-area-inset-top)] border-b border-line bg-bg/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="wrap flex h-16 items-center gap-3">
          <details className="relative min-w-0 shrink">
            <summary className="flex cursor-pointer items-center gap-3 rounded-xl py-1.5 pl-1 pr-3 transition-colors hover:bg-hover" aria-label="Switch league">
              <span className="metal inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[13px] font-extrabold text-[var(--accent-ink)]" aria-hidden>
                {ctx.league.logoText}
              </span>
              <span className="min-w-0 text-left leading-tight">
                <span className="block max-w-[34vw] truncate text-[15px] font-bold tracking-tight md:max-w-[240px]">{ctx.league.name}</span>
                <span className="muted block max-w-[34vw] truncate text-xs md:max-w-[240px]">{ctx.season?.name ?? "No season yet"}</span>
              </span>
            </summary>
            <div className="card absolute left-0 top-14 z-40 w-72 p-2 !shadow-[var(--shadow-lg)]">
              <div className="eyebrow px-2.5 py-1.5">Your leagues</div>
              {mine.length ? mine.map((m) => (
                <Link key={m.league.id} href={`/l/${m.league.slug}`} className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-colors hover:bg-hover" aria-current={m.league.id === ctx.league.id ? "true" : undefined}>
                  <span className="metal inline-flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-extrabold text-[#1b1304]" style={{ background: resolveAccent(m.league.accent) }}>{m.league.logoText}</span>
                  <span className="min-w-0 flex-1 truncate">{m.league.name}</span>
                </Link>
              )) : <div className="muted px-2 py-1.5 text-xs">You're browsing as a guest.</div>}
              {ctx.actor ? <Link href="/leagues/new" className="mt-1 block rounded-xl border-t border-line px-2.5 py-2.5 text-sm font-semibold text-[var(--accent-text)] transition-colors hover:bg-hover">+ Create a league</Link> : null}
            </div>
          </details>
          <div className="hidden min-w-0 flex-1 lg:block"><DesktopNav items={items} home={base} /></div>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <SeasonSwitcher seasons={ctx.seasons.map((s) => ({ slug: s.slug, name: s.name }))} weeks={seasonWeeks} current={ctx.season?.slug ?? null} slug={slug} />
            {ctx.actor ? (
              <Link href="/notifications" className="btn btn-ghost btn-sm relative !px-2" aria-label={unread ? `${unread} unread notifications` : "Notifications"}>
                <Bell size={17} aria-hidden />
                {unread ? <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-extrabold text-[var(--accent-ink)]">{unread > 9 ? "9+" : unread}</span> : null}
              </Link>
            ) : null}
            <details className="relative hidden lg:block">
              <summary className="btn btn-sm" aria-label="Account">{ctx.actor ? ctx.actor.name.split(" ")[0] : "Guest"}</summary>
              <div className="card absolute right-0 top-12 z-40 w-64 p-3 !shadow-[var(--shadow-lg)]">{accountMenu}</div>
            </details>
          </div>
        </div>
      </header>
      {ctx.anonymousView ? (
        <aside aria-label="Viewing as a guest" className="no-print border-b border-line bg-raised text-center text-[13px]">
          <div className="wrap py-1.5 muted">
            You're viewing this league as a {ctx.access.via === "link" ? "guest with a private link" : "public visitor"}. Admin tools and member info are hidden.{" "}
            {!ctx.actor ? <Link className="font-semibold text-[var(--accent-text)] underline underline-offset-4" href={`/login?next=${encodeURIComponent(base)}`}>Sign in</Link> : null}
          </div>
        </aside>
      ) : null}
      {ctx.league.isDemo ? (
        <aside aria-label="Demo data notice" className="no-print border-b border-[color-mix(in_srgb,var(--color-warn)_40%,transparent)] bg-[color-mix(in_srgb,var(--color-warn)_8%,transparent)] text-center text-[13px]">
          <div className="wrap py-1.5"><span className="font-bold text-warn">DEMO DATA</span> <span className="muted">— every name, score and result in this league is simulated.{ctx.can("demo.reset") ? <> Remove it in <Link className="underline" href={`${base}/admin/seasons`}>Manage league → Seasons</Link>.</> : null}</span></div>
        </aside>
      ) : null}
      <main id="main" className="wrap pt-8">{children}</main>
      <MobileNav items={items} home={base} extra={accountMenu} />
    </div>
  );
}
