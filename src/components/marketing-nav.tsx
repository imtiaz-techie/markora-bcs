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
      <nav aria-label="Main" className="hidden items-center gap-1 sm:flex">
        {links.map((l) => (
          <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined} className={cn("rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground", path === l.href && "text-foreground")}>{l.label}</Link>
        ))}
      </nav>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Open menu" className="order-last sm:hidden" />}><Menu className="size-5" /></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          {[...links, ...(signedIn ? [] : [{ href: "/login", label: "Log in" }])].map((l) => (
            <DropdownMenuItem key={l.href} className="py-2.5 text-base" onClick={() => router.push(l.href)}>{l.label}</DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
