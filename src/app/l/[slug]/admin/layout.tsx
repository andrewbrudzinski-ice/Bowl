import Link from "next/link";
import type { ReactNode } from "react";
import { usesPartners } from "@/domain/config";
import { getLeagueCtx } from "@/server/context";
import { AdminTabs } from "@/components/admin-tabs";

export default async function AdminLayout({ children, params }: { children: ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await getLeagueCtx(slug, undefined, "league.view_admin");
  const base = `/l/${slug}/admin`;
  // Four everyday tabs, then the rarely used pages behind "More". Each item is shown only if the viewer may use that page.
  const items = [
    { href: base, label: "Overview", show: true, group: "primary" },
    { href: `${base}/scores`, label: "Scores", show: ctx.can("scores.enter"), group: "primary" },
    { href: `${base}/schedule`, label: "Schedule", show: ctx.can("schedule.manage"), group: "primary" },
    { href: `${base}/roster`, label: "Roster", show: ctx.can("roster.manage"), group: "primary" },
    { href: `${base}/news`, label: "News", show: ctx.can("announcements.post"), group: "more" },
    { href: `${base}/members`, label: "Members", show: ctx.can("members.invite_basic"), group: "more" },
    { href: `${base}/seasons`, label: "Season", show: ctx.can("season.manage"), group: "more" },
    { href: `${base}/settings`, label: "Settings", show: ctx.can("settings.general") || ctx.can("settings.rules"), group: "more" },
    { href: `${base}/data`, label: "Data", show: ctx.can("data.export"), group: "more" },
    { href: `${base}/audit`, label: "Change history", show: ctx.can("audit.view"), group: "more" },
  ].filter((i) => i.show).map(({ href, label, group }) => ({ href, label, group: group as "primary" | "more" }));
  return (
    <div>
      <p className="muted mb-4 text-[13px]">Viewing as commissioner · <Link href={`/l/${slug}`} className="underline hover:text-fg">Back to league</Link></p>
      <AdminTabs items={items} base={base} />
      {children}
    </div>
  );
}
