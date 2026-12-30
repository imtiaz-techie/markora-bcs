"use client";

import { BookOpenCheck, Bus, ChartColumn, ClipboardList, Crown, FileQuestion, History, House, Layers, LogOut, Menu, Settings, Shapes, SlidersHorizontal, Sparkles, Timer, Trophy, UserRound, Users, Vault, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/brand";
import { Tag } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { apiFetch, useAction } from "@/lib/client";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; short?: string; icon: LucideIcon };
type Group = { title?: string; items: Item[] };

const STUDENT: Group[] = [
  { items: [{ href: "/dashboard", label: "Overview", short: "Home", icon: House }] },
  { title: "Exams", items: [
    { href: "/dashboard/mock-exam", label: "Full Mock Exam", short: "Mock", icon: Timer },
    { href: "/dashboard/quick-run", label: "Quick Commute Run", short: "Quick run", icon: Bus },
    { href: "/dashboard/history", label: "Exam History", icon: History },
    { href: "/dashboard/results", label: "Results & Analytics", icon: ChartColumn },
  ] },
  { title: "Study", items: [
    { href: "/dashboard/practice", label: "Practice MCQs", short: "Practice", icon: BookOpenCheck },
    { href: "/dashboard/mistakes", label: "Mistake Vault", short: "Vault", icon: Vault },
    { href: "/dashboard/assistant", label: "AI Study Assistant", icon: Sparkles },
  ] },
  { title: "Account", items: [
    { href: "/dashboard/subscription", label: "Subscription", icon: Crown },
    { href: "/dashboard/profile", label: "Profile", icon: UserRound },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
  ] },
];
const ADMIN: Group[] = [
  { items: [{ href: "/admin", label: "Overview", short: "Home", icon: House }] },
  { title: "Question bank", items: [
    { href: "/admin/questions", label: "Questions", short: "Questions", icon: FileQuestion },
    { href: "/admin/subjects", label: "Subjects", icon: Shapes },
    { href: "/admin/topics", label: "Topics", icon: Layers },
  ] },
  { title: "People", items: [
    { href: "/admin/users", label: "Users", short: "Users", icon: Users },
    { href: "/admin/subscriptions", label: "Subscriptions", icon: Crown },
  ] },
  { title: "Exams", items: [
    { href: "/admin/exams", label: "Examinations", short: "Exams", icon: ClipboardList },
    { href: "/admin/results", label: "Results", icon: Trophy },
  ] },
  { title: "Platform", items: [{ href: "/admin/settings", label: "Configuration", icon: SlidersHorizontal }] },
];

type ShellUser = { fullName: string; email: string; role: "USER" | "ADMIN" };

export function AppShell({ area, user, plan, children }: { area: "student" | "admin"; user: ShellUser; plan?: "FREE" | "PRO"; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { pending, run } = useAction();
  const [open, setOpen] = useState(false);
  const groups = area === "admin" ? ADMIN : STUDENT;
  const home = area === "admin" ? "/admin" : "/dashboard";
  const isActive = (href: string) => path === href || (href !== home && path.startsWith(`${href}/`));
  const logout = async () => { if (await run(() => apiFetch("/api/auth/logout", "POST"))) { router.replace("/login"); router.refresh(); } };

  const nav = (
    <div className="flex min-h-full flex-col gap-5">
      <nav aria-label={area === "admin" ? "Admin" : "Dashboard"} className="space-y-4">
        {groups.map((g, i) => (
          <div key={g.title ?? i}>
            {g.title && <p className="mb-1 px-3 text-sm text-muted-foreground">{g.title}</p>}
            <ul className="space-y-0.5">
              {g.items.map((it) => (
                <li key={it.href}>
                  <Link href={it.href} onClick={() => setOpen(false)} aria-current={isActive(it.href) ? "page" : undefined}
                    className={cn("flex min-h-10 items-center gap-3 rounded-lg px-3 text-[0.95rem] font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50", isActive(it.href) && "bg-secondary text-secondary-foreground")}>
                    <it.icon className="size-4.5 shrink-0" aria-hidden="true" />{it.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-auto border-t pt-4">
        {user.role === "ADMIN" && <Link href={area === "admin" ? "/dashboard" : "/admin"} className="mb-2 block rounded-lg px-3 py-2 text-sm font-medium text-primary hover:bg-muted">{area === "admin" ? "Open student view" : "Open admin panel"}</Link>}
        <div className="flex items-center gap-2 px-3">
          <div className="min-w-0 flex-1"><p className="truncate font-medium">{user.fullName}</p><p className="truncate text-sm text-muted-foreground">{user.email}</p></div>
          {plan && <Tag tone={plan === "PRO" ? "primary" : "neutral"}>{plan === "PRO" ? "Pro" : "Free"}</Tag>}
        </div>
        <Button variant="ghost" className="mt-2 w-full justify-start px-3" onClick={logout} disabled={pending}><LogOut aria-hidden="true" />Log out</Button>
      </div>
    </div>
  );

  return (
    <div className="flex-1 lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh overflow-y-auto border-r bg-card p-4 lg:flex lg:flex-col"><Logo href={home} className="mb-6 px-2" /><div className="flex-1">{nav}</div></aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-card px-4 lg:hidden">
          <Logo href={home} />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger render={<Button variant="ghost" size="icon" aria-label="Open menu" />}><Menu className="size-5" /></SheetTrigger>
            <SheetContent side="right" className="overflow-y-auto p-4"><SheetHeader className="p-0 px-3"><SheetTitle>Menu</SheetTitle></SheetHeader>{nav}</SheetContent>
          </Sheet>
        </header>
        <main className="mx-auto w-full max-w-5xl px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pt-10 lg:pb-16">{children}</main>
      </div>
      <nav aria-label="Quick links" className="fixed inset-x-0 bottom-0 z-30 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="mx-auto flex max-w-lg">
          {groups.flatMap((g) => g.items).filter((i) => i.short).map((it) => (
            <li key={it.href} className="flex-1">
              <Link href={it.href} aria-current={isActive(it.href) ? "page" : undefined} className={cn("flex h-15 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted-foreground", isActive(it.href) && "text-primary")}>
                <it.icon className="size-5" aria-hidden="true" />{it.short}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
