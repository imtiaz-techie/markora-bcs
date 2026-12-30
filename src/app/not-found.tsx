import { Logo } from "@/components/brand";
import { LinkButton } from "@/components/common";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-start justify-center gap-4 px-4 py-16">
      <Logo />
      <h1 className="mt-4 text-3xl font-bold">This page does not exist</h1>
      <p className="text-muted-foreground">The link may be old, or the item may belong to another account.</p>
      <LinkButton href="/dashboard">Go to dashboard</LinkButton>
    </main>
  );
}
