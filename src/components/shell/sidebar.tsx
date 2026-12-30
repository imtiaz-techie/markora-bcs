"use client";

import { ArrowLeftRight, Crown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand";
import { cn } from "@/lib/utils";
import { isActive, NAV, type Area, type NavEntry, type ShellUser } from "./nav-config";

const focus = "outline-none focus-visible:ring-2 focus-visible:ring-violet";

function NavigationItem({ item, active, collapsed, onNavigate }: { item: NavEntry; active: boolean; collapsed?: boolean; onNavigate?: () => void }) {
  return (
    <Link
      href={item.href} onClick={onNavigate} aria-current={active ? "page" : undefined} aria-label={collapsed ? item.label : undefined} title={collapsed ? item.label : undefined}
      className={cn(
        "group relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-navy-muted transition-colors hover:bg-navy-raised hover:text-navy-ink", focus,
        collapsed && "justify-center px-0",
        active && "bg-navy-raised text-navy-ink",
      )}
    >
      {active && <span aria-hidden="true" className="absolute inset-y-2.5 -left-3 w-1 rounded-r-full bg-violet" />}
      <item.icon className={cn("size-[1.125rem] shrink-0 transition-colors", active && "text-violet")} aria-hidden="true" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );
}

/** Navigation on the navy surface. The desktop sidebar and the phone drawer both use it. */
export function Sidebar({ area, user, plan, planNote, collapsed, onNavigate, footer }: {
  area: Area; user: ShellUser; plan?: "FREE" | "PRO"; planNote?: string; collapsed?: boolean; onNavigate?: () => void; footer?: React.ReactNode;
}) {
  const path = usePathname();
  const { home, groups } = NAV[area];
  return (
    <div className="flex min-h-full flex-col px-3 pb-4 text-navy-ink">
      <div className={cn("flex h-16 shrink-0 items-center gap-2 px-2", collapsed && "justify-center px-0")}>
        <Logo href={home} tone="navy" compact={collapsed} />
        {area === "admin" && !collapsed && <span className="rounded-md bg-navy-raised px-1.5 py-0.5 text-xs font-semibold text-violet">Admin</span>}
      </div>
      <nav aria-label={area === "admin" ? "Admin" : "Dashboard"} className="mt-2 space-y-5">
        {groups.map((g, i) => (
          <div key={g.title ?? i}>
            {g.title && (collapsed ? <hr className="mx-3 mb-3 border-navy-line" /> : <p className="mb-1.5 px-3 text-xs font-medium text-navy-muted/80">{g.title}</p>)}
            <ul className="space-y-0.5">{g.items.map((it) => <li key={it.href}><NavigationItem item={it} active={isActive(area, path, it.href)} collapsed={collapsed} onNavigate={onNavigate} /></li>)}</ul>
          </div>
        ))}
      </nav>
      <div className="mt-auto space-y-3 pt-6">
        {plan && !collapsed && (
          <Link href="/dashboard/subscription" onClick={onNavigate} className={cn("block rounded-xl border border-navy-line bg-navy-raised p-3.5 transition-colors hover:border-violet/60", focus)}>
            <span className="flex items-center gap-2 text-sm font-semibold"><Crown className={cn("size-4", plan === "PRO" ? "text-violet" : "text-navy-muted")} aria-hidden="true" />{plan === "PRO" ? "Pro plan" : "Free plan"}</span>
            <span className="mt-1 block text-xs leading-relaxed text-navy-muted">{planNote}</span>
            {plan === "FREE" && <span className="mt-2 block text-xs font-semibold text-violet">See what Pro adds</span>}
          </Link>
        )}
        {user.role === "ADMIN" && (
          <Link href={area === "admin" ? "/dashboard" : "/admin"} onClick={onNavigate} title={collapsed ? "Switch panel" : undefined} className={cn("flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-navy-muted hover:bg-navy-raised hover:text-navy-ink", focus, collapsed && "justify-center px-0")}>
            <ArrowLeftRight className="size-[1.125rem] shrink-0" aria-hidden="true" /><span className={cn(collapsed && "sr-only")}>{area === "admin" ? "Open student view" : "Open admin panel"}</span>
          </Link>
        )}
        {footer}
      </div>
    </div>
  );
}
