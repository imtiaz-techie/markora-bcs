"use client";

import { Bell, ChevronDown, CircleAlert, Crown, Info, LogOut, Menu, Settings, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/brand";
import { PlanBadge } from "@/components/common";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { Notice } from "@/server/notices";
import { CommandMenu } from "./command-menu";
import { initials, NAV, type Area, type ShellUser } from "./nav-config";

function Notifications({ notices }: { notices: Notice[] }) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="relative text-muted-foreground" aria-label={`Notifications, ${notices.length}`} />}>
        <Bell className="size-4.5" />
        {notices.length > 0 && <span aria-hidden="true" className={cn("absolute top-2 right-2 size-2.5 rounded-full border-2 border-card", notices.some((n) => n.tone === "warn") ? "bg-wrong" : "bg-primary")} />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-[min(22rem,calc(100vw-2rem))]">
        <p className="px-2.5 pt-1.5 pb-2 text-sm font-semibold">Notifications</p>
        {!notices.length && <p className="px-2.5 pb-3 text-sm text-muted-foreground">Nothing needs your attention.</p>}
        {notices.map((n) => (
          <DropdownMenuItem key={n.id} className="items-start" onClick={() => router.push(n.href)}>
            {n.tone === "warn" ? <CircleAlert className="mt-0.5 text-review-ink" aria-hidden="true" /> : <Info className="mt-0.5 text-primary" aria-hidden="true" />}
            <span><span className="block font-medium">{n.title}</span><span className="block text-muted-foreground">{n.body}</span></span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ProfileMenu({ user, plan, onLogout, pending }: { user: ShellUser; plan?: "FREE" | "PRO"; onLogout: () => void; pending: boolean }) {
  const router = useRouter();
  const links = [{ href: "/dashboard/profile", label: "Profile", icon: UserRound }, { href: "/dashboard/subscription", label: "Subscription", icon: Crown }, { href: "/dashboard/settings", label: "Settings", icon: Settings }];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Account menu" className="flex h-10 items-center gap-2.5 rounded-lg pr-2 pl-1 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 max-lg:hidden">
        <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-navy text-xs font-semibold text-navy-ink dark:bg-navy-line">{initials(user.fullName)}</span>
        <span className="max-w-36 truncate text-sm font-medium">{user.fullName}</span><ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-64">
        <div className="flex items-start justify-between gap-2 px-2.5 py-2"><div className="min-w-0 text-sm"><p className="truncate font-semibold">{user.fullName}</p><p className="truncate text-muted-foreground">{user.email}</p></div>{plan && <PlanBadge plan={plan} />}</div>
        <DropdownMenuSeparator />
        {links.map((l) => <DropdownMenuItem key={l.href} onClick={() => router.push(l.href)}><l.icon aria-hidden="true" />{l.label}</DropdownMenuItem>)}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={pending} onClick={onLogout}><LogOut aria-hidden="true" />Log out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Topbar({ area, user, plan, notices, onMenu, onLogout, pending, toggle }: {
  area: Area; user: ShellUser; plan?: "FREE" | "PRO"; notices: Notice[]; onMenu: () => void; onLogout: () => void; pending: boolean; toggle: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-1 border-b bg-card px-3 lg:h-16 lg:gap-2 lg:px-6">
      <Logo href={NAV[area].home} className="mr-auto lg:hidden" />
      {toggle}
      <CommandMenu area={area} />
      <div className="flex items-center gap-1 lg:ml-auto lg:gap-2">
        <Notifications notices={notices} />
        <ProfileMenu user={user} plan={plan} onLogout={onLogout} pending={pending} />
        <Button variant="ghost" size="icon" aria-label="Open menu" className="lg:hidden" onClick={onMenu}><Menu className="size-5" /></Button>
      </div>
    </header>
  );
}
