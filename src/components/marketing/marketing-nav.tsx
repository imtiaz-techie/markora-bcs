"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const links = [{ href: "/features", label: "Features" }, { href: "/pricing", label: "Pricing" }];

export function MarketingNav({ signedIn }: { signedIn: boolean }) {
  const path = usePathname();
  const router = useRouter();
  return (
    <>
      <nav aria-label="Main" className="ml-4 hidden items-center gap-1 sm:flex">
        {links.map((l) => (
          <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined} className={cn("rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", path === l.href && "text-foreground")}>{l.label}</Link>
        ))}
      </nav>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Open menu" className="order-last -mr-2 sm:hidden" />}><Menu className="size-5" /></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          {[...links, ...(signedIn ? [] : [{ href: "/login", label: "Log in" }])].map((l) => (
            <DropdownMenuItem key={l.href} className="min-h-11 text-base" onClick={() => router.push(l.href)}>{l.label}</DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
