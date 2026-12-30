import { BookOpenCheck, Bus, ChartColumn, ClipboardList, Crown, FileQuestion, History, Layers, LayoutDashboard, Settings, Shapes, SlidersHorizontal, Sparkles, Timer, Trophy, UserRound, Users, Vault, type LucideIcon } from "lucide-react";

export type Area = "student" | "admin";
/** `short` puts the item in the phone's bottom bar. */
export type NavEntry = { href: string; label: string; short?: string; icon: LucideIcon };
export type NavGroup = { title?: string; items: NavEntry[] };
export type ShellUser = { fullName: string; email: string; role: "USER" | "ADMIN" };

const STUDENT: NavGroup[] = [
  { items: [{ href: "/dashboard", label: "Overview", short: "Home", icon: LayoutDashboard }] },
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
const ADMIN: NavGroup[] = [
  { items: [{ href: "/admin", label: "Overview", short: "Home", icon: LayoutDashboard }] },
  { title: "Question bank", items: [
    { href: "/admin/questions", label: "Questions", short: "Questions", icon: FileQuestion },
    { href: "/admin/subjects", label: "Subjects", icon: Shapes },
    { href: "/admin/topics", label: "Topics", icon: Layers },
  ] },
  { title: "People", items: [
    { href: "/admin/users", label: "Users", short: "Users", icon: Users },
    { href: "/admin/subscriptions", label: "Subscriptions", short: "Plans", icon: Crown },
  ] },
  { title: "Exams", items: [
    { href: "/admin/exams", label: "Examinations", short: "Exams", icon: ClipboardList },
    { href: "/admin/results", label: "Results", icon: Trophy },
  ] },
  { title: "Platform", items: [{ href: "/admin/settings", label: "Configuration", icon: SlidersHorizontal }] },
];

export const NAV: Record<Area, { home: string; groups: NavGroup[] }> = { student: { home: "/dashboard", groups: STUDENT }, admin: { home: "/admin", groups: ADMIN } };
export const isActive = (area: Area, path: string, href: string) => path === href || (href !== NAV[area].home && path.startsWith(`${href}/`));
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0]).join("").toUpperCase();
