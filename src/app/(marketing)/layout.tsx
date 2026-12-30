import Link from "next/link";
import { Logo } from "@/components/brand";
import { LinkButton } from "@/components/common";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { getCurrentUser } from "@/server/auth";

const FOOTER = [
  { title: "Product", links: [["Features", "/features"], ["Pricing", "/pricing"], ["Questions", "/#faq"]] },
  { title: "Prepare", links: [["Full Mock Exam", "/dashboard/mock-exam"], ["Quick Commute Run", "/dashboard/quick-run"], ["Mistake Vault", "/dashboard/mistakes"]] },
  { title: "Account", links: [["Log in", "/login"], ["Create account", "/register"]] },
];

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Logo />
          <MarketingNav signedIn={Boolean(user)} />
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {user ? <LinkButton href="/dashboard">Dashboard</LinkButton> : (
              <>
                <LinkButton href="/login" variant="ghost" className="max-sm:hidden">Log in</LinkButton>
                <LinkButton href="/register" className="px-3.5 sm:px-4">Start free</LinkButton>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-navy text-navy-muted">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.6fr_2fr] lg:px-8">
          <div>
            <Logo tone="navy" />
            <p className="mt-4 max-w-[42ch] text-sm leading-relaxed">Timed exams, honest marking and focused revision for the BCS Preliminary.</p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {FOOTER.map((g) => (
              <div key={g.title}><p className="text-sm font-semibold text-navy-ink">{g.title}</p><ul className="mt-3 grid text-sm">{g.links.map(([label, href]) => <li key={href}><Link href={href} className="inline-block rounded-sm py-1.5 outline-none hover:text-navy-ink focus-visible:ring-2 focus-visible:ring-violet">{label}</Link></li>)}</ul></div>
            ))}
          </nav>
        </div>
        <div className="border-t border-navy-line"><p className="mx-auto max-w-7xl px-4 py-6 text-sm sm:px-6 lg:px-8">Markora BCS is an independent practice tool. It is not affiliated with the Bangladesh Public Service Commission.</p></div>
      </footer>
    </>
  );
}
