"use client";

import { LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { apiFetch, useAction } from "@/lib/client";
import { SIDEBAR_COOKIE } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Notice } from "@/server/notices";
import { initials, isActive, NAV, type Area, type ShellUser } from "./nav-config";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function AppShell({ area, user, plan, planNote, notices, startCollapsed, children }: {
  area: Area; user: ShellUser; plan?: "FREE" | "PRO"; planNote?: string; notices: Notice[]; startCollapsed: boolean; children: React.ReactNode;
}) {
  const path = usePathname();
  const router = useRouter();
  const { pending, run } = useAction();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(startCollapsed);
  const logout = async () => { if (await run(() => apiFetch("/api/auth/logout", "POST"))) { router.replace("/login"); router.refresh(); } };
  // A cookie, so the server already draws the right width on the next load.
  const toggle = () => { document.cookie = `${SIDEBAR_COOKIE}=${collapsed ? "open" : "collapsed"}; path=/; max-age=31536000; samesite=lax`; setCollapsed(!collapsed); };
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <div className="flex-1 lg:flex">
      <aside className={cn("sticky top-0 hidden h-dvh shrink-0 overflow-x-hidden overflow-y-auto bg-navy transition-[width] duration-200 [scrollbar-color:var(--navy-line)_transparent] [scrollbar-width:thin] lg:block dark:border-r dark:border-navy-line", collapsed ? "w-[4.5rem]" : "w-64")}>
        <Sidebar area={area} user={user} plan={plan} planNote={planNote} collapsed={collapsed} />
      </aside>
      <div className="min-w-0 flex-1">
        <Topbar area={area} user={user} plan={plan} notices={notices} onMenu={() => setOpen(true)} onLogout={logout} pending={pending}
          toggle={<Button variant="ghost" size="icon" className="-ml-2 text-muted-foreground max-lg:hidden" aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={toggle}><Icon className="size-4.5" /></Button>} />
        <main className={cn("mx-auto w-full px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-16", area === "admin" ? "max-w-[96rem]" : "max-w-[80rem]")}>{children}</main>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-[18rem] max-w-[85vw] gap-0 overflow-y-auto border-navy-line bg-navy text-navy-ink [&>[data-slot=sheet-close]]:text-navy-muted [&>[data-slot=sheet-close]]:hover:bg-navy-raised [&>[data-slot=sheet-close]]:hover:text-navy-ink">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <Sidebar area={area} user={user} plan={plan} planNote={planNote} onNavigate={() => setOpen(false)} footer={
            <div className="flex items-center gap-3 border-t border-navy-line px-1 pt-4">
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-navy-line text-xs font-semibold">{initials(user.fullName)}</span>
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{user.fullName}</p><p className="truncate text-xs text-navy-muted">{user.email}</p></div>
              <Button variant="ghost" size="icon" aria-label="Log out" disabled={pending} onClick={logout} className="text-navy-muted hover:bg-navy-raised hover:text-navy-ink"><LogOut /></Button>
            </div>
          } />
        </SheetContent>
      </Sheet>

      <nav aria-label="Quick links" className="fixed inset-x-0 bottom-0 z-30 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="mx-auto flex max-w-lg px-1">
          {NAV[area].groups.flatMap((g) => g.items).filter((i) => i.short).map((it) => {
            const active = isActive(area, path, it.href);
            return (
              <li key={it.href} className="min-w-0 flex-1">
                <Link href={it.href} aria-current={active ? "page" : undefined} className={cn("flex h-16 flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset", active && "text-secondary-foreground")}>
                  <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", active && "bg-secondary")}><it.icon className="size-5" aria-hidden="true" /></span>{it.short}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
