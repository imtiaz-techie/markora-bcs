import { Logo } from "@/components/brand";
import { LinkButton } from "@/components/common";
import { MarketingNav } from "@/components/marketing-nav";
import { getCurrentUser } from "@/server/auth";
import Link from "next/link";

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-1 sm:gap-2">
            <MarketingNav signedIn={Boolean(user)} />
            {user ? <LinkButton href="/dashboard">Dashboard</LinkButton> : (
              <>
                <LinkButton href="/login" variant="ghost" className="hidden sm:inline-flex">Log in</LinkButton>
                <LinkButton href="/register" className="px-3 sm:px-4">Sign up free</LinkButton>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Markora BCS is an independent practice tool. It is not affiliated with the Bangladesh Public Service Commission.</p>
          <nav aria-label="Footer" className="flex gap-5">
            <Link className="hover:text-foreground" href="/features">Features</Link>
            <Link className="hover:text-foreground" href="/pricing">Pricing</Link>
            <Link className="hover:text-foreground" href="/login">Log in</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
