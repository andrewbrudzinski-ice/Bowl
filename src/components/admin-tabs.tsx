"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export interface AdminTabItem {
  href: string;
  label: string;
  group: "primary" | "more";
}

/**
 * Commissioner navigation: the everyday pages as tabs, the rest behind a "More" disclosure that opens in the page flow (so it can't be
 * clipped on a phone). The current page is highlighted, and when it lives in More the More button is highlighted and names it.
 */
export function AdminTabs({ items, base }: { items: AdminTabItem[]; base: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const current = (href: string) => (href === base ? pathname === base : pathname === href || pathname.startsWith(`${href}/`));
  const primary = items.filter((i) => i.group === "primary");
  const more = items.filter((i) => i.group === "more");
  const active = more.find((i) => current(i.href));
  // Close after navigating, on Escape, and when focus or a click leaves the menu.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); wrap.current?.querySelector<HTMLElement>("button")?.focus(); } };
    const down = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", key);
    document.addEventListener("mousedown", down);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("mousedown", down); };
  }, [open]);
  return (
    <nav className="mb-8 border-b border-line pb-3" aria-label="Commissioner sections">
      <div ref={wrap}>
        <div className="flex flex-wrap gap-1">
          {primary.map((i) => (
            <Link key={i.href} href={i.href} className="tab !px-3 sm:!px-3.5" aria-current={current(i.href) ? "page" : undefined}>{i.label}</Link>
          ))}
          {more.length ? (
            <button type="button" className="tab !px-3 sm:!px-3.5" data-active={active ? "true" : undefined} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((o) => !o)}>
              {active ? <>More<span className="sr-only">, current page: {active.label}</span><span aria-hidden className="muted ml-1 font-normal">· {active.label}</span></> : "More"}
              <ChevronDown size={14} aria-hidden className={`ml-1 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
          ) : null}
        </div>
        {more.length ? (
          <ul id={panelId} className={`${open ? "flex" : "hidden"} mt-2 flex-wrap gap-1 rounded-[14px] border border-line bg-surface p-1.5`}>
            {more.map((i) => (
              <li key={i.href}><Link href={i.href} className="tab" aria-current={current(i.href) ? "page" : undefined}>{i.label}</Link></li>
            ))}
          </ul>
        ) : null}
      </div>
    </nav>
  );
}
